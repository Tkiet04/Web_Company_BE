import { Client as MinioClient } from "minio";
import dotenv from "dotenv";

dotenv.config();
// Parse endpoint to extract host, port, and SSL
const parseEndpoint = (endpoint: string) => {
  if (
    endpoint &&
    (endpoint.startsWith("http://") || endpoint.startsWith("https://"))
  ) {
    const url = new URL(endpoint);
    return {
      endPoint: url.hostname,
      port: url.port
        ? parseInt(url.port, 10)
        : url.protocol === "https:"
        ? 443
        : 80,
      useSSL: url.protocol === "https:",
    };
  }
  return {
    endPoint: endpoint || "localhost",
    port: parseInt(process.env.MINIO_PORT || "9000", 10),
    useSSL: process.env.MINIO_USE_SSL === "true",
  };
};
const endpointConfig = parseEndpoint(process.env.MINIO_ENDPOINT || "localhost");
// Configure MinIO client using environment variables
const minioClient = new MinioClient({
  endPoint: process.env.MINIO_ENDPOINT || "localhost",
  port: parseInt(process.env.MINIO_PORT || "9000", 10),
  useSSL: process.env.MINIO_USE_SSL === "true",
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY,
});

// Custom error classes
class MinioBucketError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MinioBucketError";
  }
}

// Ensure bucket exists and set public read policy
async function ensureBucket(bucketName: string): Promise<void> {
  try {
    const exists = await minioClient.bucketExists(bucketName);
    if (!exists) {
      await minioClient.makeBucket(bucketName);

      // Set public read policy using MinIO SDK
      const policy = {
        Version: "2012-10-17",
        Statement: [
          {
            Effect: "Allow",
            Principal: { AWS: ["*"] },
            Action: ["s3:GetObject"],
            Resource: [`arn:aws:s3:::${bucketName}/*`],
          },
        ],
      };
      await minioClient.setBucketPolicy(bucketName, JSON.stringify(policy));
    }
  } catch (err: any) {
    throw new MinioBucketError(
      `Không thể tạo bucket ${bucketName}: ${err.message}`
    );
  }
}

// Generate public URL for an object
function getPublicUrl(bucketName: string, objectPath: string): string {
  const endpoint = process.env.MINIO_DOMAIN || "";
  return `${endpoint}/${bucketName}/${objectPath}`;
}

// Ensure images bucket exists (for both UserProfile and Product)
async function ensureImagesBucket(): Promise<void> {
  await ensureBucket("images");
}

// Ensure user profile bucket exists
async function ensureUserProfileBucket(): Promise<void> {
  await ensureImagesBucket();
}

// Ensure product bucket exists
async function ensureProductBucket(): Promise<void> {
  await ensureImagesBucket();
}

// Get user profile bucket name
function getUserProfileBucketName(): string {
  return "images";
}

// Get product bucket name
function getProductBucketName(): string {
  return "images";
}

// Legacy function for backward compatibility
async function ensureUserBucket(userId: string): Promise<string> {
  await ensureUserProfileBucket();
  return getUserProfileBucketName();
}

export {
  minioClient,
  ensureBucket,
  ensureImagesBucket,
  ensureUserProfileBucket,
  ensureProductBucket,
  getUserProfileBucketName,
  getProductBucketName,
  ensureUserBucket, // Legacy export for backward compatibility
  MinioBucketError,
  getPublicUrl,
};
