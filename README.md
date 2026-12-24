# Happy Moment: backend

দোকানের API: পণ্য, অর্ডার, স্টক, অ্যাডমিন লগইন ও ফাইল আপলোড।
সাইটের কোড আলাদা repo-তে: [happymoments-frontend](https://github.com/alfa-creative/happymoments-frontend)

**যা দিয়ে বানানো:** TypeScript, Hono, MongoDB, AWS S3। Vercel, Render বা যেকোনো Node সার্ভারে চলে।

## ১. চালানো

Node.js 20.9 বা নতুন লাগবে।

```bash
npm install
cp .env.example .env
npm run admin:password   # API_KEY, পাসওয়ার্ডের হ্যাশ ও SESSION_SECRET বানায়
npm run dev              # http://localhost:4000
```

ছাপানো তিন লাইন আর `ADMIN_EMAIL` `.env`-এ বসান। `API_KEY` frontend-এও হুবহু একই হবে।

## ২. MongoDB

1. MongoDB Atlas-এ cluster ও database user বানিয়ে `MONGODB_URI` বসান।
2. **Network Access**-এ সার্ভারের IP দিন। Vercel-এ চালাতে হলে `0.0.0.0/0` লাগে, তাই user-এর পাসওয়ার্ড লম্বা রাখুন।
3. নমুনা পণ্য নিতে চাইলে `npm run seed`। আসল পণ্য দিয়ে শুরু করলে লাগবে না।

## ৩. নিরাপত্তা

- `/api`-র সব পথে `x-api-key` লাগে, তাই শুধু আমাদের frontend-ই ডাকতে পারে।
- দাম, ছাড় ও ডেলিভারি সব সময় এখানে নতুন করে হিসাব হয়। ব্রাউজারের দাম বিশ্বাস করা হয় না।
- ছাপার PDF গোপন থাকে, শুধু অ্যাডমিন ৫ মিনিটের লিংকে নামাতে পারে।

## ৪. AWS S3

1. একটা bucket বানান, যেমন `happy-moment-files`।
2. **Block public access**-এ শুধু নিচের দুটো bucket policy-র টিক তুলুন, ACL-এর দুটো থাকুক।
3. **Bucket policy** (শুধু `public/` ফোল্ডার খোলা, ছাপার PDF গোপন থাকে):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "PublicImages", "Effect": "Allow", "Principal": "*",
    "Action": "s3:GetObject", "Resource": "arn:aws:s3:::happy-moment-files/public/*"
  }]
}
```

4. **CORS** (নিজের ডোমেইন বসান):

```json
[{ "AllowedOrigins": ["http://localhost:3000", "https://happymomentbd.com"], "AllowedMethods": ["PUT"], "AllowedHeaders": ["*"] }]
```

5. IAM-এ আলাদা user বানিয়ে শুধু এই অনুমতি দিন, তারপর তার access key `.env`-এ বসান:

```json
{
  "Version": "2012-10-17",
  "Statement": [{ "Effect": "Allow", "Action": ["s3:PutObject", "s3:GetObject"], "Resource": "arn:aws:s3:::happy-moment-files/*" }]
}
```

`S3_PUBLIC_URL` হবে `https://happy-moment-files.s3.ap-south-1.amazonaws.com` অথবা আপনার CloudFront ঠিকানা।

## ৫. অনলাইনে তোলা

- **Vercel:** repo import করুন, `.env.example`-এর সব মান Environment Variables-এ দিন।
- **Render:** Build `npm install && npm run build`, Start `npm start`।

`SITE_URL`-এ frontend-এর আসল `https://` ঠিকানা দিন।

## API

| পথ | কাজ |
|---|---|
| `GET /api/products`, `GET /api/products/:slug` | দোকানের পণ্য |
| `GET /api/settings` | ডেলিভারি চার্জ, ছাড়, যোগাযোগ |
| `POST /api/orders`, `POST /api/orders/track` | অর্ডার দেওয়া ও খোঁজা |
| `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me` | লগইন |
| `/api/admin/products`, `/api/admin/orders`, `/api/admin/settings`, `/api/admin/stats` | অ্যাডমিন |
| `POST /api/admin/upload`, `GET /api/admin/file` | S3 আপলোড ও ছাপার PDF |

পণ্যের ধরন, তথ্যের গঠন বা দামের হিসাব বদলালে `src/lib/types.ts` ও `src/lib/pricing.ts` দুই repo-তেই বদলান। হিসাবের পরীক্ষা: `npm test`।
