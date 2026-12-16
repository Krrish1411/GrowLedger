import { describe, it, expect, beforeEach } from 'vitest';
import { isAutoUpdateEnabled, isNewerVersion, setAutoUpdateEnabled } from '../../services/updater';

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
