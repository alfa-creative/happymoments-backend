import { z } from "zod";
import { DISTRICTS, PHONE_RE, normalisePhone, toLatinDigits } from "./shop.js";
import { ORDER_STATUSES, REVIEW_STATUSES } from "./types.js";

const phone = z.string().transform(normalisePhone).refine((v) => PHONE_RE.test(v), "মোবাইল নম্বর 11 সংখ্যার হবে, যেমন 01712345678");
const money = (label: string) => z.number(`${label} সংখ্যায় লিখুন`).int().min(0).max(100000);

export const orderSchema = z.object({
  clientKey: z.uuid(),
  name: z.string().trim().min(2, "আপনার নাম লিখুন").max(80),
  phone,
  district: z.enum(DISTRICTS as [string, ...string[]], "জেলা বেছে নিন"),
  address: z.string().trim().min(10, "পুরো ঠিকানা লিখুন: বাসা, রাস্তা, থানা").max(400),
  note: z.string().trim().max(400),
  items: z.array(z.object({ productId: z.string().max(60), qty: z.number().int().min(1).max(20) })).min(1, "কার্ট খালি").max(40),
  expectedTotal: z.number().int(),
});
export const trackSchema = z.object({ number: z.string().transform((s) => toLatinDigits(s).trim().toUpperCase()).pipe(z.string().min(5, "অর্ডার নম্বর লিখুন").max(20)), phone });
export const reviewSchema = trackSchema.extend({
  rating: z.number("কত তারা দেবেন, বেছে নিন").int().min(1, "কত তারা দেবেন, বেছে নিন").max(5),
  name: z.string().trim().min(2, "যে নামে দেখাব, সেটা লিখুন").max(40),
  text: z.string().trim().min(10, "আরেকটু লিখুন, অন্তত 10 অক্ষর").max(500),
});
export const reviewStatusSchema = z.object({ status: z.enum(REVIEW_STATUSES) });
export const loginSchema = z.object({ email: z.string().max(200), password: z.string().max(200) });
export const statusSchema = z.object({ status: z.enum(ORDER_STATUSES) });
export const uploadSchema = z.object({ kind: z.enum(["image", "print"]), type: z.string().max(60), size: z.number().int().positive() });

export const productSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "লিংকে শুধু ছোট হাতের ইংরেজি অক্ষর, সংখ্যা ও হাইফেন দিন").max(80),
  title: z.string().trim().min(2, "বইয়ের নাম লিখুন").max(120),
  titleEn: z.string().trim().max(120),
  category: z.enum(["toddler", "kids", "activity", "adult", "toys", "colors"]),
  ages: z.string().trim().max(40),
  summary: z.string().trim().max(200),
  description: z.string().trim().max(4000),
  price: money("দাম").min(1, "দাম লিখুন"),
  stock: money("স্টক"),
  preorder: z.boolean(), bundle: z.boolean(), featured: z.boolean(), published: z.boolean(),
  pages: z.number().int().min(0).max(1000),
  size: z.string().trim().max(60), paper: z.string().trim().max(60),
  contents: z.string().trim().max(400), safety: z.string().trim().max(300),
  motif: z.string().max(30), tint: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  images: z.array(z.string().regex(/^public\/products\/[\w-]+\.(jpg|png|webp)$/)).max(12),
  printFile: z.string().regex(/^private\/print\/[\w-]+\.pdf$/).optional(),
});
const link = z.string().trim().max(200).refine((v) => !v || /^https:\/\//.test(v), "লিংক https:// দিয়ে শুরু হবে");
export const settingsSchema = z.object({
  localDistricts: z.array(z.enum(DISTRICTS as [string, ...string[]])).max(64),
  localDelivery: money("ডেলিভারি চার্জ"), otherDelivery: money("ডেলিভারি চার্জ"),
  saveTwo: money("ছাড়"), saveThree: money("ছাড়"),
  phone: z.string().trim().max(20), whatsapp: z.string().trim().max(20), facebook: link,
  email: z.string().trim().max(120), address: z.string().trim().max(200), notice: z.string().trim().max(160),
  video: link, gallery: z.array(z.string().regex(/^public\/products\/[\w-]+\.(jpg|png|webp)$/)).max(24),
});
