import type { Settings } from "./types.js";

export interface PriceLine { price: number; qty: number; bundle: boolean }

/** অফারের বই যতগুলো, তার মধ্যে আগে 3টির সেট, তারপর 2টির সেট ধরা হয়। */
export function bundleSaving(count: number, s: Pick<Settings, "saveTwo" | "saveThree">): number {
  let best = 0;
  for (let threes = 0; threes * 3 <= count; threes++) {
    const twos = Math.floor((count - threes * 3) / 2);
    best = Math.max(best, threes * s.saveThree + twos * s.saveTwo);
  }
  return best;
}

export function deliveryFee(district: string, s: Pick<Settings, "localDistricts" | "localDelivery" | "otherDelivery">): number {
  return s.localDistricts.includes(district) ? s.localDelivery : s.otherDelivery;
}

export function priceCart(lines: PriceLine[], s: Pick<Settings, "saveTwo" | "saveThree">) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const count = lines.reduce((n, l) => n + (l.bundle ? l.qty : 0), 0);
  const saving = Math.min(bundleSaving(count, s), subtotal);
  return { subtotal, saving, total: subtotal - saving, bundleCount: count };
}
