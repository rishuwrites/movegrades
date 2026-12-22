export interface ValidatedUpdateInfo {
  version: string;
  versionCode: number;
  apkUrl: string;
  apkSize?: string;
  sha256?: string;
  notes: string;
}

export const DEFAULT_ALLOWED_APK_HOSTS = ['github.com', 'objects.githubusercontent.com'] as const;
export const GITHUB_REPO_PREFIX = '/rishuwrites/movegrades/';

const SHA256_HEX_RE = /^[a-f0-9]{64}$/i;

export function buildAllowedApkHosts(extraHosts: string[] = []): string[] {
  const hosts = new Set<string>(DEFAULT_ALLOWED_APK_HOSTS);
  for (const h of extraHosts) {
    const clean = h.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0].split(':')[0];
    if (clean && !clean.includes(' ') && clean.includes('.')) {
      hosts.add(clean);
    }
  }
  return Array.from(hosts);
}

export function isAllowedApkUrl(rawUrl: string, allowedHosts: readonly string[]): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;

  const host = parsed.hostname.toLowerCase();
  const normalizedAllowed = new Set(allowedHosts.map((h) => h.trim().toLowerCase()));
  if (!normalizedAllowed.has(host)) return false;

  // Reject path traversal tricks or encoded slashes targeting another repo
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(parsed.pathname);
  } catch {
    return false;
  }
  if (decodedPath.includes('..') || decodedPath.includes('\\')) return false;

  // For github.com, strictly require the /rishuwrites/movegrades/ repository prefix
  if (host === 'github.com') {
    if (
      !parsed.pathname.startsWith(GITHUB_REPO_PREFIX) ||
      !decodedPath.startsWith(GITHUB_REPO_PREFIX)
    ) {
      return false;
    }
  }

  return true;
}

export function validateUpdateManifest(
  data: unknown,
  currentVersionCode: number,
  allowedHosts: readonly string[],
): ValidatedUpdateInfo | null {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const record = data as Record<string, unknown>;

  const versionCode = record.versionCode;
  if (
    typeof versionCode !== 'number' ||
    !Number.isInteger(versionCode) ||
    versionCode <= currentVersionCode
  ) {
    return null;
  }

  const version = typeof record.version === 'string' ? record.version.trim() : '';
  if (!version) return null;

  const apkUrl = typeof record.apkUrl === 'string' ? record.apkUrl.trim() : '';
  if (!isAllowedApkUrl(apkUrl, allowedHosts)) return null;

  let sha256: string | undefined;
  if (record.sha256 !== undefined && record.sha256 !== null && record.sha256 !== '') {
    if (typeof record.sha256 !== 'string') return null;
    const trimmed = record.sha256.trim().toLowerCase();
    if (!SHA256_HEX_RE.test(trimmed)) return null;
    sha256 = trimmed;
  }

  const notes = typeof record.notes === 'string' ? record.notes.trim() : 'New version available';
  const apkSize = typeof record.apkSize === 'string' ? record.apkSize.trim() : undefined;

  return {
    version,
    versionCode,
    apkUrl,
    ...(apkSize ? { apkSize } : {}),
    ...(sha256 ? { sha256 } : {}),
    notes,
  };
}
