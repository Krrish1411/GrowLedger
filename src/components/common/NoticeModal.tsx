import React from 'react';
import { Bell, AlertTriangle, Sparkles, ExternalLink, Mail, MessageSquarePlus } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import type { RemoteNoticeInfo, RemoteNoticeLink } from '../../types';
import { openExternalLink } from '../../utils/native';
import { sanitizeExternalActionUrl } from '../../config/support';

interface NoticeModalProps {
  open: boolean;
  notice: RemoteNoticeInfo | null;
  onDismiss: (id: string) => void;
}

const InstagramGlyph: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

export const NoticeModal: React.FC<NoticeModalProps> = ({ open, notice, onDismiss }) => {
  if (!notice) return null;

  const kind = notice.type || 'info';

  const rawLinks: RemoteNoticeLink[] =
    Array.isArray(notice.links) && notice.links.length > 0
      ? notice.links
      : notice.ctaUrl
      ? [
          {
            label: notice.ctaLabel || 'Learn More',
            url: notice.ctaUrl,
            kind: 'web',
            variant: 'primary',
          },
        ]
      : [];

  const safeLinks = rawLinks
    .map((link) => {
      const safeUrl = sanitizeExternalActionUrl(link.url);
      if (!safeUrl || !link.label) return null;
      return { ...link, url: safeUrl };
    })
    .filter((x): x is RemoteNoticeLink => Boolean(x));

  const badgeText = kind === 'warning' ? 'Important' : kind === 'update' ? 'Update' : 'Notice';
  const headerAccent =
    kind === 'warning'
      ? 'bg-mari-soft border-mari/40 text-mari-text'
      : 'bg-pine-soft border-pine/25 text-pine-text';

  const IconComp = kind === 'warning' ? AlertTriangle : kind === 'update' ? Sparkles : Bell;

  const handleClose = () => {
    onDismiss(notice.id);
  };

  const renderLinkIcon = (linkKind?: RemoteNoticeLink['kind']) => {
    if (linkKind === 'email') return <Mail className="w-4 h-4 shrink-0" />;
    if (linkKind === 'instagram') return <InstagramGlyph className="w-4 h-4 shrink-0" />;
    if (linkKind === 'github') return <MessageSquarePlus className="w-4 h-4 shrink-0" />;
    return <ExternalLink className="w-4 h-4 shrink-0" />;
  };

  return (
    <Modal isOpen={open} onClose={handleClose} title={notice.title} maxWidth="md">
      <div className="space-y-4">
        <div className={`p-3.5 rounded-2xl border flex items-start gap-3 ${headerAccent}`}>
          <IconComp className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1 min-w-0">
            <span className="inline-block text-xs font-extrabold uppercase tracking-wider">
              {badgeText}
            </span>
            <p className="text-sm text-ink leading-relaxed font-medium">{notice.message}</p>
          </div>
        </div>

        {Array.isArray(notice.bullets) && notice.bullets.length > 0 && (
          <ul className="space-y-2.5 rounded-2xl border border-line bg-moss/80 dark:bg-card2 p-4 text-sm font-medium text-ink">
            {notice.bullets.map((line, idx) => (
              <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${
                    kind === 'warning' ? 'bg-mari' : 'bg-pine'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-ink/95">{line}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-2 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {safeLinks.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {safeLinks.map((link, idx) => {
                const isPrimary = link.variant ? link.variant === 'primary' : idx === 0;
                return (
                  <Button
                    key={link.id || `${link.url}-${idx}`}
                    type="button"
                    variant={isPrimary ? 'primary' : 'outline'}
                    size="touch"
                    onClick={() => openExternalLink(link.url)}
                    className="gap-2 w-full sm:w-auto"
                  >
                    {renderLinkIcon(link.kind)}
                    <span>{link.label}</span>
                  </Button>
                );
              })}
            </div>
          ) : (
            <span />
          )}
          <Button
            type="button"
            variant={safeLinks.length > 0 ? 'ghost' : 'primary'}
            size="touch"
            onClick={handleClose}
            className="w-full sm:w-auto shrink-0"
          >
            Got it
          </Button>
        </div>
      </div>
    </Modal>
  );
};
