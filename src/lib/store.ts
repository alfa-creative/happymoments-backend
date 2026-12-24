import { randomInt, randomUUID } from "node:crypto";
import { MongoServerError } from "mongodb";
import { orders, products, reviews, settingsCol, type OrderDoc, type ProductDoc } from "./db.js";
import { deliveryFee, priceCart } from "./pricing.js";
import { imageUrl } from "./s3.js";
import { DEFAULT_SETTINGS } from "./shop.js";
import type { Order, OrderItem, OrderStatus, Product, PublicProduct, PublicReview, Review, ReviewStatus, Settings } from "./types.js";

const out = <T extends { _id: string }>({ _id, ...rest }: T) => ({ id: _id, ...rest });

const asProduct = (d: ProductDoc): Product => ({ ...out(d), images: d.images ?? [], contents: d.contents ?? "", safety: d.safety ?? "" });

export function toPublic(p: Product, sold = 0): PublicProduct {
  const { printFile: _f, images, published: _p, ...rest } = p;
  return { ...rest, imageUrls: images.map(imageUrl), sold };
}
/** Best Seller আসল অর্ডার গুনে ঠিক হয় */
export async function soldCounts(): Promise<Map<string, number>> {
  const rows = await (await orders()).aggregate<{ _id: string; n: number }>([
    { $match: { status: { $nin: ["cancelled", "returned"] } } }, { $unwind: "$items" }, { $group: { _id: "$items.productId", n: { $sum: "$items.qty" } } },
  ]).toArray();
  return new Map(rows.map((r) => [r._id, r.n]));
}

/* ---------- বই ---------- */
export async function listProducts({ all = false } = {}): Promise<Product[]> {
  const rows = await (await products()).find(all ? {} : { published: true }).sort({ featured: -1, createdAt: -1 }).limit(500).toArray();
  return rows.map(asProduct);
}
export async function productBySlug(slug: string): Promise<Product | null> {
  const row = await (await products()).findOne({ slug, published: true });
  return row ? asProduct(row) : null;
}
/** অ্যাডমিনের জন্য: সব তথ্য, সাথে ছবির ঠিকানা */
export const withUrls = (p: Product) => ({ ...p, imageUrls: p.images.map(imageUrl) });
export async function productById(id: string): Promise<Product | null> {
  const row = await (await products()).findOne({ _id: id });
  return row ? asProduct(row) : null;
}
export type ProductInput = Omit<Product, "id" | "createdAt">;
export async function createProduct(data: ProductInput): Promise<string> {
  const _id = randomUUID();
  await (await products()).insertOne({ _id, ...data, createdAt: new Date().toISOString() });
  return _id;
}
export async function updateProduct(id: string, data: ProductInput) {
  return (await (await products()).updateOne({ _id: id }, { $set: data })).matchedCount === 1;
}
export async function deleteProduct(id: string) {
  return (await (await products()).deleteOne({ _id: id })).deletedCount === 1;
}
export const isDuplicate = (e: unknown) => e instanceof MongoServerError && e.code === 11000;

/* ---------- সেটিংস ---------- */
export async function getSettings(): Promise<Settings> {
  const row = await (await settingsCol()).findOne({ _id: "main" });
  if (!row) return { ...DEFAULT_SETTINGS, galleryUrls: [] };
  const { _id, ...rest } = row;
  const s = { ...DEFAULT_SETTINGS, ...rest };
  return { ...s, galleryUrls: s.gallery.map(imageUrl) };
}
export async function saveSettings(s: Settings) {
  await (await settingsCol()).updateOne({ _id: "main" }, { $set: s }, { upsert: true });
}

/* ---------- অর্ডার ---------- */
export class OrderError extends Error {}
export interface NewOrder {
  clientKey: string; name: string; phone: string; district: string; address: string; note: string;
  items: { productId: string; qty: number }[];
  expectedTotal: number;
}

async function restock(items: OrderItem[]) {
  const col = await products();
  for (const i of items) if (!i.backorder) await col.updateOne({ _id: i.productId }, { $inc: { stock: i.qty } });
}

function orderNumber() {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka", year: "2-digit", month: "2-digit", day: "2-digit" }).format(new Date()).replace(/\D/g, "");
  return `HM${day}-${randomInt(10000, 99999)}`;
}

/** দাম, ছাড় ও ডেলিভারি সব সময় সার্ভারে নতুন করে হিসাব হয়; ব্রাউজারের দাম বিশ্বাস করা হয় না। */
export async function placeOrder(input: NewOrder): Promise<string> {
  const orderCol = await orders();
  const existing = await orderCol.findOne({ clientKey: input.clientKey });
  if (existing) return existing.number;

  const col = await products();
  const settings = await getSettings();
  const wanted = new Map<string, number>();
  for (const i of input.items) wanted.set(i.productId, (wanted.get(i.productId) ?? 0) + i.qty);
  const found = await col.find({ _id: { $in: [...wanted.keys()] }, published: true }).toArray();
  if (found.length !== wanted.size) throw new OrderError("কার্টের একটি পণ্য এখন আর পাওয়া যাচ্ছে না। কার্ট থেকে সরিয়ে আবার চেষ্টা করুন।");

  const price = priceCart(found.map((p) => ({ price: p.price, bundle: p.bundle, qty: wanted.get(p._id)! })), settings);
  const delivery = deliveryFee(input.district, settings);
  const total = price.total + delivery;
  if (total !== input.expectedTotal) throw new OrderError("দাম এইমাত্র বদলেছে। পাতাটি রিফ্রেশ করে নতুন মোট দেখে নিন।");

  const taken: OrderItem[] = [];
  try {
    for (const p of found) {
      const qty = wanted.get(p._id)!;
      const line = { productId: p._id, title: p.title, price: p.price, qty };
      const hit = await col.updateOne({ _id: p._id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
      if (hit.modifiedCount === 1) taken.push({ ...line, backorder: false });
      else if (p.preorder) taken.push({ ...line, backorder: true });
      else throw new OrderError(`"${p.title}" এতগুলো স্টকে নেই। সংখ্যা কমিয়ে আবার চেষ্টা করুন।`);
    }
    const { expectedTotal: _t, items: _i, ...customer } = input;
    const doc: OrderDoc = {
      _id: randomUUID(), number: orderNumber(), ...customer, items: taken,
      subtotal: price.subtotal, saving: price.saving, delivery, total, status: "new", createdAt: new Date().toISOString(),
    };
    await orderCol.insertOne(doc);
    return doc.number;
  } catch (e) {
    await restock(taken);
    if (isDuplicate(e)) {
      const same = await orderCol.findOne({ clientKey: input.clientKey });
      if (same) return same.number;
    }
    throw e;
  }
}

export async function trackOrder(number: string, phone: string): Promise<Order | null> {
  const row = await (await orders()).findOne({ number, phone });
  return row ? (out(row) as Order) : null;
}
export async function listOrders(status?: OrderStatus): Promise<Order[]> {
  const rows = await (await orders()).find(status ? { status } : {}).sort({ createdAt: -1 }).limit(300).toArray();
  return rows.map(out) as Order[];
}
export async function orderStats() {
  const rows = await (await orders()).aggregate<{ _id: OrderStatus; n: number; sum: number }>([
    { $group: { _id: "$status", n: { $sum: 1 }, sum: { $sum: { $subtract: ["$total", "$delivery"] } } } },
  ]).toArray();
  const of = (s: OrderStatus) => rows.find((r) => r._id === s);
  return { waiting: of("new")?.n ?? 0, shipped: of("shipped")?.n ?? 0, delivered: of("delivered")?.n ?? 0, revenue: of("delivered")?.sum ?? 0 };
}

const CLOSED: OrderStatus[] = ["cancelled", "returned"];
/** বাতিল বা ফেরত হলে বই একবারই স্টকে ফেরে; বন্ধ অর্ডার আর খোলা যায় না। */
export async function setOrderStatus(id: string, status: OrderStatus): Promise<boolean> {
  const before = await (await orders()).findOneAndUpdate({ _id: id, status: { $nin: CLOSED } }, { $set: { status } }, { returnDocument: "before" });
  if (!before) return false;
  if (CLOSED.includes(status)) await restock(before.items);
  return true;
}

/* ---------- রিভিউ ---------- */
/** শুধু ডেলিভারি হওয়া অর্ডারের ক্রেতা লিখতে পারেন, একবার। অনুমোদনের আগে সাইটে ওঠে না। */
export async function addReview(input: { number: string; phone: string; rating: number; name: string; text: string }) {
  const o = await (await orders()).findOne({ number: input.number, phone: input.phone });
  if (!o) throw new OrderError("এই দুটো নম্বর মিলিয়ে কোনো অর্ডার পাওয়া যায়নি।");
  if (o.status !== "delivered") throw new OrderError("বই হাতে পাওয়ার পর রিভিউ লেখা যাবে।");
  try {
    await (await reviews()).insertOne({ _id: o._id, number: o.number, name: input.name, district: o.district, titles: o.items.map((i) => i.title), rating: input.rating, text: input.text, status: "pending", createdAt: new Date().toISOString() });
  } catch (e) { throw isDuplicate(e) ? new OrderError("এই অর্ডারের রিভিউ আগেই পেয়েছি, ধন্যবাদ।") : e; }
}
export const hasReview = async (orderId: string) => (await (await reviews()).countDocuments({ _id: orderId }, { limit: 1 })) > 0;
export async function shownReviews(): Promise<PublicReview[]> {
  const rows = await (await reviews()).find({ status: "shown" }).sort({ createdAt: -1 }).limit(9).toArray();
  return rows.map((r) => { const { number: _n, status: _s, ...rest } = out(r); return rest; });
}
export async function listReviews(): Promise<Review[]> {
  return (await (await reviews()).find().sort({ createdAt: -1 }).limit(300).toArray()).map(out) as Review[];
}
export const setReviewStatus = async (id: string, status: ReviewStatus) => (await (await reviews()).updateOne({ _id: id }, { $set: { status } })).matchedCount === 1;
export type { ProductDoc };
