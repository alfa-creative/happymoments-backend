import type { Category, Product } from "./types.js";

type Row = [slug: string, title: string, titleEn: string, category: Category, motif: string, tint: string, summary: string, featured?: boolean];

const rows: Row[] = [
  ["boner-bondhura", "বনের বন্ধুরা", "Jungle Friends", "toddler", "lion", "#BFE8CF", "সিংহ, বাঘ আর বানরের সাথে প্রথম রং করা", true],
  ["choto-hati", "ছোট্ট হাতি", "Little Elephant", "toddler", "elephant", "#FFD3E6", "একটা দুষ্টু হাতির সারা দিনের গল্প, ছবিতে ছবিতে", true],
  ["foler-jhuri", "ফলের ঝুড়ি", "Fruit Basket", "toddler", "fruit", "#FFE59A", "আম, কলা, তরমুজ চিনে চিনে রং করা"],
  ["vo-vo-gari", "ভোঁ ভোঁ গাড়ি", "Vroom Vroom", "toddler", "car", "#BFE3FF", "গাড়ি, বাস, ট্রাক আর রিকশার বই"],
  ["ronge-bornomala", "রঙে রঙে বর্ণমালা", "Bangla Alphabet", "toddler", "letter", "#DDD2FF", "প্রতিটি বর্ণ বড় করে আঁকা, পাশে তার ছবি"],
  ["khamarer-sokal", "খামারের সকাল", "Farm Morning", "toddler", "chick", "#FFD9C2", "মুরগিছানা, গরু আর হাঁসের পাড়া"],
  ["dinor-deshe", "ডাইনোর দেশে", "Dino Land", "kids", "dino", "#FFE59A", "লম্বা গলা, ছোট হাত, বড় বড় দাঁত", true],
  ["cholo-mohakashe", "চলো মহাকাশে", "Off to Space", "kids", "rocket", "#DDD2FF", "রকেটে চেপে গ্রহ থেকে গ্রহে", true],
  ["sagortolar-khela", "সাগরতলার খেলা", "Under the Sea", "kids", "octopus", "#BFE3FF", "অক্টোপাস, কচ্ছপ আর রঙিন মাছ"],
  ["rajkonnar-durgo", "রাজকন্যার দুর্গ", "Princess Castle", "kids", "castle", "#FFD3E6", "দুর্গ, মুকুট আর ঘোড়ার গাড়ি"],
  ["projapotir-bagan", "প্রজাপতির বাগান", "Butterfly Garden", "kids", "butterfly", "#BFE8CF", "নকশাকাটা ডানা আর বাগানের ফুল"],
  ["poth-khojar-khela", "পথ খোঁজার খেলা", "Maze Time", "activity", "maze", "#FFD9C2", "সহজ থেকে কঠিন, একটার পর একটা গোলকধাঁধা", true],
  ["parthokko-khojo", "পার্থক্য খোঁজো", "Spot the Difference", "activity", "magnifier", "#BFE3FF", "দুটো ছবি, কোথায় কী আলাদা?", true],
  ["dag-miliye-likhi", "দাগ মিলিয়ে লিখি", "Trace and Write", "activity", "pencil", "#FFE59A", "দাগের ওপর দাগ টেনে লেখার হাতেখড়ি"],
  ["fuler-obosor", "ফুলের অবসর", "Flower Time", "adult", "bouquet", "#F3DDE3", "বড় পাপড়ির ফুল, মাথা হালকা করার জন্য", true],
  ["mon-shanto-mandala", "মন শান্ত ম্যান্ডালা", "Calm Mandala", "adult", "mandalaFine", "#E4DEF0", "গোল নকশা, একটু একটু করে রং"],
  ["ek-cup-bikel", "এক কাপ বিকেল", "Cafe Evening", "adult", "window", "#F1E3D3", "চা, বিস্কুট আর জানালার পাশের ছবি", true],
  ["chotto-ghor", "ছোট্ট ঘর", "Cozy Home", "adult", "cottage", "#DCE8DC", "আরামের ঘর, নরম আলো, গাছের টব"],
  ["mishtir-dokan", "মিষ্টির দোকান", "Sweet Shop", "adult", "cakeStand", "#F5EBCB", "কেক, আইসক্রিম আর মজার সব মিষ্টি"],
  ["olosh-biral", "অলস বিড়াল", "Lazy Cats", "adult", "cushionCat", "#DDE3F2", "ঘুমকাতুরে বিড়ালদের আরামের বই"],
];

const agesFor: Record<Category, string> = { toddler: "2–5 years", kids: "5–8 years", activity: "4–8 years", adult: "For grown-ups", toys: "For kids", colors: "For everyone" };

type Toy = [slug: string, title: string, titleEn: string, motif: string, tint: string, ages: string, price: number, summary: string, material: string, contents: string, safety: string];
const toys: Toy[] = [
  ["kather-block", "কাঠের বর্ণ ব্লক", "Alphabet Blocks", "blocks", "#FFE59A", "3+ years", 650, "সাজিয়ে টাওয়ার, মিলিয়ে শব্দ", "কাঠ", "20টি ব্লক, একটি কাপড়ের থলে", "খেলার সময় বড় কেউ পাশে থাকুন।"],
  ["jigsaw-hati", "হাতির জিগস পাজল", "Elephant Jigsaw", "puzzle", "#BFE3FF", "4–8 years", 450, "24 টুকরো মিলিয়ে একটা হাতি", "মোটা বোর্ড", "24টি টুকরো, একটি নমুনা ছবি", "ছোট টুকরো আছে, 3 বছরের কম বয়সীদের দেবেন না।"],
  ["ring-tower", "রঙিন রিং টাওয়ার", "Ring Tower", "rings", "#FFD3E6", "2–4 years", 550, "বড় থেকে ছোট, একটার ওপর একটা", "কাঠ", "5টি রিং, একটি স্ট্যান্ড", "খেলার সময় বড় কেউ পাশে থাকুন।"],
  ["craft-kit", "কাগজের ক্রাফট কিট", "Paper Craft Kit", "craft", "#BFE8CF", "5–8 years", 390, "কাটো, জোড়ো, নিজের খেলনা বানাও", "রঙিন কাগজ", "30টি কাগজ, আঠা, নকশার বই", "কাঁচি ব্যবহারের সময় বড় কেউ পাশে থাকুন।"],
];

/** নমুনা ডেটা। আসল বই, দাম, পৃষ্ঠা ও কাগজের তথ্য অ্যাডমিন প্যানেল থেকে বসান। */
export const DEMO_PRODUCTS: Product[] = [
  ...rows.map(([slug, title, titleEn, category, motif, tint, summary, featured], i): Product => ({
    id: `demo-${i + 1}`, slug, title, titleEn, category, ages: agesFor[category], summary,
    description: `${summary}। প্রতিটি পাতার এক পিঠে ছবি, তাই এক পাতার রং অন্য পাতার ছবি নষ্ট করে না।`,
    price: 499, stock: featured ? 20 : 5, preorder: true, bundle: true, featured: !!featured, published: true,
    pages: 64, size: "8.5 × 8.5 inch", paper: "120 GSM", contents: "", safety: "", motif, tint, images: [], createdAt: new Date(Date.UTC(2026, 11, 24, 0, 60 - i)).toISOString(),
  })),
  ...toys.map(([slug, title, titleEn, motif, tint, ages, price, summary, paper, contents, safety], i): Product => ({
    id: `demo-toy-${i + 1}`, slug, title, titleEn, category: "toys", ages, summary, description: `${summary}।`, price, stock: 5, preorder: false, bundle: false, featured: false, published: true,
    pages: 0, size: "", paper, contents, safety, motif, tint, images: [], createdAt: new Date(Date.UTC(2026, 11, 23, 12, 30 - i)).toISOString(),
  })),
  {
    id: "demo-21", slug: "brush-pen-14", title: "ব্রাশ পেন, 14 রং", titleEn: "Brush Pen Set", category: "colors", ages: "For everyone",
    summary: "নরম মাথার ব্রাশ পেন, বইয়ের সাথে মানানসই", description: "নরম মাথার 14 রঙের ব্রাশ পেন সেট। মোটা আর চিকন, দুই রকম দাগই টানা যায়।",
    price: 340, stock: 10, preorder: false, bundle: false, featured: false, published: true, pages: 0, size: "", paper: "", contents: "14টি ব্রাশ পেন", safety: "",
    motif: "pens", tint: "#BFE8CF", images: [], createdAt: new Date(Date.UTC(2026, 11, 23)).toISOString(),
  },
];
