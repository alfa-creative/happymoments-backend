import { Hono, type Context } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { z } from "zod";
import { authReady, checkLogin, endSession, isAdmin, startSession, validApiKey } from "./lib/auth.js";
import { NoDatabaseError, allow } from "./lib/db.js";
import { UPLOAD_RULES, createUpload, hasS3, imageUrl, privateDownload } from "./lib/s3.js";
import { loginSchema, orderSchema, productSchema, reviewSchema, reviewStatusSchema, settingsSchema, statusSchema, trackSchema, uploadSchema } from "./lib/schemas.js";
import {
  OrderError, addReview, createProduct, deleteProduct, getSettings, hasReview, isDuplicate, listOrders, listProducts, listReviews, orderStats, placeOrder,
  productById, productBySlug, saveSettings, setOrderStatus, setReviewStatus, shownReviews, soldCounts, toPublic, trackOrder, updateProduct, withUrls,
} from "./lib/store.js";
import { ORDER_STATUSES, type OrderStatus } from "./lib/types.js";

class HttpError extends Error {
  constructor(message: string, readonly status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 503 = 400) { super(message); }
}
async function body<T extends z.ZodType>(c: Context, schema: T): Promise<z.infer<T>> {
  const r = schema.safeParse(await c.req.json().catch(() => null));
  if (!r.success) throw new HttpError(r.error.issues[0]?.message || "তথ্য ঠিক নেই");
  return r.data;
}
const limit = async (c: Context, name: string, max: number, seconds: number, message: string) => {
  if (!(await allow(`${name}:${c.req.header("x-client-ip") || "unknown"}`, max, seconds))) throw new HttpError(message, 429);
};
const SAME_LINK = "এই লিংক অন্য একটি পণ্যে আছে। একটু বদলে দিন।";

export const app = new Hono();

app.get("/", (c) => c.json({ ok: true, service: "happymoments-backend" }));

app.use("/api/*", bodyLimit({ maxSize: 200 * 1024, onError: () => { throw new HttpError("অনুরোধ বেশি বড়", 413); } }));
app.use("/api/*", async (c, next) => {
  if (!validApiKey(c.req.header("x-api-key"))) throw new HttpError("API_KEY মেলেনি", 403);
  c.header("Cache-Control", "no-store");
  await next();
});

/* ---------- দোকান ---------- */
app.get("/api/products", async (c) => {
  const [list, sold] = await Promise.all([listProducts(), soldCounts()]);
  return c.json({ products: list.map((p) => toPublic(p, sold.get(p.id))) });
});
app.get("/api/products/:slug", async (c) => {
  const p = await productBySlug(c.req.param("slug"));
  if (!p) throw new HttpError("পণ্যটি পাওয়া যায়নি", 404);
  return c.json({ product: toPublic(p) });
});
app.get("/api/settings", async (c) => c.json({ settings: await getSettings() }));

app.post("/api/orders", async (c) => {
  const data = await body(c, orderSchema);
  await limit(c, "order", 15, 3600, "অল্প সময়ে অনেকগুলো অর্ডার এসেছে। কিছুক্ষণ পরে চেষ্টা করুন।");
  return c.json({ number: await placeOrder(data) });
});
app.post("/api/orders/track", async (c) => {
  const { number, phone } = await body(c, trackSchema);
  await limit(c, "track", 20, 600, "অনেকবার খোঁজা হয়েছে। 10 মিনিট পরে চেষ্টা করুন।");
  const o = await trackOrder(number, phone);
  if (!o) throw new HttpError("এই দুটো নম্বর মিলিয়ে কোনো অর্ডার পাওয়া যায়নি। নম্বর দুটো আবার দেখুন।", 404);
  // ঠিকানা ও নাম ইচ্ছা করেই পাঠানো হয় না
  return c.json({ order: { number: o.number, status: o.status, items: o.items, total: o.total, createdAt: o.createdAt }, canReview: o.status === "delivered" && !(await hasReview(o.id)) });
});
app.get("/api/reviews", async (c) => c.json({ reviews: await shownReviews() }));
app.post("/api/reviews", async (c) => {
  const data = await body(c, reviewSchema);
  await limit(c, "review", 10, 3600, "অনেকবার চেষ্টা হয়েছে। এক ঘণ্টা পরে আবার লিখুন।");
  await addReview(data);
  return c.json({});
});

/* ---------- অ্যাডমিন ---------- */
app.post("/api/admin/login", async (c) => {
  if (!authReady()) throw new HttpError("backend-এ ADMIN_EMAIL, ADMIN_PASSWORD_HASH ও SESSION_SECRET আগে বসান।", 503);
  const { email, password } = await body(c, loginSchema);
  await limit(c, "login", 10, 900, "অনেকবার চেষ্টা হয়েছে। 15 মিনিট পরে আবার চেষ্টা করুন।");
  if (!checkLogin(email, password)) throw new HttpError("ইমেইল বা পাসওয়ার্ড মেলেনি", 401);
  await startSession(c);
  return c.json({});
});
app.post("/api/admin/logout", (c) => { endSession(c); return c.json({}); });

// এর নিচের সব পথে লগইন লাগে
app.use("/api/admin/*", async (c, next) => {
  if (!(await isAdmin(c))) throw new HttpError("আগে লগইন করুন", 401);
  await next();
});
app.get("/api/admin/me", (c) => c.json({ admin: true }));
app.get("/api/admin/stats", async (c) => c.json({ stats: await orderStats() }));

app.get("/api/admin/products", async (c) => c.json({ products: (await listProducts({ all: true })).map(withUrls) }));
app.get("/api/admin/products/:id", async (c) => {
  const p = await productById(c.req.param("id"));
  if (!p) throw new HttpError("পণ্যটি পাওয়া যায়নি", 404);
  return c.json({ product: withUrls(p) });
});
app.post("/api/admin/products", async (c) => {
  const data = await body(c, productSchema);
  try { return c.json({ id: await createProduct(data) }); } catch (e) { throw isDuplicate(e) ? new HttpError(SAME_LINK, 409) : e; }
});
app.put("/api/admin/products/:id", async (c) => {
  const data = await body(c, productSchema);
  let found: boolean;
  try { found = await updateProduct(c.req.param("id"), data); } catch (e) { throw isDuplicate(e) ? new HttpError(SAME_LINK, 409) : e; }
  if (!found) throw new HttpError("পণ্যটি পাওয়া যায়নি", 404);
  return c.json({});
});
app.delete("/api/admin/products/:id", async (c) => {
  if (!(await deleteProduct(c.req.param("id")))) throw new HttpError("পণ্যটি পাওয়া যায়নি", 404);
  return c.json({});
});

app.get("/api/admin/orders", async (c) => {
  const status = ORDER_STATUSES.find((s) => s === c.req.query("status")) as OrderStatus | undefined;
  return c.json({ orders: await listOrders(status) });
});
app.patch("/api/admin/orders/:id", async (c) => {
  const { status } = await body(c, statusSchema);
  if (!(await setOrderStatus(c.req.param("id"), status))) throw new HttpError("বাতিল বা ফেরত হওয়া অর্ডার আর বদলানো যায় না", 409);
  return c.json({});
});
app.get("/api/admin/reviews", async (c) => c.json({ reviews: await listReviews() }));
app.patch("/api/admin/reviews/:id", async (c) => {
  const { status } = await body(c, reviewStatusSchema);
  if (!(await setReviewStatus(c.req.param("id"), status))) throw new HttpError("রিভিউটি পাওয়া যায়নি", 404);
  return c.json({});
});
app.put("/api/admin/settings", async (c) => { await saveSettings(await body(c, settingsSchema)); return c.json({}); });

app.post("/api/admin/upload", async (c) => {
  if (!hasS3()) throw new HttpError("AWS S3 এখনো যুক্ত হয়নি। backend-এ S3-এর মান বসান।", 503);
  const { kind, type, size } = await body(c, uploadSchema);
  const rule = UPLOAD_RULES[kind];
  if (!rule.types[type]) throw new HttpError(kind === "image" ? "ছবি JPG, PNG বা WebP হতে হবে" : "ছাপার ফাইল PDF হতে হবে");
  if (size > rule.max) throw new HttpError(`ফাইল ${rule.max / 1048576} MB-এর ছোট হতে হবে`);
  const { url, key } = await createUpload(kind, type, size);
  return c.json({ url, key, publicUrl: kind === "image" ? imageUrl(key) : null });
});
/** ছাপার PDF নামানোর 5 মিনিটের লিংক */
app.get("/api/admin/file", async (c) => {
  const p = await productById(c.req.query("product") || "");
  if (!p?.printFile || !hasS3()) throw new HttpError("ছাপার ফাইল নেই", 404);
  return c.redirect(await privateDownload(p.printFile));
});

app.notFound((c) => c.json({ error: "এই ঠিকানায় কিছু নেই" }, 404));
app.onError((e, c) => {
  if (e instanceof HttpError) return c.json({ error: e.message }, e.status);
  if (e instanceof OrderError) return c.json({ error: e.message }, 409);
  if (e instanceof NoDatabaseError) return c.json({ error: "ডেটাবেজ এখনো যুক্ত হয়নি। backend-এ MONGODB_URI বসান।" }, 503);
  console.error(e);
  return c.json({ error: "সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।" }, 500);
});

/** Vercel এই ফাইলকেই শুরুর ফাইল ধরে, তাই default export লাগে */
export default app;
