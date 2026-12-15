import React from 'react';
import { Bell, AlertTriangle, Sparkles, ExternalLink } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import type { RemoteNoticeInfo } from '../../types';
import { openExternalLink } from '../../utils/native';

interface NoticeModalProps {
  open: boolean;
  notice: RemoteNoticeInfo | null;
  onDismiss: (id: string) => void;
}

export const NoticeModal: React.FC<NoticeModalProps> = ({ open, notice, onDismiss }) => {
  if (!notice) return null;

  const kind = notice.type || 'info';
  const safeCtaUrl =
    typeof notice.ctaUrl === 'string' && /^https:\/\//i.test(notice.ctaUrl.trim())
      ? notice.ctaUrl.trim()
      : undefined;

  const badgeText = kind === 'warning' ? 'Important' : kind === 'update' ? 'Update' : 'Notice';
  const headerAccent =
    kind === 'warning'
      ? 'bg-mari-soft border-mari/40 text-mari-text'
      : 'bg-pine-soft border-pine/25 text-pine-text';

  const IconComp = kind === 'warning' ? AlertTriangle : kind === 'update' ? Sparkles : Bell;

  const handleClose = () => {
    onDismiss(notice.id);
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
          <ul className="space-y-2 rounded-2xl border border-line bg-card2 p-3.5 text-xs text-ink">
            {notice.bullets.map((line, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-relaxed">
                <span className="text-pine-text font-bold shrink-0">•</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="pt-2 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {safeCtaUrl ? (
            <Button
              type="button"
              variant="primary"
              size="touch"
              onClick={() => openExternalLink(safeCtaUrl)}
              className="gap-2 w-full sm:w-auto"
            >
              <span>{notice.ctaLabel || 'Learn More'}</span>
              <ExternalLink className="w-4 h-4" />
            </Button>
          ) : (
            <span />
          )}
          <Button
            type="button"
            variant={safeCtaUrl ? 'ghost' : 'primary'}
            size="touch"
            onClick={handleClose}
            className="w-full sm:w-auto"
          >
            Got it
          </Button>
        </div>
      </div>
    </Modal>
  );
};
