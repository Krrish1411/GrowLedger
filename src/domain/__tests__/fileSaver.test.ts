import { describe, it, expect, beforeEach, vi } from 'vitest';

const { mockSaveFile, mockShareFile, isNativeMock } = vi.hoisted(() => ({
  mockSaveFile: vi.fn(),
  mockShareFile: vi.fn(),
  isNativeMock: vi.fn(() => false),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: isNativeMock,
  },
  registerPlugin: vi.fn(() => ({
    saveFile: mockSaveFile,
    shareFile: mockShareFile,
  })),
}));

import {
  sanitizeDownloadFilename,
  inferNormalizedMime,
  decodeDataUrlPayload,
  buildPostSaveToastOptions,
  saveAppFile,
  shareSavedAndroidFile,
} from '../../services/fileSaver';

describe('fileSaver service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isNativeMock.mockReturnValue(false);
  });

  it('sanitizes filenames against path traversal and leading dots', () => {
    expect(sanitizeDownloadFilename('../../etc/passwd')).toBe('passwd');
    expect(sanitizeDownloadFilename('.hidden.khataghar')).toBe('hidden.khataghar');
    expect(sanitizeDownloadFilename('..hidden..name?.khataghar')).toBe('_hidden_name_.khataghar');
    expect(sanitizeDownloadFilename('folder\\sub\\GrowLedger_2026-12-15.khataghar')).toBe(
      'GrowLedger_2026-12-15.khataghar'
    );
    expect(sanitizeDownloadFilename('')).toBe('GrowLedger_File');
  });

  it('forces application/octet-stream for backup extensions so Android preserves extensions', () => {
    expect(inferNormalizedMime('vault.khataghar', 'application/json')).toBe('application/octet-stream');
    expect(inferNormalizedMime('auto.growledger', 'text/plain')).toBe('application/octet-stream');
    expect(inferNormalizedMime('report.pdf', 'application/pdf')).toBe('application/pdf');
    expect(inferNormalizedMime('ledger.csv', 'text/csv;charset=utf-8')).toBe('text/csv;charset=utf-8');
  });

  it('decodes base64 and UTF-8 data URLs accurately', () => {
    const b64 = decodeDataUrlPayload('data:text/plain;base64,SGVsbG8h');
    expect(b64.mimeType).toBe('text/plain');
    expect(new TextDecoder().decode(b64.bytes)).toBe('Hello!');

    const plain = decodeDataUrlPayload('data:text/csv,a%2Cb%0A1%2C2');
    expect(plain.mimeType).toBe('text/csv');
    expect(new TextDecoder().decode(plain.bytes)).toBe('a,b\n1,2');
  });

  it('builds Android toast with exact Downloads/GrowLedger path and optional Share action', async () => {
    const opts = buildPostSaveToastOptions({
      ok: true,
      platform: 'android',
      filename: 'vault.khataghar',
      mimeType: 'application/octet-stream',
      displayPath: 'Downloads/GrowLedger/vault.khataghar',
      folderLabel: 'Downloads/GrowLedger',
      uri: 'content://media/external/downloads/123',
      isAppScoped: false,
    });

    expect(opts.message).toBe('Saved to Downloads/GrowLedger/vault.khataghar');
    expect(opts.action?.label).toBe('Share');

    isNativeMock.mockReturnValue(true);
    mockShareFile.mockResolvedValueOnce({ shared: true });
    await opts.action?.onClick();
    expect(mockShareFile).toHaveBeenCalledWith({
      uri: 'content://media/external/downloads/123',
      filename: 'vault.khataghar',
      mimeType: 'application/octet-stream',
      title: 'vault.khataghar',
    });
  });

  it('builds app-scoped Android 9 hint toast and concise web toast', () => {
    const android9 = buildPostSaveToastOptions({
      ok: true,
      platform: 'android',
      filename: 'report.pdf',
      mimeType: 'application/pdf',
      displayPath: 'Android App Downloads/GrowLedger/report.pdf',
      folderLabel: 'Android App Downloads/GrowLedger',
      uri: 'content://com.khataghar.app.fileprovider/external_files/Download/GrowLedger/report.pdf',
      isAppScoped: true,
    });
    expect(android9.message).toContain('Tap Share to save anywhere');

    const web = buildPostSaveToastOptions({
      ok: true,
      platform: 'web',
      filename: 'report.pdf',
      mimeType: 'application/pdf',
      displayPath: 'report.pdf',
      folderLabel: 'Downloads',
    });
    expect(web.message).toBe('Saved report.pdf');
    expect(web.action).toBeUndefined();
  });

  it('routes native Android saves through GrowLedgerFilesPlugin and surfaces real failures', async () => {
    isNativeMock.mockReturnValue(true);
    mockSaveFile.mockResolvedValueOnce({
      uri: 'content://media/external/downloads/99',
      filename: 'backup.khataghar',
      folderLabel: 'Downloads/GrowLedger',
      displayPath: 'Downloads/GrowLedger/backup.khataghar',
      isAppScoped: false,
    });

    const res = await saveAppFile({
      content: '{"encrypted":true}',
      filename: '../backup.khataghar',
      mimeType: 'application/json',
      replaceExisting: true,
    });

    expect(mockSaveFile).toHaveBeenCalledWith({
      filename: 'backup.khataghar',
      mimeType: 'application/octet-stream',
      data: '{"encrypted":true}',
      encoding: 'utf8',
      subfolder: 'GrowLedger',
      replaceExisting: true,
    });
    expect(res).toEqual({
      ok: true,
      platform: 'android',
      filename: 'backup.khataghar',
      mimeType: 'application/octet-stream',
      displayPath: 'Downloads/GrowLedger/backup.khataghar',
      folderLabel: 'Downloads/GrowLedger',
      uri: 'content://media/external/downloads/99',
      isAppScoped: false,
    });

    mockSaveFile.mockRejectedValueOnce(new Error('Disk full'));
    await expect(
      saveAppFile({
        content: new Uint8Array([1, 2, 3]),
        filename: 'report.pdf',
        mimeType: 'application/pdf',
      })
    ).rejects.toThrow('Disk full');
  });

  it('no-ops shareSavedAndroidFile cleanly on web', async () => {
    isNativeMock.mockReturnValue(false);
    expect(await shareSavedAndroidFile('content://uri', 'a.pdf')).toBe(false);
    expect(mockShareFile).not.toHaveBeenCalled();
  });
});
