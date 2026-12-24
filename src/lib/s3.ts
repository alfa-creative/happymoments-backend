import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

const MB = 1024 * 1024;
export const UPLOAD_RULES = {
  image: { types: { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as Record<string, string>, max: 8 * MB, prefix: "public/products" },
  print: { types: { "application/pdf": "pdf" } as Record<string, string>, max: 200 * MB, prefix: "private/print" },
};

export const hasS3 = () => Boolean(process.env.S3_BUCKET && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

let client: S3Client | undefined;
const s3 = () => (client ??= new S3Client({
  region: process.env.AWS_REGION || "ap-south-1",
  requestChecksumCalculation: "WHEN_REQUIRED",
  ...(process.env.S3_ENDPOINT ? { endpoint: process.env.S3_ENDPOINT, forcePathStyle: true } : {}),
}));

/** ফাইল সরাসরি ব্রাউজার থেকে S3-তে যায়; সার্ভার শুধু অল্প সময়ের অনুমতি দেয়। */
export async function createUpload(kind: keyof typeof UPLOAD_RULES, type: string, size: number) {
  const rule = UPLOAD_RULES[kind];
  const key = `${rule.prefix}/${randomUUID()}.${rule.types[type]}`;
  const url = await getSignedUrl(
    s3(),
    new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key, ContentType: type, ContentLength: size }),
    { expiresIn: 300, signableHeaders: new Set(["content-type", "content-length"]) },
  );
  return { url, key };
}

export const privateDownload = (key: string) =>
  getSignedUrl(s3(), new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: key }), { expiresIn: 300 });

export const imageUrl = (key: string) => `${(process.env.S3_PUBLIC_URL || "").replace(/\/$/, "")}/${key}`;
