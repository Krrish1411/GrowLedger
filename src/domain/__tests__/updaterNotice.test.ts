import { describe, it, expect, beforeEach } from 'vitest';
import {
  dismissRemoteNotice,
  extractRemoteNotices,
  filterAndSortPendingNotices,
  getDismissedNoticeIds,
  isNewerVersion,
  matchesNoticePlatform,
  shouldShowRemoteNotice,
} from '../../services/updater';
import {
  isConfiguredContactValue,
  sanitizeExternalActionUrl,
} from '../../config/support';
import type { RemoteNoticeInfo } from '../../types';

const baseNotice: RemoteNoticeInfo = {
  id: '2026-12-key-upgrade',
  enabled: true,
  type: 'warning',
  platforms: ['android'],
  minVersion: '1.0.0',
  maxVersion: '2.0.99',
  title: 'Reinstall Needed',
  message: 'Please save a backup before updating.',
};

const feedbackNotice: RemoteNoticeInfo = {
  id: 'v2.1.1-feedback-welcome',
  enabled: true,
  type: 'info',
  platforms: ['all'],
  title: 'Feedback Welcome',
  message: 'Any issue or feature request is welcome.',
};

describe('updater & remote notice targeting', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('detects semver upgrades accurately', () => {
    expect(isNewerVersion('2.1.0', '2.0.0')).toBe(true);
    expect(isNewerVersion('2.1.0', '2.1.0')).toBe(false);
  });

  it('matches distribution groups cleanly', () => {
    expect(matchesNoticePlatform(['all'], 'web')).toBe(true);
    expect(matchesNoticePlatform(['windows'], 'windows-setup')).toBe(true);
    expect(matchesNoticePlatform(['linux'], 'linux-appimage')).toBe(true);
    expect(matchesNoticePlatform(['android'], 'web')).toBe(false);
  });

  it('filters remote notice by enabled flag, version range, platform, and dismissed IDs', () => {
    expect(shouldShowRemoteNotice(baseNotice, '2.0.0', 'android', [])).toBe(true);
    expect(shouldShowRemoteNotice(baseNotice, '2.1.0', 'android', [])).toBe(false);
    expect(shouldShowRemoteNotice(baseNotice, '2.0.0', 'web', [])).toBe(false);
    expect(shouldShowRemoteNotice({ ...baseNotice, enabled: false }, '2.0.0', 'android', [])).toBe(false);

    dismissRemoteNotice(baseNotice.id);
    expect(getDismissedNoticeIds()).toContain(baseNotice.id);
    expect(shouldShowRemoteNotice(baseNotice, '2.0.0', 'android', getDismissedNoticeIds())).toBe(false);
  });

  it('extracts both hybrid multi-notice payloads and legacy root objects without duplicate IDs', () => {
    const hybrid = {
      ...baseNotice,
      notices: [feedbackNotice, baseNotice],
    };

    const extracted = extractRemoteNotices(hybrid);
    expect(extracted.map((n) => n.id)).toEqual([
      'v2.1.1-feedback-welcome',
      '2026-12-key-upgrade',
    ]);

    const legacy = extractRemoteNotices(baseNotice);
    expect(legacy).toHaveLength(1);
    expect(legacy[0].id).toBe(baseNotice.id);
  });

  it('prioritizes warning notices before info notices and handles queue dismissal', () => {
    const sorted = filterAndSortPendingNotices(
      [feedbackNotice, baseNotice],
      '2.0.0',
      'android',
      []
    );
    expect(sorted.map((n) => n.id)).toEqual([
      '2026-12-key-upgrade',
      'v2.1.1-feedback-welcome',
    ]);

    dismissRemoteNotice('2026-12-key-upgrade');
    const afterFirstDismiss = filterAndSortPendingNotices(
      [feedbackNotice, baseNotice],
      '2.0.0',
      'android',
      getDismissedNoticeIds()
    );
    expect(afterFirstDismiss.map((n) => n.id)).toEqual(['v2.1.1-feedback-welcome']);
  });

  it('sanitizes notice/support URLs and hides unconfigured placeholders', () => {
    expect(isConfiguredContactValue('REPLACE_WITH_YOUR_EMAIL@example.com')).toBe(false);
    expect(isConfiguredContactValue('REPLACE_WITH_YOUR_INSTAGRAM_HANDLE')).toBe(false);
    expect(isConfiguredContactValue('support@growledger.app')).toBe(true);

    expect(sanitizeExternalActionUrl('https://github.com/Krrish1411/GrowLedger/issues')).toBe(
      'https://github.com/Krrish1411/GrowLedger/issues'
    );
    expect(sanitizeExternalActionUrl('mailto:help@growledger.app?subject=Bug')).toBe(
      'mailto:help@growledger.app?subject=Bug'
    );
    expect(sanitizeExternalActionUrl('mailto:REPLACE_WITH_YOUR_EMAIL@example.com')).toBeUndefined();
    expect(sanitizeExternalActionUrl('https://instagram.com/REPLACE_WITH_YOUR_INSTAGRAM_HANDLE')).toBeUndefined();
    expect(sanitizeExternalActionUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeExternalActionUrl('http://insecure.example.org')).toBeUndefined();
  });
});
