/// <reference types="node" />
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { DEMO_PRODUCTS } from "../src/lib/seed-data.js";

if (!process.env.MONGODB_URI) { console.error("MONGODB_URI বসানো নেই"); process.exit(1); }
const client = await new MongoClient(process.env.MONGODB_URI).connect();
const col = client.db(process.env.MONGODB_DB || "happy-moment").collection<{ _id: string; slug: string }>("products");
let added = 0;
for (const { id: _id, ...p } of DEMO_PRODUCTS) {
  const r = await col.updateOne({ slug: p.slug }, { $setOnInsert: { _id: randomUUID(), ...p } }, { upsert: true });
  added += r.upsertedCount;
}
console.log(`${added}টি নমুনা পণ্য যোগ হয়েছে, ${DEMO_PRODUCTS.length - added}টি আগে থেকেই ছিল।`);
await client.close();
