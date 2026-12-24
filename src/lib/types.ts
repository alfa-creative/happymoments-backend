export type Category = "toddler" | "kids" | "activity" | "adult" | "toys" | "colors";

export interface Product {
  id: string;
  slug: string;
  title: string;
  titleEn: string;
  category: Category;
  ages: string;
  summary: string;
  description: string;
  price: number;
  stock: number;
  /** স্টক শেষ হলেও প্রি-অর্ডার নেওয়া যাবে কি না */
  preorder: boolean;
  /** "যেকোনো 2টি / 3টি" অফারে ধরা হবে কি না */
  bundle: boolean;
  featured: boolean;
  published: boolean;
  pages: number;
  size: string;
  /** বইয়ে কাগজ, খেলনায় উপাদান */
  paper: string;
  /** বক্সে কী কী আছে (খেলনা, সেট) */
  contents: string;
  /** বয়স বা ছোট অংশের সতর্কতা */
  safety: string;
  /** আসল কভার আপলোড না করা পর্যন্ত এই আঁকা ছবিটা কভার হিসেবে দেখায় */
  motif: string;
  tint: string;
  /** S3 key; প্রথমটি কভার */
  images: string[];
  /** ছাপার PDF-এর S3 key, শুধু অ্যাডমিন দেখতে পারে */
  printFile?: string;
  createdAt: string;
}

/** ব্রাউজারে পাঠানোর জন্য; গোপন ফাইলের key বাদ */
export type PublicProduct = Omit<Product, "printFile" | "images" | "published"> & { imageUrls: string[]; /** বাতিল বা ফেরত বাদে মোট বিক্রি */ sold: number };

export interface Settings {
  localDistricts: string[];
  localDelivery: number;
  otherDelivery: number;
  saveTwo: number;
  saveThree: number;
  phone: string;
  whatsapp: string;
  facebook: string;
  email: string;
  address: string;
  notice: string;
  /** হোম পাতার ভিডিও: YouTube বা .mp4-এর https লিংক */
  video: string;
  /** Cozy Moments-এর ছবি, S3 key */
  gallery: string[];
  galleryUrls?: string[];
}

export const ORDER_STATUSES = ["new", "confirmed", "shipped", "delivered", "cancelled", "returned"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItem { productId: string; title: string; price: number; qty: number; backorder: boolean }

export interface Order {
  id: string;
  number: string;
  clientKey: string;
  name: string;
  phone: string;
  district: string;
  address: string;
  note: string;
  items: OrderItem[];
  subtotal: number;
  saving: number;
  delivery: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
}

/** pending = অনুমোদনের অপেক্ষায় */
export const REVIEW_STATUSES = ["pending", "shown", "hidden"] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];
/** এক অর্ডারে একটাই রিভিউ, তাই id হলো অর্ডারের id */
export interface Review { id: string; number: string; name: string; district: string; titles: string[]; rating: number; text: string; status: ReviewStatus; createdAt: string }
export type PublicReview = Omit<Review, "number" | "status">;
