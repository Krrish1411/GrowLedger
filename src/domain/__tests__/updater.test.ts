import { describe, it, expect } from 'vitest';
import { isNewerVersion } from '../../services/updater';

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
