import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater, type BundleInfo } from '@capgo/capacitor-updater';
import { compareVersions, CURRENT_VERSION } from './updateChecker';

export const OTA_MANIFEST_URL = 'https://noor-desktop.vercel.app/ota/version.json';
const OTA_VERSION_KEY = 'noor_ota_installed_version';

export interface OtaUpdateReady {
  version: string;
  notes: string;
  bundle: BundleInfo;
}

/** Notify CapacitorUpdater that the current bundle booted cleanly (prevents auto-rollback). */
export async function notifyOtaAppReady(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await CapacitorUpdater.notifyAppReady();
  } catch {
    // ignore on unsupported environments
  }
}

export function getActiveOtaVersion(): string {
  try {
    const stored = localStorage.getItem(OTA_VERSION_KEY);
    if (stored && compareVersions(stored, CURRENT_VERSION) > 0) {
      return stored;
    }
  } catch {
    // ignore
  }
  return CURRENT_VERSION;
}

function isTrustedOtaUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'noor-desktop.vercel.app' ||
        parsed.hostname === 'github.com' ||
        parsed.hostname.endsWith('.githubusercontent.com'))
    );
  } catch {
    return false;
  }
}

export async function checkAndDownloadOtaUpdate(): Promise<{
  status: 'up-to-date' | 'downloaded' | 'unavailable';
  update?: OtaUpdateReady;
}> {
  if (!Capacitor.isNativePlatform()) {
    return { status: 'unavailable' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`${OTA_MANIFEST_URL}?t=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return { status: 'unavailable' };
    const manifest = (await res.json()) as {
      version?: string;
      url?: string;
      notes?: string;
    };

    if (
      !manifest ||
      typeof manifest.version !== 'string' ||
      typeof manifest.url !== 'string' ||
      !isTrustedOtaUrl(manifest.url)
    ) {
      return { status: 'unavailable' };
    }

    const activeVersion = getActiveOtaVersion();
    if (compareVersions(manifest.version, activeVersion) <= 0) {
      return { status: 'up-to-date' };
    }

    // Download the new web bundle silently in the background
    const bundle = await CapacitorUpdater.download({
      url: manifest.url,
      version: manifest.version,
    });

    return {
      status: 'downloaded',
      update: {
        version: manifest.version,
        notes: typeof manifest.notes === 'string' ? manifest.notes.slice(0, 240) : '',
        bundle,
      },
    };
  } catch {
    return { status: 'unavailable' };
  }
}

export async function applyOtaUpdate(update: OtaUpdateReady): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    localStorage.setItem(OTA_VERSION_KEY, update.version);
  } catch {
    // ignore
  }
  await CapacitorUpdater.set(update.bundle);
}
