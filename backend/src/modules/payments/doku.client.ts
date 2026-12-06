import { createHash, createHmac, createPrivateKey, createSign } from 'node:crypto'
import type { KeyObject } from 'node:crypto'
import { env } from '#/config/env.ts'
import { toIsoWithOffset } from '#/helpers/date.ts'
import { randomDigits } from '#/helpers/random.ts'

/** DOKU SNAP API client for QRIS (MPM) payments. */

const TOKEN_PATH = '/authorization/v1/access-token/b2b'
const GENERATE_QR_PATH = '/snap-adapter/b2b/v1.0/qr/qr-mpm-generate'
const QUERY_QR_PATH = '/snap-adapter/b2b/v1.0/qr/qr-mpm-query'
const REQUEST_TIMEOUT_MS = 20_000

/** How long a generated QR code stays valid, in seconds. */
export const QR_VALIDITY_SECONDS = 3600

export type DokuPaymentStatus = 'paid' | 'pending' | 'refunded' | 'failed'

export interface GeneratedQr {
  referenceNo: string
  qrContent: string
}

export interface QrPaymentStatus {
  status: DokuPaymentStatus
  amount: number
  payerName: string | null
  issuerName: string | null
}

type DokuResponse = Record<string, any>

/** Access tokens are cached in memory and reused by warm Lambda instances. */
let cachedToken: { token: string; expiresAt: number } | null = null

function baseUrl(): string {
  return env.DOKU_MODE === 'sandbox' ? 'https://api-sandbox.doku.com' : 'https://api.doku.com'
}

export function notificationUrl(): string {
  return env.DOKU_NOTIFICATION_URL ?? env.APP_ORIGIN.replace(/\/+$/, '') + '/api/payments/doku-notify'
}

function privateKey(): KeyObject {
  try {
    const pem = Buffer.from((env.DOKU_PRIVATE_KEY ?? '').trim(), 'base64').toString('utf8')
    return createPrivateKey(pem)
  } catch {
    throw new Error('DOKU_PRIVATE_KEY tidak valid')
  }
}

/** HMAC-SHA512 signature for SNAP transaction requests. */
export function transactionSignature(path: string, accessToken: string, body: string, timestamp: string, secret: string): string {
  const bodyHash = createHash('sha256').update(body).digest('hex')
  const payload = `POST:${path}:${accessToken}:${bodyHash}:${timestamp}`
  return createHmac('sha512', secret).update(payload).digest('base64')
}

async function postJson(path: string, body: string, headers: Record<string, string>): Promise<DokuResponse> {
  let response: Response
  try {
    response = await fetch(baseUrl() + path, {
      method: 'POST',
      headers,
      body,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch (error) {
    throw new Error(`DOKU request gagal: ${(error as Error).message}`)
  }

  const text = await response.text()
  let data: unknown = null
  try {
    data = JSON.parse(text)
  } catch {
    data = null
  }
  if (response.status !== 200 || typeof data !== 'object' || data === null) {
    throw new Error(`DOKU ${path} HTTP ${response.status}: ${text.slice(0, 300)}`)
  }
  return data as DokuResponse
}

async function accessToken(): Promise<string> {
  const nowSeconds = Math.floor(Date.now() / 1000)
  if (cachedToken && cachedToken.expiresAt > nowSeconds) {
    return cachedToken.token
  }

  const clientId = env.DOKU_CLIENT_ID ?? ''
  const timestamp = toIsoWithOffset()
  const signature = createSign('RSA-SHA256').update(`${clientId}|${timestamp}`).sign(privateKey(), 'base64')

  const data = await postJson(TOKEN_PATH, '{"grantType":"client_credentials"}', {
    'Content-Type': 'application/json',
    'X-CLIENT-KEY': clientId,
    'X-TIMESTAMP': timestamp,
    'X-SIGNATURE': signature,
  })
  if (data.responseCode !== '2007300' || !data.accessToken) {
    throw new Error(`DOKU token ditolak: ${data.responseMessage ?? 'unknown'}`)
  }

  const ttlSeconds = Math.max(60, Number(data.expiresIn ?? 900)) - 30
  cachedToken = { token: data.accessToken, expiresAt: nowSeconds + ttlSeconds }
  return data.accessToken
}

async function signedPost(path: string, payload: object): Promise<DokuResponse> {
  const token = await accessToken()
  const body = JSON.stringify(payload)
  const timestamp = toIsoWithOffset()

  return postJson(path, body, {
    'Content-Type': 'application/json',
    'X-PARTNER-ID': env.DOKU_CLIENT_ID ?? '',
    'X-EXTERNAL-ID': randomDigits(18),
    'X-TIMESTAMP': timestamp,
    'X-SIGNATURE': transactionSignature(path, token, body, timestamp, env.DOKU_SECRET_KEY ?? ''),
    Authorization: `Bearer ${token}`,
    'CHANNEL-ID': 'H2H',
  })
}

/** Creates a dynamic QRIS code for an exact amount. */
export async function generateQr(partnerReferenceNo: string, amount: number, expiresAt: Date): Promise<GeneratedQr> {
  const data = await signedPost(GENERATE_QR_PATH, {
    partnerReferenceNo,
    amount: { value: `${amount}.00`, currency: 'IDR' },
    merchantId: env.DOKU_MERCHANT_ID,
    terminalId: env.DOKU_TERMINAL_ID,
    validityPeriod: toIsoWithOffset(expiresAt),
    additionalInfo: {
      postalCode: env.DOKU_POSTAL_CODE,
      feeType: '1',
      override_notification_url: notificationUrl(),
    },
  })

  const isValid =
    data.responseCode === '2004700' && data.referenceNo && data.qrContent && data.partnerReferenceNo === partnerReferenceNo
  if (!isValid) {
    throw new Error(`DOKU gagal membuat QRIS: ${data.responseMessage ?? 'unknown'}`)
  }
  return { referenceNo: data.referenceNo, qrContent: data.qrContent }
}

const STATUS_BY_CODE: Record<string, DokuPaymentStatus> = {
  '00': 'paid',
  '03': 'pending',
  '04': 'refunded',
  '05': 'failed',
  '06': 'failed',
}

/** Asks DOKU for the current status of a QRIS payment. */
export async function queryQr(referenceNo: string, partnerReferenceNo: string): Promise<QrPaymentStatus> {
  const data = await signedPost(QUERY_QR_PATH, {
    originalReferenceNo: referenceNo,
    originalPartnerReferenceNo: partnerReferenceNo,
    serviceCode: '47',
    merchantId: env.DOKU_MERCHANT_ID,
  })
  if (data.responseCode !== '2005100') {
    throw new Error(`DOKU query gagal: ${data.responseMessage ?? 'unknown'}`)
  }

  const amount = String(data.amount?.value ?? '0')
  const currency = data.amount?.currency ?? 'IDR'
  if (currency !== 'IDR' || !/^\d+(\.0+)?$/.test(amount)) {
    throw new Error('Nominal pembayaran DOKU tidak valid')
  }

  return {
    status: STATUS_BY_CODE[data.latestTransactionStatus ?? ''] ?? 'pending',
    amount: Number.parseInt(amount, 10),
    payerName: data.additionalInfo?.customerName ?? null,
    issuerName: data.additionalInfo?.issuerName ?? null,
  }
}
