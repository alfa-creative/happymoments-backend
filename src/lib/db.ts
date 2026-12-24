import { randomUUID } from "node:crypto";
import { MongoClient, MongoServerError, type Db } from "mongodb";
import { DEMO_PRODUCTS } from "./seed-data.js";
import type { Order, Product, Review, Settings } from "./types.js";

export class NoDatabaseError extends Error {
  constructor() { super("ডেটাবেজ যুক্ত নেই"); }
}

type Stored<T> = Omit<T, "id"> & { _id: string };
export type ProductDoc = Stored<Product>;
export type OrderDoc = Stored<Order>;
export type ReviewDoc = Stored<Review>;
export type SettingsDoc = Settings & { _id: "main" };

const g = globalThis as unknown as { _hmDb?: Promise<Db> };

/** SEED_DEMO=1 থাকলে নতুন ডেটাবেজে একবারই নমুনা পণ্য বসে; পরে মুছে দিলে আর ফেরে না */
async function seedOnce(db: Db) {
  try { await db.collection<{ _id: string; at: Date }>("meta").insertOne({ _id: "seeded", at: new Date() }); } catch (e) {
    if (e instanceof MongoServerError && e.code === 11000) return;
    throw e;
  }
  await db.collection<ProductDoc>("products").insertMany(DEMO_PRODUCTS.map(({ id: _i, ...p }) => ({ _id: randomUUID(), ...p })));
  await db.collection<{ _id: string; notice: string }>("settings").updateOne({ _id: "main" }, { $setOnInsert: { notice: "সাইট সাজানোর কাজ চলছে। এখনো অর্ডার পাঠানো শুরু হয়নি।" } }, { upsert: true });
}

async function connect(): Promise<Db> {
  const client = new MongoClient(process.env.MONGODB_URI!, { maxPoolSize: 10, serverSelectionTimeoutMS: 8000 });
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "happy-moment");
  await Promise.all([
    db.collection("products").createIndex({ slug: 1 }, { unique: true }),
    db.collection("orders").createIndex({ number: 1 }, { unique: true }),
    db.collection("orders").createIndex({ clientKey: 1 }, { unique: true }),
    db.collection("orders").createIndex({ createdAt: -1 }),
    db.collection("reviews").createIndex({ status: 1, createdAt: -1 }),
    db.collection("limits").createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch((e) => console.warn("পুরোনো সীমার হিসাব নিজে থেকে মুছবে না:", e.message)),
  ]);
  if (process.env.SEED_DEMO === "1") await seedOnce(db);
  return db;
}

export function getDb(): Promise<Db> {
  if (!process.env.MONGODB_URI) throw new NoDatabaseError();
  g._hmDb ??= connect().catch((e) => { g._hmDb = undefined; throw e; });
  return g._hmDb;
}
export const products = async () => (await getDb()).collection<ProductDoc>("products");
export const orders = async () => (await getDb()).collection<OrderDoc>("orders");
export const reviews = async () => (await getDb()).collection<ReviewDoc>("reviews");
export const settingsCol = async () => (await getDb()).collection<SettingsDoc>("settings");

/** একই IP থেকে অতিরিক্ত অনুরোধ আটকায়। সীমার মধ্যে থাকলে true */
export async function allow(key: string, max: number, seconds: number): Promise<boolean> {
  const col = (await getDb()).collection<{ _id: string; n: number; expiresAt: Date }>("limits");
  const slot = Math.floor(Date.now() / 1000 / seconds);
  const doc = await col.findOneAndUpdate(
    { _id: `${key}:${slot}` },
    { $inc: { n: 1 }, $setOnInsert: { expiresAt: new Date((slot + 1) * seconds * 1000) } },
    { upsert: true, returnDocument: "after" },
  );
  return (doc?.n ?? 1) <= max;
}
