import { importJWK, jwtVerify, type JWK, type JWTPayload } from 'jose';

export interface LicenseClaims extends JWTPayload {
  typ: 'WetoSoftLicense';
  tenantId: string;
  company: string;
  email: string;
  plan: string;
  licenseId: string;
  installationId: string;
  startsAt: string;
  expiresAt: string;
  features: Record<string, unknown>;
}
export interface LicensingConfig {
  apiBaseUrl: string;
  issuer: string;
  audience: string;
}
export interface ActivationResult {
  token: string;
  licenseId: string;
  tenantId: string;
  expiresAt: string;
  retry?: boolean;
}
export interface RefreshResult {
  token: string;
  licenseId: string;
  expiresAt: string;
}
export interface LicenseStatus {
  licenseId: string;
  tenantId: string;
  company: string;
  plan: string;
  status: string;
  startsAt: string;
  expiresAt: string;
  serverTime: string;
}
export interface StoredLicense {
  token: string;
  licenseId: string;
  tenantId: string;
  expiresAt: string;
  savedAt: string;
}
export class LicensingApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly code: string) {
    super(message);
    this.name = 'LicensingApiError';
  }
}
function endpoint(config: LicensingConfig, path: string): string {
  const base = config.apiBaseUrl.endsWith('/') ? config.apiBaseUrl : `${config.apiBaseUrl}/`;
  return new URL(path.replace(/^\/+/, ''), base).toString();
}
async function requestJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: { 'content-type': 'application/json', ...init.headers },
      cache: 'no-store'
    });
  } catch {
    throw new Error('LICENSING_NETWORK_UNAVAILABLE');
  }
  const body = await response.json().catch(() => ({})) as Record<string, unknown>;
  if (!response.ok) {
    const code = typeof body.error === 'string' ? body.error : 'LICENSING_REQUEST_FAILED';
    throw new LicensingApiError(code, response.status, code);
  }
  return body as T;
}
export function createInstallationId(storage: Storage = localStorage): string {
  const key = 'wetosoft-food:installation-id';
  const current = storage.getItem(key);
  if (current && /^[A-Za-z0-9._-]{8,128}$/.test(current)) return current;
  const id = globalThis.crypto.randomUUID();
  storage.setItem(key, id);
  return id;
}
export async function fetchPublicSigningKey(config: LicensingConfig): Promise<JWK> {
  const result = await requestJson<{ publicJwk: JWK }>(endpoint(config, '/public-key'), { method: 'GET' });
  if (!result.publicJwk || result.publicJwk.kty !== 'OKP' || result.publicJwk.crv !== 'Ed25519' || result.publicJwk.kid !== 'wetosoft-license-1') {
    throw new Error('LICENSING_PUBLIC_KEY_INVALID');
  }
  return result.publicJwk;
}
export function activateLicense(config: LicensingConfig, activationCode: string, installationId: string): Promise<ActivationResult> {
  return requestJson(endpoint(config, '/activation'), {
    method: 'POST',
    body: JSON.stringify({ activationCode, installationId })
  });
}
export async function verifyLicenseToken(
  token: string,
  publicJwk: JWK,
  config: Pick<LicensingConfig, 'issuer' | 'audience'>,
  expectedInstallationId: string
): Promise<LicenseClaims> {
  const key = await importJWK(publicJwk, 'EdDSA');
  const { payload, protectedHeader } = await jwtVerify(token, key, {
    issuer: config.issuer,
    audience: config.audience,
    algorithms: ['EdDSA']
  });
  if (protectedHeader.kid !== 'wetosoft-license-1') throw new Error('LICENSING_KEY_ID_INVALID');
  if (payload.typ !== 'WetoSoftLicense') throw new Error('LICENSING_TOKEN_TYPE_INVALID');
  if (payload.installationId !== expectedInstallationId) throw new Error('LICENSING_INSTALLATION_MISMATCH');
  const claims = payload as LicenseClaims;
  if (!claims.licenseId || !claims.tenantId || !claims.plan || !claims.expiresAt || !claims.startsAt) {
    throw new Error('LICENSING_TOKEN_CLAIMS_INCOMPLETE');
  }
  return claims;
}
export function refreshLicense(config: LicensingConfig, licenseId: string, installationId: string): Promise<RefreshResult> {
  return requestJson(endpoint(config, '/license/refresh'), {
    method: 'POST',
    body: JSON.stringify({ licenseId, installationId })
  });
}
export function getLicenseStatus(config: LicensingConfig, licenseId: string, installationId: string): Promise<LicenseStatus> {
  return requestJson(endpoint(config, '/license/status'), {
    method: 'POST',
    body: JSON.stringify({ licenseId, installationId })
  });
}
const DB_NAME = 'wetosoft-food-license';
const STORE_NAME = 'license-data';
function openLicenseDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('LICENSE_STORAGE_UNAVAILABLE'));
  });
}
async function storeValue<T>(key: string, value: T): Promise<void> {
  const db = await openLicenseDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('LICENSE_STORAGE_WRITE_FAILED'));
    tx.onabort = () => reject(tx.error ?? new Error('LICENSE_STORAGE_WRITE_FAILED'));
  });
  db.close();
}
async function readValue<T>(key: string): Promise<T | null> {
  const db = await openLicenseDb();
  const value = await new Promise<T | null>((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(key);
    request.onsuccess = () => resolve((request.result as T | undefined) ?? null);
    request.onerror = () => reject(request.error ?? new Error('LICENSE_STORAGE_READ_FAILED'));
  });
  db.close();
  return value;
}
export const saveStoredLicense = (license: StoredLicense) => storeValue('license', license);
export const getStoredLicense = () => readValue<StoredLicense>('license');
export const saveCachedPublicKey = (key: JWK) => storeValue('public-key', key);
export const getCachedPublicKey = () => readValue<JWK>('public-key');
