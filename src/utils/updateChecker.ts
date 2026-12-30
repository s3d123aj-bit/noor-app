import { safeExternalUrl } from './validation';

export const GITHUB_REPO = 's3d123aj-bit/noor-app';
export const CURRENT_VERSION: string =
  (import.meta.env.VITE_APP_VERSION as string | undefined) || '1.0.0';

export interface UpdateInfo {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  releaseUrl: string;
  apkUrl: string | null;
  notes: string;
}

/** Compare semver-like strings: returns 1 if a > b, -1 if a < b, 0 if equal. */
export function compareVersions(a: string, b: string): number {
  const clean = (v: string) =>
    v
      .trim()
      .replace(/^v/i, '')
      .split('.')
      .map((n) => {
        const parsed = parseInt(n, 10);
        return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
      });
  const pa = clean(a);
  const pb = clean(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function isTrustedGitHubUrl(url: string): string | null {
  const safe = safeExternalUrl(url);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    if (parsed.hostname === 'github.com' || parsed.hostname.endsWith('.githubusercontent.com')) {
      return safe;
    }
    return null;
  } catch {
    return null;
  }
}

export async function checkForAppUpdate(): Promise<UpdateInfo | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      body?: string;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };

    if (!data?.tag_name || typeof data.tag_name !== 'string') return null;

    const latestVersion = data.tag_name.replace(/^v/i, '').trim();
    const releaseUrl =
      (data.html_url && isTrustedGitHubUrl(data.html_url)) ||
      `https://github.com/${GITHUB_REPO}/releases/latest`;

    const apkAsset = Array.isArray(data.assets)
      ? data.assets.find((a) => typeof a?.name === 'string' && a.name.toLowerCase().endsWith('.apk'))
      : undefined;

    const apkUrl =
      apkAsset?.browser_download_url ? isTrustedGitHubUrl(apkAsset.browser_download_url) : null;

    return {
      hasUpdate: compareVersions(latestVersion, CURRENT_VERSION) > 0,
      currentVersion: CURRENT_VERSION,
      latestVersion,
      releaseUrl,
      apkUrl,
      notes: typeof data.body === 'string' ? data.body.trim().slice(0, 300) : '',
    };
  } catch {
    return null;
  }
}
