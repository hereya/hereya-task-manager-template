import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let s3Client: S3Client | null = null;

function getClient(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({});
  }
  return s3Client;
}

function bucketName(): string {
  return process.env.BUCKET_NAME ?? process.env.bucketName ?? "";
}

export async function getUploadUrl(
  key: string,
  contentType: string
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: bucketName(),
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(getClient(), command, { expiresIn: 900 });
}

export async function getDownloadUrl(key: string): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: bucketName(),
    Key: key,
  });
  return getSignedUrl(getClient(), command, { expiresIn: 900 });
}

export function getS3Domain(): string {
  const bucket = bucketName();
  const region = process.env.AWS_REGION ?? process.env.awsRegion ?? "eu-west-1";
  return `https://${bucket}.s3.${region}.amazonaws.com`;
}
