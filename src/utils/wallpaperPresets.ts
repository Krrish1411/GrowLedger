export type WallpaperPresetId =
  | 'solid'
  | 'aurora-pine'
  | 'midnight-mesh'
  | 'warm-linen'
  | 'golden-horizon'
  | 'ocean-glass'
  | 'custom';

export type WallpaperIntensity = 'subtle' | 'balanced' | 'rich';

export interface WallpaperConfig {
  preset: WallpaperPresetId;
  intensity: WallpaperIntensity;
  grain: boolean;
  customDataUrl?: string;
}

export const WALLPAPER_STORAGE_KEY = 'growledger_wallpaper_config';

export const DEFAULT_WALLPAPER_CONFIG: WallpaperConfig = {
  preset: 'aurora-pine',
  intensity: 'balanced',
  grain: true,
};

export interface WallpaperPresetMeta {
  id: Exclude<WallpaperPresetId, 'custom'>;
  label: string;
  description: string;
  lightPreviewCss: string;
  darkPreviewCss: string;
  lightBgCss: string;
  darkBgCss: string;
}

export const WALLPAPER_PRESETS: WallpaperPresetMeta[] = [
  {
    id: 'solid',
    label: 'Calm Solid',
    description: 'Flat distraction-free canvas (default)',
    lightPreviewCss: '#F4F1E8',
    darkPreviewCss: '#0D1511',
    lightBgCss: 'none',
    darkBgCss: 'none',
  },
  {
    id: 'aurora-pine',
    label: 'Aurora Pine',
    description: 'Soft emerald & sage radial mesh',
    lightPreviewCss:
      'radial-gradient(circle at 18% 20%, rgba(18,133,90,0.28), transparent 55%), radial-gradient(circle at 82% 78%, rgba(79,168,129,0.24), transparent 52%), #F4F1E8',
    darkPreviewCss:
      'radial-gradient(circle at 18% 20%, rgba(18,133,90,0.34), transparent 55%), radial-gradient(circle at 82% 78%, rgba(16,95,70,0.30), transparent 52%), #0B1410',
    lightBgCss:
      'radial-gradient(60% 50% at 15% 12%, rgba(18,133,90,0.16), transparent 70%), radial-gradient(50% 45% at 88% 82%, rgba(79,168,129,0.14), transparent 70%), radial-gradient(40% 40% at 55% 45%, rgba(217,238,226,0.32), transparent 72%)',
    darkBgCss:
      'radial-gradient(60% 50% at 15% 12%, rgba(18,133,90,0.22), transparent 70%), radial-gradient(50% 45% at 88% 82%, rgba(16,185,129,0.12), transparent 70%), radial-gradient(40% 40% at 55% 45%, rgba(8,45,34,0.35), transparent 72%)',
  },
  {
    id: 'midnight-mesh',
    label: 'Midnight Mesh',
    description: 'Deep indigo, slate & pine atmosphere',
    lightPreviewCss:
      'radial-gradient(circle at 20% 25%, rgba(67,56,202,0.22), transparent 55%), radial-gradient(circle at 80% 75%, rgba(15,118,110,0.22), transparent 55%), #EEF2F6',
    darkPreviewCss:
      'radial-gradient(circle at 20% 25%, rgba(79,70,229,0.30), transparent 55%), radial-gradient(circle at 80% 75%, rgba(15,118,110,0.28), transparent 55%), #090E17',
    lightBgCss:
      'radial-gradient(55% 50% at 18% 15%, rgba(67,56,202,0.12), transparent 70%), radial-gradient(50% 48% at 85% 80%, rgba(15,118,110,0.12), transparent 70%), radial-gradient(42% 42% at 62% 28%, rgba(148,163,184,0.16), transparent 72%)',
    darkBgCss:
      'radial-gradient(55% 50% at 18% 15%, rgba(79,70,229,0.18), transparent 70%), radial-gradient(50% 48% at 85% 80%, rgba(15,118,110,0.18), transparent 70%), radial-gradient(42% 42% at 62% 28%, rgba(30,41,59,0.40), transparent 72%)',
  },
  {
    id: 'warm-linen',
    label: 'Warm Linen',
    description: 'Soft parchment & sand warmth',
    lightPreviewCss:
      'radial-gradient(circle at 22% 18%, rgba(217,119,6,0.20), transparent 55%), radial-gradient(circle at 78% 82%, rgba(180,83,9,0.15), transparent 55%), #F7F1E3',
    darkPreviewCss:
      'radial-gradient(circle at 22% 18%, rgba(217,119,6,0.22), transparent 55%), radial-gradient(circle at 78% 82%, rgba(120,53,15,0.26), transparent 55%), #14110C',
    lightBgCss:
      'radial-gradient(55% 50% at 20% 14%, rgba(217,119,6,0.10), transparent 70%), radial-gradient(52% 46% at 82% 84%, rgba(180,83,9,0.08), transparent 70%)',
    darkBgCss:
      'radial-gradient(55% 50% at 20% 14%, rgba(217,119,6,0.12), transparent 70%), radial-gradient(52% 46% at 82% 84%, rgba(120,53,15,0.16), transparent 70%)',
  },
  {
    id: 'golden-horizon',
    label: 'Golden Horizon',
    description: 'Subtle amber & rose-gold mist',
    lightPreviewCss:
      'radial-gradient(circle at 18% 82%, rgba(245,158,11,0.26), transparent 55%), radial-gradient(circle at 82% 18%, rgba(225,29,72,0.16), transparent 55%), #FAF4EC',
    darkPreviewCss:
      'radial-gradient(circle at 18% 82%, rgba(245,158,11,0.22), transparent 55%), radial-gradient(circle at 82% 18%, rgba(190,18,60,0.22), transparent 55%), #140F0E',
    lightBgCss:
      'radial-gradient(58% 48% at 15% 85%, rgba(245,158,11,0.12), transparent 70%), radial-gradient(50% 45% at 85% 15%, rgba(225,29,72,0.08), transparent 70%)',
    darkBgCss:
      'radial-gradient(58% 48% at 15% 85%, rgba(245,158,11,0.12), transparent 70%), radial-gradient(50% 45% at 85% 15%, rgba(190,18,60,0.13), transparent 70%)',
  },
  {
    id: 'ocean-glass',
    label: 'Ocean Mist',
    description: 'Calm teal & sky layered wash',
    lightPreviewCss:
      'radial-gradient(circle at 20% 20%, rgba(14,165,233,0.22), transparent 55%), radial-gradient(circle at 80% 80%, rgba(20,184,166,0.22), transparent 55%), #EFF6F8',
    darkPreviewCss:
      'radial-gradient(circle at 20% 20%, rgba(14,165,233,0.24), transparent 55%), radial-gradient(circle at 80% 80%, rgba(20,184,166,0.22), transparent 55%), #091318',
    lightBgCss:
      'radial-gradient(55% 50% at 18% 15%, rgba(14,165,233,0.11), transparent 70%), radial-gradient(52% 48% at 84% 82%, rgba(20,184,166,0.12), transparent 70%)',
    darkBgCss:
      'radial-gradient(55% 50% at 18% 15%, rgba(14,165,233,0.15), transparent 70%), radial-gradient(52% 48% at 84% 82%, rgba(20,184,166,0.14), transparent 70%)',
  },
];

export function getWallpaperIntensityOpacity(intensity: WallpaperIntensity): number {
  switch (intensity) {
    case 'rich':
      return 1;
    case 'balanced':
      return 0.72;
    case 'subtle':
    default:
      return 0.48;
  }
}

export async function compressWallpaperImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image.'));
    el.src = dataUrl;
  });

  const maxWidth = 1280;
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas is unavailable in this browser.');
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let out = canvas.toDataURL('image/webp', 0.78);
  if (!out.startsWith('data:image/webp')) {
    out = canvas.toDataURL('image/jpeg', 0.78);
  }

  const approxBytes = Math.ceil((out.length * 3) / 4);
  if (approxBytes > 300 * 1024) {
    throw new Error('Image is still larger than 300 KB after compression. Please pick a simpler image.');
  }

  return out;
}
