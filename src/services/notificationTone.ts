export type NotificationTone = 'chime' | 'bell' | 'ping' | 'custom' | 'silent';

export interface CustomToneMeta {
  name: string;
  mimeType: string;
  size: number;
  updatedAt: number;
}

interface StoredCustomTone extends CustomToneMeta {
  blob: Blob;
}

const TONE_STORAGE_KEY = 'growledger_notification_tone';
const LEGACY_TONE_STORAGE_KEY = 'khataghar_notification_tone';
const AUDIO_DB_NAME = 'growledger_notification_audio';
const AUDIO_STORE_NAME = 'tones';
const CUSTOM_TONE_KEY = 'custom_primary';
const MAX_AUDIO_BYTES = 1.5 * 1024 * 1024; // 1.5 MB
const ALLOWED_AUDIO_EXT = /\.(mp3|wav|ogg|m4a|aac|webm)$/i;

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeStopTimer: number | null = null;

export function getSavedNotificationTone(): NotificationTone {
  if (typeof localStorage === 'undefined') return 'chime';
  const raw =
    localStorage.getItem(TONE_STORAGE_KEY) ??
    localStorage.getItem(LEGACY_TONE_STORAGE_KEY);
  if (raw === 'chime' || raw === 'bell' || raw === 'ping' || raw === 'custom' || raw === 'silent') {
    return raw;
  }
  return 'chime';
}

export function setSavedNotificationTone(tone: NotificationTone): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(TONE_STORAGE_KEY, tone);
  localStorage.setItem(LEGACY_TONE_STORAGE_KEY, tone);
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(AUDIO_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE_NAME)) {
        db.createObjectStore(AUDIO_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open audio DB'));
  });
}

export async function saveCustomNotificationTone(file: File): Promise<CustomToneMeta> {
  const isAudioMime = file.type.startsWith('audio/');
  const isAudioExt = ALLOWED_AUDIO_EXT.test(file.name);
  if (!isAudioMime && !isAudioExt) {
    throw new Error('Please choose a valid audio file (.mp3, .wav, .ogg, .m4a, or .aac).');
  }
  if (file.size === 0 || file.size > MAX_AUDIO_BYTES) {
    throw new Error('Custom tone must be under 1.5 MB.');
  }

  const record: StoredCustomTone = {
    name: file.name,
    mimeType: file.type || 'audio/mpeg',
    size: file.size,
    updatedAt: Date.now(),
    blob: file.slice(0, file.size, file.type || 'audio/mpeg'),
  };

  const db = await openAudioDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
      tx.objectStore(AUDIO_STORE_NAME).put(record, CUSTOM_TONE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to save custom tone'));
    });
  } finally {
    db.close();
  }

  return {
    name: record.name,
    mimeType: record.mimeType,
    size: record.size,
    updatedAt: record.updatedAt,
  };
}

async function loadStoredCustomTone(): Promise<StoredCustomTone | null> {
  try {
    const db = await openAudioDb();
    try {
      return await new Promise<StoredCustomTone | null>((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE_NAME, 'readonly');
        const req = tx.objectStore(AUDIO_STORE_NAME).get(CUSTOM_TONE_KEY);
        req.onsuccess = () => resolve((req.result as StoredCustomTone | undefined) ?? null);
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  } catch {
    return null;
  }
}

export async function getCustomNotificationToneMeta(): Promise<CustomToneMeta | null> {
  const rec = await loadStoredCustomTone();
  if (!rec) return null;
  return {
    name: rec.name,
    mimeType: rec.mimeType,
    size: rec.size,
    updatedAt: rec.updatedAt,
  };
}

export async function clearCustomNotificationTone(): Promise<void> {
  stopActiveCustomAudio();
  try {
    const db = await openAudioDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(AUDIO_STORE_NAME, 'readwrite');
        tx.objectStore(AUDIO_STORE_NAME).delete(CUSTOM_TONE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  } catch {
    // ignore cleanup errors
  }
}

export function stopActiveCustomAudio(): void {
  if (activeStopTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeStopTimer);
    activeStopTimer = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    try {
      URL.revokeObjectURL(activeAudioUrl);
    } catch {
      // ignore
    }
    activeAudioUrl = null;
  }
}

export function playSynthesizedTone(tone: Exclude<NotificationTone, 'custom'>): void {
  if (tone === 'silent' || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (tone === 'chime') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(698.46, now);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880.0, now + 0.12);
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.15);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.45);
    } else if (tone === 'bell') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.8);
    } else if (tone === 'ping') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(987.77, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch (e) {
    console.warn('[NotificationSound] Failed to play synthesized tone:', e);
  }
}

export async function playNotificationTone(tone?: NotificationTone): Promise<void> {
  const activeTone = tone ?? getSavedNotificationTone();
  if (activeTone === 'silent' || typeof window === 'undefined') return;

  stopActiveCustomAudio();

  if (activeTone === 'custom') {
    const stored = await loadStoredCustomTone();
    if (stored?.blob) {
      try {
        const url = URL.createObjectURL(stored.blob);
        const audio = new Audio(url);
        audio.volume = 0.85;
        activeAudioEl = audio;
        activeAudioUrl = url;
        audio.addEventListener('ended', stopActiveCustomAudio, { once: true });
        audio.addEventListener('error', stopActiveCustomAudio, { once: true });
        await audio.play();
        // Auto-stop after 5 seconds so long audio clips never ring endlessly
        activeStopTimer = window.setTimeout(stopActiveCustomAudio, 5000);
        return;
      } catch (e) {
        console.warn('[NotificationSound] Custom audio playback failed, falling back to chime:', e);
        stopActiveCustomAudio();
      }
    }
    playSynthesizedTone('chime');
    return;
  }

  playSynthesizedTone(activeTone);
}
