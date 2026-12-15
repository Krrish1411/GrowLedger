// Central Support & Feedback Contact Configuration for GrowLedger
// To enable Email or Instagram buttons across Settings and Feedback notices,
// replace the placeholder values below with your real email address and Instagram handle.

export const GITHUB_REPO_URL = 'https://github.com/Krrish1411/GrowLedger';
export const GITHUB_ISSUES_URL = 'https://github.com/Krrish1411/GrowLedger/issues';

// Replace with your real support email (e.g. 'support@example.com')
export const SUPPORT_EMAIL = 'REPLACE_WITH_YOUR_EMAIL@example.com';

// Replace with your real Instagram username without '@' (e.g. 'growledger.app')
export const SUPPORT_INSTAGRAM_HANDLE = 'REPLACE_WITH_YOUR_INSTAGRAM_HANDLE';

const PLACEHOLDER_RE = /replace_with_|your_email|your_instagram|example\.com/i;

export function isConfiguredContactValue(value?: string | null): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_RE.test(trimmed);
}

/**
 * Validates external action URLs for remote notices and support cards.
 * Allows only https:// and mailto: URLs, and rejects unconfigured placeholders.
 */
export function sanitizeExternalActionUrl(url?: string | null): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const trimmed = url.trim();
  if (!trimmed || PLACEHOLDER_RE.test(trimmed)) return undefined;
  if (/^https:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^mailto:[^\s@]+@[^\s@]+\.[^\s@]+/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

export interface SupportContactChannels {
  githubIssuesUrl: string;
  email?: string;
  mailtoUrl?: string;
  instagramHandle?: string;
  instagramUrl?: string;
}

export function getSupportContactChannels(appVersion?: string): SupportContactChannels {
  const email = isConfiguredContactValue(SUPPORT_EMAIL) ? SUPPORT_EMAIL.trim() : undefined;
  const rawHandle = isConfiguredContactValue(SUPPORT_INSTAGRAM_HANDLE)
    ? SUPPORT_INSTAGRAM_HANDLE.trim().replace(/^@+/, '')
    : undefined;

  const subject = encodeURIComponent(
    appVersion ? `GrowLedger v${appVersion} — Bug Report / Feature Request` : 'GrowLedger — Bug Report / Feature Request'
  );
  const mailtoUrl = email ? sanitizeExternalActionUrl(`mailto:${email}?subject=${subject}`) : undefined;
  const instagramUrl = rawHandle
    ? sanitizeExternalActionUrl(`https://instagram.com/${encodeURIComponent(rawHandle)}`)
    : undefined;

  return {
    githubIssuesUrl: GITHUB_ISSUES_URL,
    email,
    mailtoUrl,
    instagramHandle: rawHandle,
    instagramUrl,
  };
}
