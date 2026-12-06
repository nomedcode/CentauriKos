import { DeleteObjectCommand, GetObjectCommand, NoSuchKey, PutObjectCommand, S3Client, S3ServiceException } from '@aws-sdk/client-s3'
import { createPresignedPost } from '@aws-sdk/s3-presigned-post'
import type { Storage, UploadTarget } from './storage.ts'

const UPLOAD_TARGET_TTL_SECONDS = 10 * 60

/** Stores files in an S3 bucket. The browser uploads directly with a presigned POST. */
export class S3Storage implements Storage {
  private readonly client: S3Client
  private readonly bucket: string

  constructor(bucket: string, region?: string) {
    this.bucket = bucket
    this.client = new S3Client(region ? { region } : {})
  }

  async createUploadTarget(key: string, contentType: string, maxBytes: number): Promise<UploadTarget> {
    const { url, fields } = await createPresignedPost(this.client, {
      Bucket: this.bucket,
      Key: key,
      Fields: { 'Content-Type': contentType },
      Conditions: [
        ['content-length-range', 1, maxBytes],
        ['eq', '$Content-Type', contentType],
      ],
      Expires: UPLOAD_TARGET_TTL_SECONDS,
    })
    return { url, fields }
  }

  async readStart(key: string, length: number): Promise<Uint8Array | null> {
    try {
      const response = await this.client.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key, Range: `bytes=0-${length - 1}` }),
      )
      return response.Body ? await response.Body.transformToByteArray() : new Uint8Array()
    } catch (error) {
      const notFound = error instanceof NoSuchKey || (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404)
      if (notFound) {
        return null
      }
      throw error
    }
  }

  async put(key: string, body: Uint8Array, contentType: string): Promise<void> {
    await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType }))
  }

  async delete(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }))
  }
}
