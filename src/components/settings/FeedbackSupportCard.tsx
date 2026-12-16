import React, { useState } from 'react';
import {
  MessageSquarePlus,
  Bug,
  Lightbulb,
  Mail,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  Megaphone,
} from 'lucide-react';
import { APP_VERSION, type RemoteNoticeInfo } from '../../types';
import { getSupportContactChannels } from '../../config/support';
import { fetchAllActiveRemoteNotices } from '../../services/updater';
import { openExternalLink } from '../../utils/native';
import { Button } from '../common/Button';
import { NoticeModal } from '../common/NoticeModal';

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

export const FeedbackSupportCard: React.FC = () => {
  const channels = getSupportContactChannels(APP_VERSION);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [loadingNotices, setLoadingNotices] = useState(false);
  const [noticesQueue, setNoticesQueue] = useState<RemoteNoticeInfo[]>([]);
  const [noticeStatusMsg, setNoticeStatusMsg] = useState('');

  const handleOpenDeveloperNotice = async () => {
    setLoadingNotices(true);
    setNoticeStatusMsg('');
    try {
      const notices = await fetchAllActiveRemoteNotices(APP_VERSION);
      if (notices.length > 0) {
        setNoticesQueue(notices);
      } else {
        setNoticeStatusMsg('No active developer notices right now (or offline).');
      }
    } catch {
      setNoticeStatusMsg('Could not fetch developer notices while offline.');
    } finally {
      setLoadingNotices(false);
    }
  };

  const handleCopyEmail = async () => {
    if (!channels.email) return;
    try {
      await navigator.clipboard.writeText(channels.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      // Clipboard might be unavailable in restricted contexts; mailto button still works
    }
  };

  return (
    <div className="rounded-2xl border border-line bg-card p-5 sm:p-6 space-y-4 shadow-sm lift">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-line">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-pine-soft border border-pine/25 grid place-items-center text-pine-text shadow-sm shrink-0">
            <MessageSquarePlus className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-bold text-sm sm:text-base text-ink">
                Feedback, Bug Reports &amp; Contact
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-moss border border-line text-xs font-mono font-bold text-muted">
                v{APP_VERSION}
              </span>
            </div>
            <p className="text-sm text-muted mt-0.5">
              Spotted an issue or want a new feature? Any bug report or suggestion is always welcome.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3.5 rounded-xl bg-moss/50 border border-line space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-ink text-xs">
            <Bug className="w-3.5 h-3.5 text-pine-text" />
            <span>Report Any Issue</span>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            Share device type, what happened, or backup/export questions so bugs can be fixed quickly.
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-moss/50 border border-line space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-ink text-xs">
            <Lightbulb className="w-3.5 h-3.5 text-pine-text" />
            <span>Request New Features</span>
          </div>
          <p className="text-xs text-muted leading-relaxed">
            Suggest improvements for daily expense tracking, family ledgers, reports, or mobile usability.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={() => openExternalLink(channels.githubIssuesUrl)}
          className="gap-2 w-full sm:w-auto"
        >
          <MessageSquarePlus className="w-4 h-4 shrink-0" />
          <span>Report Bug / Feature Request (GitHub)</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
        </Button>

        {channels.mailtoUrl && channels.email && (
          <div className="flex items-center gap-1.5 max-w-full min-w-0 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => openExternalLink(channels.mailtoUrl!)}
              className="gap-2 flex-1 sm:flex-initial min-w-0"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span className="truncate">Email: {channels.email}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopyEmail}
              title="Copy email address"
              className="gap-1.5 px-2.5 shrink-0"
            >
              {copiedEmail ? (
                <>
                  <Check className="w-3.5 h-3.5 text-pine-text" />
                  <span className="text-xs text-pine-text font-semibold">Copied</span>
                </>
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </Button>
          </div>
        )}

        {channels.instagramUrl && channels.instagramHandle && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openExternalLink(channels.instagramUrl!)}
            className="gap-2 w-full sm:w-auto"
          >
            <InstagramGlyph className="w-4 h-4 shrink-0" />
            <span className="truncate">Instagram (@{channels.instagramHandle})</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-70 shrink-0" />
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleOpenDeveloperNotice}
          isLoading={loadingNotices}
          className="gap-2 w-full sm:w-auto"
        >
          <Megaphone className="w-4 h-4 shrink-0 text-pine-text" />
          <span>Developer Notice</span>
        </Button>
      </div>

      {noticeStatusMsg && (
        <p className="text-xs font-medium text-muted bg-moss/60 border border-line rounded-xl px-3 py-2">
          {noticeStatusMsg}
        </p>
      )}

      <NoticeModal
        open={noticesQueue.length > 0}
        notice={noticesQueue[0] || null}
        onDismiss={(id) => {
          setNoticesQueue((prev) => prev.filter((n) => n.id !== id));
        }}
      />

      <p className="text-xs text-muted flex items-center gap-1.5 pt-1">
        <ShieldCheck className="w-3.5 h-3.5 text-pine-text shrink-0" />
        <span>
          Zero background tracking: GrowLedger never sends telemetry or logs. Feedback is shared only when you contact us.
        </span>
      </p>
    </div>
  );
};
