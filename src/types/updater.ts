export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '2.5.0-beta.2';
export const APP_CHANNEL = 'Official Release';

export type AppDistribution =
  | 'windows-setup'
  | 'windows-portable'
  | 'linux-appimage'
  | 'linux-deb'
  | 'linux-tar'
  | 'mac'
  | 'android'
  | 'web';

export interface AppVersionInfo {
  version: string;
  tagName: string;
  releaseDate: string;
  isPrerelease: boolean;
  requiresReinstall?: boolean;
  htmlUrl: string;
  changelog: string[];
  downloads: {
    windows?: string;
    windowsPortable?: string;
    linux?: string;
    linuxDeb?: string;
    linuxTar?: string;
    mac?: string;
    macZip?: string;
    android?: string;
    webZip?: string;
  };
}

export interface RemoteNoticeLink {
  id?: string;
  label: string;
  url: string;
  kind?: 'github' | 'email' | 'instagram' | 'web';
  variant?: 'primary' | 'outline';
}

export interface RemoteNoticeInfo {
  id: string;
  enabled: boolean;
  type?: 'info' | 'warning' | 'update';
  platforms?: Array<'all' | AppDistribution | 'windows' | 'linux' | 'mac' | 'android' | 'web'>;
  minVersion?: string;
  maxVersion?: string;
  title: string;
  message: string;
  bullets?: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  links?: RemoteNoticeLink[];
}
