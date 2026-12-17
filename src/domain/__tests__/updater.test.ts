import { describe, it, expect, beforeEach } from 'vitest';
import { isAutoUpdateEnabled, isNewerVersion, parseChangelog, setAutoUpdateEnabled } from '../../services/updater';

describe('isNewerVersion', () => {
  it('detects newer patch/minor/major versions', () => {
    expect(isNewerVersion('2.0.1', '2.0.0')).toBe(true);
    expect(isNewerVersion('1.0.0-beta.6', '2.0.0')).toBe(false);
    expect(isNewerVersion('2.0.0', '1.0.0-beta.6')).toBe(true);
  });

  it('treats identical versions as not newer', () => {
    expect(isNewerVersion('2.0.0', '2.0.0')).toBe(false);
  });

  it('treats pre-release as older than matching stable release', () => {
    expect(isNewerVersion('2.1.0-beta.1', '2.1.0')).toBe(false);
    expect(isNewerVersion('2.1.0', '2.1.0-beta.1')).toBe(true);
  });

  it('ignores leading v prefix', () => {
    expect(isNewerVersion('v2.0.1', '2.0.0')).toBe(true);
    expect(isNewerVersion('v2.0.0', '2.0.0')).toBe(false);
  });
});

describe('isAutoUpdateEnabled', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults to true and respects explicit opt-out', () => {
    expect(isAutoUpdateEnabled()).toBe(true);
    setAutoUpdateEnabled(false);
    expect(isAutoUpdateEnabled()).toBe(false);
    setAutoUpdateEnabled(true);
    expect(isAutoUpdateEnabled()).toBe(true);
  });
});

describe('parseChangelog', () => {
  it('extracts only What\'s New bullets and stops at horizontal divider or Earlier section', () => {
    const body = [
      '# 🏛️ GrowLedger v2.3.2',
      '- Legacy top note that should be ignored',
      '---',
      '### 🆕 What\'s New in v2.3.2',
      '- **Dark Theme Fix:** Fixed inputs.',
      '- **Keyboard Fix:** Fixed modal scroll.',
      '---',
      '### 📦 Earlier in v2.3.0',
      '- Old feature bullet',
    ].join('\n');

    expect(parseChangelog(body)).toEqual([
      '**Dark Theme Fix:** Fixed inputs.',
      '**Keyboard Fix:** Fixed modal scroll.',
    ]);
  });
});
