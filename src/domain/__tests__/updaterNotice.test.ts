import { describe, it, expect, beforeEach } from 'vitest';
import {
  dismissRemoteNotice,
  getDismissedNoticeIds,
  isNewerVersion,
  matchesNoticePlatform,
  shouldShowRemoteNotice,
} from '../../services/updater';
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
});
