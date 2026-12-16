import { Capacitor, registerPlugin } from '@capacitor/core';
import type { ToastOptions } from '../ui/Toast';

export interface AndroidSaveFileParams {
  filename: string;
  mimeType: string;
  data: string;
  encoding: 'utf8' | 'base64';
  subfolder?: string;
  replaceExisting?: boolean;
  prunePrefix?: string;
  maxRetained?: number;
}

export interface AndroidSaveFileResponse {
  uri: string;
  filename: string;
  folderLabel: string;
  displayPath: string;
  isAppScoped?: boolean;
}

export interface AndroidShareFileParams {
  uri: string;
  filename: string;
  mimeType: string;
  title?: string;
}

export interface GrowLedgerFilesPluginInterface {
  saveFile(options: AndroidSaveFileParams): Promise<AndroidSaveFileResponse>;
  shareFile(options: AndroidShareFileParams): Promise<{ shared: boolean }>;
  openBackupFolder(): Promise<{ opened: boolean; message?: string }>;
}

const GrowLedgerFiles = registerPlugin<GrowLedgerFilesPluginInterface>('GrowLedgerFiles');

export interface SaveFileOptions {
  content: string | Uint8Array | ArrayBuffer;
  filename: string;
  mimeType?: string;
  subfolder?: string;
  replaceExisting?: boolean;
  prunePrefix?: string;
  maxRetained?: number;
  notifyToast?: boolean;
  toastMessage?: string;
}

export interface SaveFileResult {
  ok: true;
  platform: 'android' | 'web';
  filename: string;
  mimeType: string;
  displayPath: string;
  folderLabel: string;
  uri?: string;
  isAppScoped?: boolean;
}

export function sanitizeDownloadFilename(raw: string): string {
  const trimmed = (raw || '').trim();
  const base = trimmed.split(/[/\\]/).pop() || '';
  const cleaned = base
    .replace(/\.{2,}/g, '_')
    .replace(/[^a-zA-Z0-9._() -]/g, '_')
    .replace(/^\.+/, '')
    .trim();
  return cleaned || 'GrowLedger_File';
}

export function inferNormalizedMime(filename: string, rawMime?: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.khataghar') || lower.endsWith('.growledger') || lower.endsWith('.khata')) {
    return 'application/octet-stream';
  }
  const trimmed = (rawMime || '').trim();
  return trimmed || 'application/octet-stream';
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function decodeDataUrlPayload(
  dataUrl: string,
  fallbackMime: string = 'application/octet-stream'
): { bytes: Uint8Array; mimeType: string } {
  if (!dataUrl.startsWith('data:')) {
    throw new Error('Expected a data URL payload');
  }
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx <= 0) {
    throw new Error('Malformed data URL payload');
  }
  const header = dataUrl.slice(0, commaIdx);
  const payload = dataUrl.slice(commaIdx + 1);
  const mimeMatch = /^data:([^;,]+)/i.exec(header);
  const mimeType = mimeMatch ? mimeMatch[1] : fallbackMime;

  if (header.toLowerCase().includes(';base64')) {
    const raw = atob(payload);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      bytes[i] = raw.charCodeAt(i);
    }
    return { bytes, mimeType };
  }

  return {
    bytes: new TextEncoder().encode(decodeURIComponent(payload)),
    mimeType,
  };
}

export async function shareSavedAndroidFile(
  uri: string,
  filename: string,
  mimeType: string = 'application/octet-stream',
  title?: string
): Promise<boolean> {
  if (!Capacitor.isNativePlatform() || !uri) return false;
  const res = await GrowLedgerFiles.shareFile({
    uri,
    filename: sanitizeDownloadFilename(filename),
    mimeType: inferNormalizedMime(filename, mimeType),
    title: title || filename,
  });
  return Boolean(res?.shared);
}

export async function openAppBackupFolder(): Promise<{
  opened: boolean;
  path?: string;
  message?: string;
}> {
  if (typeof window !== 'undefined') {
    const win = window as unknown as {
      electronAPI?: {
        system?: {
          openBackupFolder?: () => Promise<{ opened: boolean; path?: string; message?: string }>;
        };
      };
    };
    if (win.electronAPI?.system?.openBackupFolder) {
      return await win.electronAPI.system.openBackupFolder();
    }
  }
  if (Capacitor.isNativePlatform()) {
    return await GrowLedgerFiles.openBackupFolder();
  }
  return { opened: false, message: 'Check your browser Downloads folder.' };
}

export function emitGlobalToast(options: ToastOptions): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  window.dispatchEvent(new CustomEvent<ToastOptions>('growledger-toast', { detail: options }));
}

export function buildPostSaveToastOptions(
  result: SaveFileResult,
  customWebMessage?: string
): ToastOptions {
  if (result.platform === 'android') {
    const message = result.isAppScoped
      ? `Saved to ${result.displayPath} (Tap Share to save anywhere)`
      : `Saved to ${result.displayPath}`;
    return {
      message,
      duration: 8000,
      action: result.uri
        ? {
            label: 'Share',
            onClick: async () => {
              try {
                await shareSavedAndroidFile(
                  result.uri!,
                  result.filename,
                  result.mimeType,
                  result.filename
                );
              } catch (err) {
                const errMsg =
                  err instanceof Error ? err.message : 'Unable to open Android share sheet';
                emitGlobalToast({ message: errMsg, duration: 4000 });
              }
            },
          }
        : undefined,
    };
  }

  return {
    message: customWebMessage || `Saved ${result.filename}`,
    duration: 3800,
  };
}

export async function saveAppFile(options: SaveFileOptions): Promise<SaveFileResult> {
  const safeFilename = sanitizeDownloadFilename(options.filename);
  const safeMime = inferNormalizedMime(safeFilename, options.mimeType);
  const subfolder = options.subfolder || 'GrowLedger';

  let result: SaveFileResult;

  if (Capacitor.isNativePlatform()) {
    let data: string;
    let encoding: 'utf8' | 'base64';

    if (typeof options.content === 'string') {
      data = options.content;
      encoding = 'utf8';
    } else {
      const bytes =
        options.content instanceof Uint8Array
          ? options.content
          : new Uint8Array(options.content);
      data = uint8ArrayToBase64(bytes);
      encoding = 'base64';
    }

    const nativeRes = await GrowLedgerFiles.saveFile({
      filename: safeFilename,
      mimeType: safeMime,
      data,
      encoding,
      subfolder,
      replaceExisting: Boolean(options.replaceExisting),
      prunePrefix: options.prunePrefix,
      maxRetained: options.maxRetained,
    });

    if (!nativeRes || !nativeRes.displayPath) {
      throw new Error('Android file save returned an empty result');
    }

    result = {
      ok: true,
      platform: 'android',
      filename: nativeRes.filename || safeFilename,
      mimeType: safeMime,
      displayPath: nativeRes.displayPath,
      folderLabel: nativeRes.folderLabel || `Downloads/${subfolder}`,
      uri: nativeRes.uri,
      isAppScoped: Boolean(nativeRes.isAppScoped),
    };
  } else {
    const blobPart: BlobPart =
      typeof options.content === 'string'
        ? options.content
        : options.content instanceof Uint8Array
        ? new Uint8Array(options.content)
        : options.content;
    const blob = new Blob([blobPart], { type: safeMime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    result = {
      ok: true,
      platform: 'web',
      filename: safeFilename,
      mimeType: safeMime,
      displayPath: safeFilename,
      folderLabel: 'Downloads',
    };
  }

  if (options.notifyToast) {
    emitGlobalToast(buildPostSaveToastOptions(result, options.toastMessage));
  }

  return result;
}

export async function saveDataUrlFile(
  dataUrl: string,
  filename: string,
  fallbackMime: string = 'application/octet-stream',
  notifyToast: boolean = true
): Promise<SaveFileResult> {
  if (!dataUrl) {
    throw new Error('No file data available to download');
  }

  if (dataUrl.startsWith('data:')) {
    const { bytes, mimeType } = decodeDataUrlPayload(dataUrl, fallbackMime);
    return saveAppFile({
      content: bytes,
      filename,
      mimeType: mimeType || fallbackMime,
      notifyToast,
    });
  }

  const response = await fetch(dataUrl);
  const buffer = await response.arrayBuffer();
  return saveAppFile({
    content: buffer,
    filename,
    mimeType: fallbackMime,
    notifyToast,
  });
}
