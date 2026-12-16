import {
  CreateBucketCommand, DeleteObjectCommand, GetObjectCommand, HeadBucketCommand,
  HeadObjectCommand, PutObjectCommand, S3Client,
} from "@aws-sdk/client-s3";
import { Upload } from "@aws-sdk/lib-storage";
import { Readable } from "node:stream";

/** S3 protocol against the configured MinIO endpoint only. */
export class S3Storage {
  readonly client: S3Client;

  constructor(endpoint: string, accessKeyId: string, secretAccessKey: string) {
    this.client = new S3Client({
      endpoint, region: "us-east-1", forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
  }

  async bucketExists(Bucket: string): Promise<boolean> {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket }));
      return true;
    } catch (error: any) {
      if (error?.$metadata?.httpStatusCode === 404) return false;
      throw error;
    }
  }

  makeBucket(Bucket: string, _region: string) {
    return this.client.send(new CreateBucketCommand({ Bucket }));
  }

  async putObject(Bucket: string, Key: string, Body: Buffer | Readable, size: number, headers: Record<string, string>) {
    const { "Content-Type": ContentType, ...Metadata } = headers;
    const params = { Bucket, Key, Body, ContentType, Metadata, ContentLength: size >= 0 ? size : undefined };
    if (Buffer.isBuffer(Body)) return this.client.send(new PutObjectCommand(params));
    return new Upload({ client: this.client, params, leavePartsOnError: false }).done();
  }

  async getObject(Bucket: string, Key: string) {
    const { Body } = await this.client.send(new GetObjectCommand({ Bucket, Key }));
    if (!Body) throw new Error("MinIO returned an empty response");
    return Body;
  }

  statObject(Bucket: string, Key: string) {
    return this.client.send(new HeadObjectCommand({ Bucket, Key }));
  }

  removeObject(Bucket: string, Key: string) {
    return this.client.send(new DeleteObjectCommand({ Bucket, Key }));
  }
}
