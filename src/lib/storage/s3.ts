import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { randomUUID } from 'crypto'

type MediaStorageMode = 'local' | 'remote' | 'hybrid'

interface CosConfig {
  region: string
  bucket: string
  secretId: string
  secretKey: string
  endpoint: string
  publicBaseUrl: string
}

const DEFAULT_COS_REGION = 'ap-shanghai'
const DEFAULT_COS_BUCKET = 'fan-1316881246'
let hasShownMissingCosWarning = false

function normalizeStorageMode(rawMode: string | undefined): MediaStorageMode {
  const mode = (rawMode || '').trim().toLowerCase()
  if (mode === 'local' || mode === 'remote' || mode === 'hybrid') {
    return mode
  }
  return process.env.NODE_ENV === 'development' ? 'local' : 'remote'
}

function getCosConfig(): CosConfig {
  const region = process.env.COS_REGION || process.env.AWS_REGION || DEFAULT_COS_REGION
  const bucket = process.env.COS_BUCKET || process.env.AWS_S3_BUCKET || DEFAULT_COS_BUCKET
  const secretId = process.env.COS_SECRET_ID || process.env.AWS_ACCESS_KEY_ID || ''
  const secretKey = process.env.COS_SECRET_KEY || process.env.AWS_SECRET_ACCESS_KEY || ''
  const endpoint = process.env.COS_ENDPOINT || `https://cos.${region}.myqcloud.com`
  const publicBaseUrl =
    process.env.COS_PUBLIC_BASE_URL || `https://${bucket}.cos.${region}.myqcloud.com`

  return {
    region,
    bucket,
    secretId,
    secretKey,
    endpoint,
    publicBaseUrl,
  }
}

function isCosConfigured(config: CosConfig): boolean {
  return Boolean(config.bucket && config.secretId && config.secretKey)
}

function createCosClient(config: CosConfig): S3Client {
  return new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    credentials: {
      accessKeyId: config.secretId,
      secretAccessKey: config.secretKey,
    },
  })
}

function buildUniqueObjectKey(rawKey: string): string {
  const key = rawKey.replace(/^\/+/, '')
  const lastSlash = key.lastIndexOf('/')
  const lastDot = key.lastIndexOf('.')
  const suffix = randomUUID()

  if (lastDot > lastSlash) {
    return `${key.slice(0, lastDot)}-${suffix}${key.slice(lastDot)}`
  }

  return `${key}-${suffix}`
}

function formatPublicUrl(publicBaseUrl: string, key: string): string {
  return `${publicBaseUrl.replace(/\/$/, '')}/${key}`
}

export function getMediaStorageMode(): MediaStorageMode {
  return normalizeStorageMode(process.env.MEDIA_STORAGE_MODE)
}

export function isObjectStorageAvailable(): boolean {
  return isCosConfigured(getCosConfig())
}

export function shouldUploadToObjectStorage(): boolean {
  const mode = getMediaStorageMode()
  if (mode === 'local') {
    return false
  }

  if (!isObjectStorageAvailable()) {
    if (!hasShownMissingCosWarning) {
      console.warn(
        '[ObjectStorage] COS 未完整配置，已自动降级为本地存储。请检查 COS_SECRET_ID / COS_SECRET_KEY / COS_BUCKET。'
      )
      hasShownMissingCosWarning = true
    }
    return false
  }

  return true
}

export function shouldSaveLocalMediaCopy(): boolean {
  const mode = getMediaStorageMode()

  if (mode === 'local' || mode === 'hybrid') {
    return true
  }

  // remote 模式下，如果 COS 配置缺失，仍应保留本地兜底
  return !isObjectStorageAvailable()
}

export async function uploadBuffer(
  buffer: Buffer,
  key: string,
  contentType?: string
): Promise<string> {
  const config = getCosConfig()

  if (!isCosConfigured(config)) {
    throw new Error('COS storage is not configured')
  }

  const objectKey = buildUniqueObjectKey(key)
  const client = createCosClient(config)

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: objectKey,
        Body: buffer,
        ContentType: contentType || 'application/octet-stream',
      })
    )

    return formatPublicUrl(config.publicBaseUrl, objectKey)
  } catch (error) {
    console.error('COS Upload Error:', error)
    throw error
  }
}

export async function uploadFile(file: File, key: string): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer())
  return uploadBuffer(buffer, key, file.type)
}
