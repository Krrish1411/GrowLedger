import React, { useEffect, useState } from 'react';
import { Sparkles, Download, RefreshCw, ExternalLink, CheckCircle2, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { AppVersionInfo, AppDistribution, APP_VERSION } from '../../types';
import { detectDistribution, isNewerVersion } from '../../services/updater';
import { openExternalLink } from '../../utils/native';

interface UpdateModalProps {
  open: boolean;
  onClose: () => void;
  data: AppVersionInfo | null;
}

function renderChangelogBullet(raw: string): React.ReactNode {
  const cleaned = raw.replace(/`/g, '').trim();
  const boldMatch = cleaned.match(/^\*\*(.+?)\*\*\s*(.*)$/);
  if (boldMatch) {
    const title = boldMatch[1].replace(/[:—–-]\s*$/, '').trim();
    const description = boldMatch[2].replace(/^[:—–-]\s*/, '').trim();
    return (
      <div className="leading-relaxed">
        <span className="font-bold text-ink">{title}</span>
        {description && <span className="text-muted"> — {description}</span>}
      </div>
    );
  }
  const colonMatch = cleaned.match(/^([^:]{3,65}):\s+(.+)$/);
  if (colonMatch) {
    const title = colonMatch[1].trim();
    const description = colonMatch[2].trim();
    return (
      <div className="leading-relaxed">
        <span className="font-bold text-ink">{title}</span>
        <span className="text-muted"> — {description}</span>
      </div>
    );
  }
  return <div className="leading-relaxed text-ink/85">{cleaned.replace(/\*\*/g, '')}</div>;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({ open, onClose, data }) => {
  const [dist, setDist] = useState<AppDistribution>('web');

  useEffect(() => {
    if (open) {
      detectDistribution().then(setDist);
    }
  }, [open]);

  if (!data) return null;

  const githubReleaseUrl = data.htmlUrl || `https://github.com/Krrish1411/GrowLedger/releases/tag/${data.tagName}`;

  let platformLabel = 'Your Platform';
  let targetDownloadUrl: string | undefined = undefined;
  let targetFilename = 'GrowLedger Update Package';
  let helperNote = 'Download the latest verified release package.';

  switch (dist) {
    case 'windows-portable':
      platformLabel = 'Windows (Portable)';
      targetDownloadUrl = data.downloads.windowsPortable || data.downloads.windows || githubReleaseUrl;
      targetFilename = 'GrowLedger-Windows-Portable.exe';
      helperNote = 'Zero installation needed. Simply download and replace your existing executable.';
      break;
    case 'windows-setup':
      platformLabel = 'Windows (Setup Installer)';
      targetDownloadUrl = data.downloads.windows || githubReleaseUrl;
      targetFilename = 'GrowLedger-Windows-Setup.exe';
      helperNote = 'Standard 64-bit installer with automatic desktop shortcut and start menu integration.';
      break;
    case 'linux-appimage':
      platformLabel = 'Linux (.AppImage)';
      targetDownloadUrl = data.downloads.linux || githubReleaseUrl;
      targetFilename = 'GrowLedger-Linux-x86_64.AppImage';
      helperNote = 'Universal Linux binary. Run chmod +x and launch on Ubuntu, Debian, Fedora, or Arch.';
      break;
    case 'linux-deb':
      platformLabel = 'Linux (Debian / Ubuntu .deb)';
      targetDownloadUrl = data.downloads.linuxDeb || data.downloads.linux || githubReleaseUrl;
      targetFilename = 'GrowLedger-Linux-amd64.deb';
      helperNote = 'Native package for Debian, Ubuntu, Linux Mint, and derivatives.';
      break;
    case 'linux-tar':
      platformLabel = 'Linux (Tarball Archive)';
      targetDownloadUrl = data.downloads.linuxTar || data.downloads.linux || githubReleaseUrl;
      targetFilename = 'GrowLedger-Linux-x64.tar.gz';
      helperNote = 'Portable compressed tarball. Extract anywhere and execute binary directly.';
      break;
    case 'mac':
      platformLabel = 'macOS (Apple Silicon & Intel)';
      targetDownloadUrl = data.downloads.mac || githubReleaseUrl;
      targetFilename = 'GrowLedger-macOS.dmg';
      helperNote = 'Open the DMG image and drag GrowLedger to your Applications folder.';
      break;
    case 'android':
      platformLabel = 'Android (Direct APK)';
      targetDownloadUrl = data.downloads.android || githubReleaseUrl;
      targetFilename = 'GrowLedger-Android.apk';
      helperNote = 'Direct APK installation. Your offline encrypted database and settings are 100% preserved.';
      break;
    case 'web':
    default:
      platformLabel = 'Web PWA';
      targetDownloadUrl = undefined;
      targetFilename = 'Instant Service Worker Sync';
      helperNote = 'Web client updates seamlessly in the background via Service Worker cache.';
      break;
  }

  const handleReloadApp = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const reg of registrations) {
          await reg.unregister();
        }
      }
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        for (const name of cacheNames) {
          await caches.delete(name);
        }
      }
    } catch (e) {
      console.warn('[UpdateModal] Error clearing caches:', e);
    } finally {
      window.location.reload();
    }
  };

  const linuxFormatLinks = [
    {
      label: '.AppImage (Universal)',
      url: data.downloads.linux || githubReleaseUrl,
      primary: dist === 'linux-appimage',
    },
    {
      label: '.deb (Ubuntu / Debian)',
      url: data.downloads.linuxDeb || data.downloads.linux || githubReleaseUrl,
      primary: dist === 'linux-deb',
    },
    {
      label: '.tar.gz (Arch / CachyOS / Portable)',
      url: data.downloads.linuxTar || data.downloads.linux || githubReleaseUrl,
      primary: dist === 'linux-tar',
    },
  ];

  const isLinuxDist = dist.startsWith('linux');

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title="GrowLedger Update Available"
      maxWidth="lg"
    >
      <div className="space-y-4">
        {/* Header Ribbon */}
        <div className="p-4 rounded-2xl bg-pine-soft/70 border border-pine/25 flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-pine text-on-accent grid place-items-center shrink-0 shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-display font-extrabold text-base text-ink">
                GrowLedger {data.tagName}
              </span>
              <span className="text-[11px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-pine-soft text-pine-text border border-pine/30">
                {data.isPrerelease ? 'Beta Preview' : 'New Release'}
              </span>
            </div>
            <p className="text-xs text-muted mt-1">
              Released {data.releaseDate} • Upgrading <span className="font-mono text-ink font-semibold">v{APP_VERSION}</span> → <span className="font-mono text-pine-text font-bold">{data.tagName}</span>
            </p>
          </div>
        </div>

        {/* Optional One-Time Reinstall Warning Banner (Only for pre-v2.1.0 Android keys) */}
        {data.requiresReinstall && dist === 'android' && isNewerVersion('2.1.0', APP_VERSION) && (
          <div className="p-4 rounded-2xl bg-mari-soft border border-mari/45 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-mari-text shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs text-ink">
              <div className="font-bold">Reinstall Required For Older Android Keys</div>
              <p className="leading-relaxed text-ink/90">
                Upgrading from Android v2.0.0 or earlier? First export a <b>.growledger</b> backup in Settings, uninstall the older APK, install the new APK, and restore your backup. Users already on v2.1.0+ can install over the existing app.
              </p>
            </div>
          </div>
        )}

        {/* Changelog Card */}
        <div className="p-4 rounded-2xl bg-card2/70 border border-line space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-pine-text">
            <CheckCircle2 className="w-4 h-4 text-pine-text shrink-0" />
            <span>What's New in {data.tagName}</span>
          </div>
          <ul className="space-y-2 text-xs pl-0.5">
            {data.changelog.map((bullet, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-pine mt-1.5 shrink-0" aria-hidden="true" />
                {renderChangelogBullet(bullet)}
              </li>
            ))}
          </ul>
        </div>

        {/* Targeted Platform Action Card */}
        <div className="p-4 rounded-2xl bg-card border border-line space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted">
              Targeted Binary For
            </span>
            <span className="text-xs font-bold text-ink px-2.5 py-0.5 rounded-full bg-moss border border-line">
              {platformLabel}
            </span>
          </div>

          {dist === 'web' ? (
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-moss/60 border border-line">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-ink">{targetFilename}</div>
                  <div className="text-xs text-muted">{helperNote}</div>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleReloadApp}
                  className="gap-1.5 font-bold shrink-0 w-full sm:w-auto justify-center"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reload App</span>
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {data.downloads.android && (
                  <button
                    type="button"
                    onClick={() => openExternalLink(data.downloads.android!)}
                    className="px-2.5 py-1 rounded-lg border border-line bg-card2 text-xs font-semibold text-ink hover:border-pine cursor-pointer"
                  >
                    Android .apk
                  </button>
                )}
                {data.downloads.windows && (
                  <button
                    type="button"
                    onClick={() => openExternalLink(data.downloads.windows!)}
                    className="px-2.5 py-1 rounded-lg border border-line bg-card2 text-xs font-semibold text-ink hover:border-pine cursor-pointer"
                  >
                    Windows .exe
                  </button>
                )}
                {linuxFormatLinks.map((fmt) => (
                  <button
                    key={fmt.label}
                    type="button"
                    onClick={() => openExternalLink(fmt.url)}
                    className="px-2.5 py-1 rounded-lg border border-line bg-card2 text-xs font-semibold text-ink hover:border-pine cursor-pointer"
                  >
                    Linux {fmt.label.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          ) : isLinuxDist ? (
            <div className="space-y-2.5">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-ink">{targetFilename}</div>
                <div className="text-xs text-muted">
                  Choose the Linux package for your distro (Ubuntu/Debian .deb, Universal .AppImage, or Arch/CachyOS .tar.gz).
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {linuxFormatLinks.map((fmt) => (
                  <a
                    key={fmt.label}
                    href={fmt.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      openExternalLink(fmt.url);
                    }}
                    className={`py-2 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      fmt.primary
                        ? 'bg-pine-600 hover:bg-pine-700 text-on-accent shadow-sm'
                        : 'border border-line bg-card2 hover:border-pine text-ink'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{fmt.label}</span>
                  </a>
                ))}
              </div>
            </div>
          ) : targetDownloadUrl ? (
            <div className="space-y-2.5">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-ink">{targetFilename}</div>
                <div className="text-xs text-muted">{helperNote}</div>
              </div>
              <a
                href={targetDownloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  e.preventDefault();
                  if (targetDownloadUrl) openExternalLink(targetDownloadUrl);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-pine-600 hover:bg-pine-700 text-on-accent font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99] cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Update ({platformLabel})</span>
              </a>
            </div>
          ) : (
            <div className="text-xs text-muted">
              Download package directly from GitHub Releases below.
            </div>
          )}
        </div>

        {/* Security / Privacy Seal */}
        <div className="flex items-center gap-2 text-xs text-muted px-1">
          <ShieldCheck className="w-3.5 h-3.5 text-pine-600 shrink-0" />
          <span>Zero telemetry, zero remote tracking. Binaries are signed and compiled via open CI.</span>
        </div>

        {/* Footer actions */}
        <div className="pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <a
            href={githubReleaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.preventDefault();
              openExternalLink(githubReleaseUrl);
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-pine-600 hover:underline cursor-pointer"
          >
            <span>Browse All Platforms & Checksums on GitHub</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <Button variant="ghost" size="sm" onClick={onClose} className="font-semibold text-xs self-end sm:self-auto">
            Dismiss
          </Button>
        </div>
      </div>
    </Modal>
  );
};
