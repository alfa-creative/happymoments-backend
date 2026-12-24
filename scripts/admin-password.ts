/// <reference types="node" />
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = (await rl.question("নতুন অ্যাডমিন পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর): ")).trim();
rl.close();
if (password.length < 10) { console.error("পাসওয়ার্ড ছোট। কমপক্ষে ১০ অক্ষর দিন।"); process.exit(1); }
const salt = randomBytes(16).toString("hex");
console.log("\n.env ফাইলে (আর সার্ভারের Environment Variables-এ) এই তিন লাইন বসান:\n");
console.log(`ADMIN_PASSWORD_HASH=${salt}:${scryptSync(password, salt, 64).toString("hex")}`);
console.log(`SESSION_SECRET=${randomBytes(32).toString("hex")}`);
console.log(`API_KEY=${randomBytes(32).toString("hex")}`);
console.log("\nAPI_KEY-টা frontend-এও হুবহু একই বসাতে হবে।");
