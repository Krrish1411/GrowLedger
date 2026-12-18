import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { AppDistribution, AppVersionInfo, RemoteNoticeInfo, APP_VERSION } from '../types';
import { isPackagedNativeApp } from '../utils/runtime';

const AUTO_UPDATE_KEY = 'khataghar_auto_update_check';

const GITHUB_RELEASES_API = 'https://api.github.com/repos/Krrish1411/GrowLedger/releases';
const FALLBACK_VERSION_URL = 'https://raw.githubusercontent.com/Krrish1411/GrowLedger/main/public/version.json';
const REMOTE_NOTICE_URL = 'https://raw.githubusercontent.com/Krrish1411/GrowLedger/main/public/notice.json';
const LOCAL_VERSION_URL = './version.json';
const LAST_CHECK_KEY = 'khataghar_last_update_check';
const SESSION_UPDATE_CHECKED_KEY = 'growledger_session_update_checked';
const LAST_NOTICE_CHECK_KEY = 'growledger_last_notice_check';
const DISMISSED_NOTICES_KEY = 'growledger_dismissed_notice_ids';
const DEMO_NOTICE_SHOWN_KEY = 'growledger_notice_shown_demo_ids';
const REAL_VAULT_NOTICE_SHOWN_KEY = 'growledger_notice_shown_real_vault_ids';
const CHECK_INTERVAL_MS = 60 * 60 * 1000; // 1 Hour (plus fresh-launch session check)
const NOTICE_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 Hours

/**
 * Detect runtime platform and distribution package format.
 */
export async function detectDistribution(): Promise<AppDistribution> {
  if (Capacitor.isNativePlatform()) return 'android';

  if (typeof window !== 'undefined' && (window as any).electronAPI) {
    try {
      const electronAPI = (window as any).electronAPI;
      if (electronAPI.getStorageInfo) {
        const info = await electronAPI.getStorageInfo();
        if (info?.platform === 'win32') {
          return info.isPortable ? 'windows-portable' : 'windows-setup';
        }
        if (info?.platform === 'linux') {
          return info.isAppImage ? 'linux-appimage' : 'linux-deb';
        }
        if (info?.platform === 'darwin') {
          return 'mac';
        }
      }
      if (electronAPI.platform === 'win32') {
        return electronAPI.isPortable ? 'windows-portable' : 'windows-setup';
      }
      if (electronAPI.platform === 'linux') {
        return electronAPI.isAppImage ? 'linux-appimage' : 'linux-deb';
      }
      if (electronAPI.platform === 'darwin') {
        return 'mac';
      }
    } catch {}

    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('win')) return 'windows-setup';
    if (ua.includes('linux')) return 'linux-appimage';
    if (ua.includes('mac')) return 'mac';
  }

  // Check userAgent on web browsers as hint for download preference
  if (typeof navigator !== 'undefined') {
    const ua = navigator.userAgent.toLowerCase();
    if (ua.includes('android')) return 'android';
  }

  return 'web';
}

interface ParsedSemVer {
  major: number;
  minor: number;
  patch: number;
  prereleaseType: string;
  prereleaseNum: number;
}

export function parseSemVer(v: string): ParsedSemVer {
  const clean = (v || '').trim().replace(/^v/i, '');
  const [corePart, prePart] = clean.split('-');
  const coreNums = (corePart || '').split('.').map((n) => parseInt(n, 10) || 0);

  let prereleaseType = 'stable';
  let prereleaseNum = 0;

  if (prePart) {
    const match = prePart.match(/^([a-zA-Z]+)(?:\.?(\d+))?/);
    if (match) {
      prereleaseType = match[1].toLowerCase();
      prereleaseNum = match[2] ? parseInt(match[2], 10) : 0;
    } else {
      prereleaseType = prePart.toLowerCase();
    }
  }

  return {
    major: coreNums[0] || 0,
    minor: coreNums[1] || 0,
    patch: coreNums[2] || 0,
    prereleaseType,
    prereleaseNum,
  };
}

/**
 * Returns true if remote version is strictly newer than current version.
 * Fully supports SemVer 2.0.0 pre-releases (e.g. 1.0.0-beta.2 > 1.0.0-beta.1, 1.0.0 > 1.0.0-beta.1).
 */
export function isNewerVersion(remote: string, current: string): boolean {
  if (!remote || !current) return false;
  if (remote.trim() === current.trim()) return false;

  const r = parseSemVer(remote);
  const c = parseSemVer(current);

  if (r.major !== c.major) return r.major > c.major;
  if (r.minor !== c.minor) return r.minor > c.minor;
  if (r.patch !== c.patch) return r.patch > c.patch;

  // If major.minor.patch core versions match:
  if (r.prereleaseType === 'stable' && c.prereleaseType !== 'stable') return true;
  if (r.prereleaseType !== 'stable' && c.prereleaseType === 'stable') return false;

  const rank: Record<string, number> = { alpha: 1, beta: 2, rc: 3 };
  const rRank = rank[r.prereleaseType] || 0;
  const cRank = rank[c.prereleaseType] || 0;

  if (rRank !== cRank) return rRank > cRank;

  return r.prereleaseNum > c.prereleaseNum;
}

/**
 * Safe fetcher that avoids CORS preflight traps on GitHub raw/API.
 * Uses CapacitorHttp on native mobile to bypass WebView CORS entirely.
 * Uses standard fetch with query cache-busting and zero custom headers on Web/Electron.
 */
async function safeFetchJson<T>(url: string, timeoutMs: number = 8000): Promise<T | null> {
  const ts = Date.now();
  const cacheBustUrl = url.includes('?') ? `${url}&_t=${ts}` : `${url}?_t=${ts}`;

  if (Capacitor.isNativePlatform()) {
    try {
      const response = await CapacitorHttp.get({
        url: cacheBustUrl,
        connectTimeout: timeoutMs,
        readTimeout: timeoutMs,
      });
      if (response.status === 200 && response.data) {
        return typeof response.data === 'string' ? JSON.parse(response.data) : response.data;
      }
    } catch {}
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(cacheBustUrl, {
      method: 'GET',
      signal: controller.signal,
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Graceful fallback
  } finally {
    clearTimeout(timer);
  }

  return null;
}

/**
 * Parse changelog bullet points from GitHub release markdown body.
 * Targets the top "What's New" section when present and stops before historical sections.
 */
export function parseChangelog(body?: string): string[] {
  if (!body) return ['Performance improvements and cross-platform reliability updates.'];
  const lines = body.split('\n');
  const whatsNewIndex = lines.findIndex((line) => /^#{2,4}\s+.*what'?s new/i.test(line.trim()));
  const startIndex = whatsNewIndex >= 0 ? whatsNewIndex + 1 : 0;

  const bullets: string[] = [];
  for (let i = startIndex; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (trimmed === '---' || /^-{3,}$/.test(trimmed)) {
      if (whatsNewIndex >= 0 || bullets.length > 0) break;
      continue;
    }
    if (/^#{2,4}\s+.*(?:earlier in|highlights from)/i.test(trimmed)) {
      break;
    }
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || trimmed.startsWith('• ')) {
      bullets.push(trimmed.substring(2).trim());
    }
    if (bullets.length >= 6) break;
  }
  return bullets.length > 0
    ? bullets
    : ['Institutional financial ledger stability enhancements, bug fixes, and performance optimizations.'];
}

/**
 * Query GitHub Releases API to retrieve release information, including pre-releases (beta/alpha).
 */
export async function fetchRemoteVersionInfo(): Promise<AppVersionInfo> {
  // 1. Primary: GitHub Releases API (includes full asset URLs & pre-releases)
  try {
    const releases = await safeFetchJson<any[]>(GITHUB_RELEASES_API, 8000);
    if (Array.isArray(releases) && releases.length > 0) {
      // Sort releases by semver descending
      const sorted = [...releases].sort((a, b) => {
        const vA = a.tag_name || a.name || '';
        const vB = b.tag_name || b.name || '';
        return isNewerVersion(vA, vB) ? -1 : 1;
      });

      const topRelease = sorted[0];
      const tag = (topRelease.tag_name || topRelease.name || '1.0.0-beta.1').replace(/^v/, '');

      const downloads: AppVersionInfo['downloads'] = {};
      for (const asset of topRelease.assets || []) {
        const name = (asset.name || '').toLowerCase();
        const url = asset.browser_download_url;
        if (name.endsWith('.apk')) {
          downloads.android = url;
        } else if (name.includes('portable')) {
          downloads.windowsPortable = url;
        } else if (name.endsWith('.exe')) {
          downloads.windows = url;
        } else if (name.endsWith('.appimage')) {
          downloads.linux = url;
        } else if (name.endsWith('.deb')) {
          downloads.linuxDeb = url;
        } else if (name.endsWith('.tar.gz')) {
          downloads.linuxTar = url;
        } else if (name.endsWith('.dmg')) {
          downloads.mac = url;
        } else if (name.endsWith('.zip') && (name.includes('mac') || name.includes('darwin'))) {
          downloads.macZip = url;
        } else if (name.endsWith('.zip')) {
          downloads.webZip = url;
        }
      }

      return {
        version: tag,
        tagName: topRelease.tag_name || `v${tag}`,
        releaseDate: (topRelease.published_at || topRelease.created_at || new Date().toISOString()).split('T')[0],
        isPrerelease: Boolean(topRelease.prerelease),
        requiresReinstall: typeof topRelease.body === 'string' && topRelease.body.includes('[REINSTALL_REQUIRED]'),
        htmlUrl: topRelease.html_url || `https://github.com/Krrish1411/GrowLedger/releases/tag/${topRelease.tag_name}`,
        changelog: parseChangelog(topRelease.body),
        downloads,
      };
    }
  } catch {}

  // 2. Fallback: Query version.json from raw repository or local public
  try {
    const fallback =
      (await safeFetchJson<any>(FALLBACK_VERSION_URL, 6000)) ||
      (await safeFetchJson<any>(LOCAL_VERSION_URL, 4000));
    if (fallback && fallback.version) {
      return {
        version: fallback.version.replace(/^v/, ''),
        tagName: fallback.tagName || `v${fallback.version.replace(/^v/, '')}`,
        releaseDate: fallback.releaseDate || new Date().toISOString().split('T')[0],
        isPrerelease: fallback.version.includes('-'),
        requiresReinstall: Boolean(fallback.requiresReinstall),
        htmlUrl:
          fallback.htmlUrl ||
          `https://github.com/Krrish1411/GrowLedger/releases/tag/v${fallback.version.replace(/^v/, '')}`,
        changelog: Array.isArray(fallback.changelog) ? fallback.changelog : [fallback.changelog || 'Stability update'],
        downloads: fallback.downloads || {},
      };
    }
  } catch {}

  // 3. Graceful default if completely offline or rate limited (never throws)
  return {
    version: APP_VERSION,
    tagName: `v${APP_VERSION}`,
    releaseDate: new Date().toISOString().split('T')[0],
    isPrerelease: APP_VERSION.includes('-'),
    htmlUrl: 'https://github.com/Krrish1411/GrowLedger/releases',
    changelog: ['Institutional release with high-security zero-cloud encrypted ledger.'],
    downloads: {},
  };
}

export function isAutoUpdateEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const stored = localStorage.getItem(AUTO_UPDATE_KEY);
    return stored !== 'false';
  } catch {
    return true;
  }
}

export function setAutoUpdateEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(AUTO_UPDATE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

/**
 * Silent background update checker.
 * Runs once per fresh app launch (and at most once per hour within the same session)
 * so new releases surface automatically without waiting 24 hours.
 */
export async function checkDailyUpdate(currentVersion: string = APP_VERSION): Promise<AppVersionInfo | null> {
  try {
    if (!isAutoUpdateEnabled()) {
      return null;
    }

    const sessionChecked =
      typeof sessionStorage !== 'undefined'
        ? sessionStorage.getItem(SESSION_UPDATE_CHECKED_KEY) === '1'
        : false;
    const lastCheckStr = typeof window !== 'undefined' ? localStorage.getItem(LAST_CHECK_KEY) : null;
    const lastCheck = lastCheckStr ? parseInt(lastCheckStr, 10) : 0;
    const now = Date.now();

    if (sessionChecked && now - lastCheck < CHECK_INTERVAL_MS) {
      return null;
    }

    const data = await fetchRemoteVersionInfo();
    const gotLiveResult =
      Boolean(data?.downloads && Object.keys(data.downloads).length > 0) ||
      isNewerVersion(data.version, currentVersion);

    if (gotLiveResult) {
      try {
        localStorage.setItem(LAST_CHECK_KEY, String(now));
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(SESSION_UPDATE_CHECKED_KEY, '1');
        }
      } catch {
        // ignore storage errors
      }
    }

    if (data?.version && isNewerVersion(data.version, currentVersion)) {
      return data;
    }
    return null;
  } catch {
    // Silent fail for background check
    return null;
  }
}

function compareSemVer(a: string, b: string): number {
  if (isNewerVersion(a, b)) return 1;
  if (isNewerVersion(b, a)) return -1;
  return 0;
}

export function getDismissedNoticeIds(): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(DISMISSED_NOTICES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function dismissRemoteNotice(id: string): void {
  if (typeof localStorage === 'undefined' || !id) return;
  try {
    const existing = getDismissedNoticeIds().filter((x) => x !== id);
    localStorage.setItem(DISMISSED_NOTICES_KEY, JSON.stringify([...existing.slice(-29), id]));
  } catch {
    // ignore storage errors
  }
}

export type NoticeMilestoneContext = 'demo' | 'real_vault';

function getMilestoneStorageKey(context: NoticeMilestoneContext): string {
  return context === 'demo' ? DEMO_NOTICE_SHOWN_KEY : REAL_VAULT_NOTICE_SHOWN_KEY;
}

export function getMilestoneShownNoticeIds(context: NoticeMilestoneContext): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(getMilestoneStorageKey(context));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function markMilestoneNoticeShown(context: NoticeMilestoneContext, id: string): void {
  if (typeof localStorage === 'undefined' || !id) return;
  try {
    const key = getMilestoneStorageKey(context);
    const existing = getMilestoneShownNoticeIds(context).filter((x) => x !== id);
    localStorage.setItem(key, JSON.stringify([...existing.slice(-29), id]));
  } catch {
    // ignore storage errors
  }
}

export function matchesNoticePlatform(
  platforms: RemoteNoticeInfo['platforms'],
  dist: AppDistribution
): boolean {
  if (!Array.isArray(platforms) || platforms.length === 0 || platforms.includes('all')) {
    return true;
  }
  if (platforms.includes(dist)) return true;
  if (dist.startsWith('windows') && platforms.includes('windows')) return true;
  if (dist.startsWith('linux') && platforms.includes('linux')) return true;
  return false;
}

export function shouldShowRemoteNotice(
  notice: RemoteNoticeInfo | null | undefined,
  currentVersion: string,
  dist: AppDistribution,
  dismissedIds: string[]
): notice is RemoteNoticeInfo {
  if (!notice || !notice.enabled) return false;
  if (typeof notice.id !== 'string' || !notice.id.trim()) return false;
  if (typeof notice.title !== 'string' || !notice.title.trim()) return false;
  if (typeof notice.message !== 'string' || !notice.message.trim()) return false;
  if (dismissedIds.includes(notice.id)) return false;
  if (!matchesNoticePlatform(notice.platforms, dist)) return false;
  if (notice.minVersion && compareSemVer(currentVersion, notice.minVersion) < 0) return false;
  if (notice.maxVersion && compareSemVer(currentVersion, notice.maxVersion) > 0) return false;
  return true;
}

export function extractRemoteNotices(payload: unknown): RemoteNoticeInfo[] {
  if (!payload || typeof payload !== 'object') return [];

  const collected: RemoteNoticeInfo[] = [];
  const seenIds = new Set<string>();

  const pushIfValid = (item: unknown) => {
    if (!item || typeof item !== 'object') return;
    const candidate = item as RemoteNoticeInfo;
    if (typeof candidate.id !== 'string' || !candidate.id.trim()) return;
    const cleanId = candidate.id.trim();
    if (seenIds.has(cleanId)) return;
    seenIds.add(cleanId);
    collected.push({ ...candidate, id: cleanId });
  };

  if (Array.isArray(payload)) {
    for (const entry of payload) {
      pushIfValid(entry);
    }
    return collected;
  }

  const obj = payload as Record<string, unknown>;
  if (Array.isArray(obj.notices)) {
    for (const entry of obj.notices) {
      pushIfValid(entry);
    }
  }

  // Backward compatibility: support root-level RemoteNoticeInfo object (used by v2.1.0 builds)
  if (typeof obj.id === 'string' && obj.id.trim()) {
    pushIfValid(obj);
  }

  return collected;
}

const NOTICE_TYPE_PRIORITY: Record<string, number> = {
  warning: 0,
  update: 1,
  info: 2,
};

export function filterAndSortPendingNotices(
  notices: RemoteNoticeInfo[],
  currentVersion: string,
  dist: AppDistribution,
  dismissedIds: string[]
): RemoteNoticeInfo[] {
  return notices
    .filter((notice) => shouldShowRemoteNotice(notice, currentVersion, dist, dismissedIds))
    .sort((a, b) => {
      const pA = NOTICE_TYPE_PRIORITY[a.type || 'info'] ?? 2;
      const pB = NOTICE_TYPE_PRIORITY[b.type || 'info'] ?? 2;
      return pA - pB;
    });
}

/**
 * Fetches optional read-only remote announcements from public/notice.json on GitHub.
 * Runs across all platforms (Web, PWA, Desktop, Android) on first open and every 6 hours,
 * sends zero user data, and shows each notice id at most once.
 */
export async function fetchPendingRemoteNotices(
  currentVersion: string = APP_VERSION,
  force: boolean = false
): Promise<RemoteNoticeInfo[]> {
  try {
    const lastCheckStr = typeof localStorage !== 'undefined' ? localStorage.getItem(LAST_NOTICE_CHECK_KEY) : null;
    const lastCheck = lastCheckStr ? parseInt(lastCheckStr, 10) : 0;
    const now = Date.now();

    if (!force && lastCheck > 0 && now - lastCheck < NOTICE_CHECK_INTERVAL_MS) {
      return [];
    }

    const payload = await safeFetchJson<unknown>(`${REMOTE_NOTICE_URL}?t=${Date.now()}`, 6000);
    if (!payload) {
      return [];
    }

    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(LAST_NOTICE_CHECK_KEY, String(now));
      } catch {
        // ignore storage errors
      }
    }

    const dist = await detectDistribution();
    const dismissed = getDismissedNoticeIds();
    const extracted = extractRemoteNotices(payload);
    return filterAndSortPendingNotices(extracted, currentVersion, dist, dismissed);
  } catch {
    return [];
  }
}

/**
 * Backward-compatible single-notice helper returning the highest-priority pending notice.
 */
export async function fetchPendingRemoteNotice(
  currentVersion: string = APP_VERSION,
  force: boolean = false
): Promise<RemoteNoticeInfo | null> {
  const pending = await fetchPendingRemoteNotices(currentVersion, force);
  return pending[0] ?? null;
}

export function buildUpdateAvailableNotice(
  remoteVersion: AppVersionInfo,
  currentVersion: string,
  dist: AppDistribution
): RemoteNoticeInfo {
  const directDownload =
    dist === 'android'
      ? remoteVersion.downloads?.android
      : dist === 'windows-setup'
      ? remoteVersion.downloads?.windows
      : dist === 'windows-portable'
      ? remoteVersion.downloads?.windowsPortable
      : dist === 'linux-appimage'
      ? remoteVersion.downloads?.linux
      : dist === 'linux-deb'
      ? remoteVersion.downloads?.linuxDeb
      : dist === 'mac'
      ? remoteVersion.downloads?.mac
      : undefined;

  const primaryUrl =
    directDownload ||
    remoteVersion.htmlUrl ||
    'https://github.com/Krrish1411/GrowLedger/releases/latest';
  const releaseUrl =
    remoteVersion.htmlUrl || 'https://github.com/Krrish1411/GrowLedger/releases/latest';

  return {
    id: `update-available-v${remoteVersion.version}`,
    enabled: true,
    type: 'update',
    platforms: ['all'],
    title: `Update Available: GrowLedger v${remoteVersion.version}`,
    message: `You are running v${currentVersion}. Update to v${remoteVersion.version} first to get the latest fixes and improvements:`,
    bullets:
      Array.isArray(remoteVersion.changelog) && remoteVersion.changelog.length > 0
        ? remoteVersion.changelog.slice(0, 5)
        : ['Includes the latest bug fixes, security updates, and performance improvements.'],
    ctaLabel: `Download v${remoteVersion.version}`,
    ctaUrl: primaryUrl,
    links: [
      {
        id: 'download-update',
        label: `Download v${remoteVersion.version}`,
        url: primaryUrl,
        kind: 'web',
        variant: 'primary',
      },
      {
        id: 'release-notes',
        label: 'View Release Notes',
        url: releaseUrl,
        kind: 'github',
        variant: 'outline',
      },
    ],
  };
}

/**
 * Fetches all active remote developer notices for the current platform/version,
 * ignoring dismissed state and 6h throttle (used by Settings "Developer Notice" viewer).
 * If a newer app version exists, surfaces an Update Available notice FIRST.
 */
export async function fetchAllActiveRemoteNotices(
  currentVersion: string = APP_VERSION
): Promise<RemoteNoticeInfo[]> {
  try {
    const [dist, payload, remoteVersion] = await Promise.all([
      detectDistribution(),
      safeFetchJson<unknown>(`${REMOTE_NOTICE_URL}?t=${Date.now()}`, 6000),
      fetchRemoteVersionInfo().catch(() => null),
    ]);

    const activeRemoteNotices = payload
      ? filterAndSortPendingNotices(extractRemoteNotices(payload), currentVersion, dist, [])
      : [];

    if (remoteVersion && isNewerVersion(remoteVersion.version, currentVersion)) {
      return [
        buildUpdateAvailableNotice(remoteVersion, currentVersion, dist),
        ...activeRemoteNotices,
      ];
    }

    return activeRemoteNotices;
  } catch {
    return [];
  }
}

/**
 * Ensures active notices surface on BOTH first Demo open AND first Real Vault creation,
 * without one context's dismissal suppressing the other.
 */
export async function fetchMilestoneRemoteNotices(
  context: NoticeMilestoneContext,
  currentVersion: string = APP_VERSION
): Promise<RemoteNoticeInfo[]> {
  try {
    const payload = await safeFetchJson<unknown>(`${REMOTE_NOTICE_URL}?t=${Date.now()}`, 6000);
    if (!payload) return [];
    const dist = await detectDistribution();
    const shownInMilestone = getMilestoneShownNoticeIds(context);
    const extracted = extractRemoteNotices(payload);
    return filterAndSortPendingNotices(extracted, currentVersion, dist, shownInMilestone);
  } catch {
    return [];
  }
}
