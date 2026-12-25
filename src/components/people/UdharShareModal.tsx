import React, { useRef, useState } from 'react';
import { toBlob } from 'html-to-image';
import { Share2, Download, Copy, Check, MessageCircle, ShieldAlert } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { formatCurrency } from '../../utils/formatters';
import { useVault } from '../../context/VaultContext';
import { usePrivacy } from '../../context/PrivacyContext';

export interface UdharShareItem {
  date: string;
  note: string;
  amount: number;
}

export interface UdharShareTransfer {
  from: string;
  to: string;
  amount: number;
}

export interface UdharShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'contact' | 'group';
  title: string;
  currency?: string;
  netBalance?: number;
  direction?: 'receive' | 'pay' | 'settled';
  items?: UdharShareItem[];
  totalSpend?: number;
  transfers?: UdharShareTransfer[];
}

const GROWLEDGER_URL = 'https://krrish1411.github.io/GrowLedger';

export const UdharShareModal: React.FC<UdharShareModalProps> = ({
  isOpen,
  onClose,
  mode,
  title,
  currency = 'INR',
  netBalance = 0,
  direction = 'receive',
  items = [],
  totalSpend = 0,
  transfers = [],
}) => {
  const { vaultPrefs, updateVaultPrefs } = useVault();
  const { isPrivacyMode } = usePrivacy();
  const cardRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<'card' | 'text'>('card');
  const [tone, setTone] = useState<'en' | 'hinglish'>('en');
  const [upiId, setUpiId] = useState(vaultPrefs?.upiId || '');
  const [saveUpi, setSaveUpi] = useState(false);
  const [showBranding, setShowBranding] = useState(vaultPrefs?.showShareBranding ?? true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const absBalance = Math.abs(netBalance);
  const formattedBalance = formatCurrency(absBalance, currency, 'indian');
  const trimmedUpi = upiId.trim();

  const buildMessage = () => {
    const upiLineEn = trimmedUpi ? `\nYou can pay anytime via UPI: ${trimmedUpi}` : '';
    const upiLineHi = trimmedUpi ? `\nJab convenient ho UPI kar dena: ${trimmedUpi}` : '';
    const footer = showBranding ? `\n\nTracked with GrowLedger (Free & Offline): ${GROWLEDGER_URL}` : '';

    if (mode === 'group') {
      const lines = transfers.map(
        (t) => `- ${t.from} pays ${t.to}: ${formatCurrency(t.amount, currency, 'indian')}`
      );
      if (tone === 'hinglish') {
        return `Hi team, "${title}" ka settlement summary (Total: ${formatCurrency(totalSpend, currency, 'indian')}):\n${lines.join('\n')}${upiLineHi}\nThank you!${footer}`;
      }
      return `Hi everyone, here is the settlement summary for "${title}" (Total: ${formatCurrency(totalSpend, currency, 'indian')}):\n${lines.join('\n')}${upiLineEn}\nThanks!${footer}`;
    }

    if (tone === 'hinglish') {
      const dirText = direction === 'pay' ? 'dena hai' : direction === 'receive' ? 'lene hai' : 'settled hai';
      return `Hi ${title}, humara pending settlement ${formattedBalance} ${dirText} — ek friendly reminder hai.${direction === 'receive' ? upiLineHi : ''}\nThank you!${footer}`;
    }

    const dirText = direction === 'pay' ? 'to pay' : direction === 'receive' ? 'to receive' : 'settled';
    return `Hi ${title}, quick friendly reminder for our pending settlement of ${formattedBalance} (${dirText}).${direction === 'receive' ? upiLineEn : ''}\nThanks!${footer}`;
  };

  const [messageText, setMessageText] = useState(() => buildMessage());

  const refreshMessage = (nextTone?: 'en' | 'hinglish', nextUpi?: string, nextBranding?: boolean) => {
    const t = nextTone ?? tone;
    const u = (nextUpi ?? upiId).trim();
    const b = nextBranding ?? showBranding;
    const upiLineEn = u ? `\nYou can pay anytime via UPI: ${u}` : '';
    const upiLineHi = u ? `\nJab convenient ho UPI kar dena: ${u}` : '';
    const footer = b ? `\n\nTracked with GrowLedger (Free & Offline): ${GROWLEDGER_URL}` : '';
    if (mode === 'group') {
      const lines = transfers.map(
        (tr) => `- ${tr.from} pays ${tr.to}: ${formatCurrency(tr.amount, currency, 'indian')}`
      );
      setMessageText(
        t === 'hinglish'
          ? `Hi team, "${title}" ka settlement summary (Total: ${formatCurrency(totalSpend, currency, 'indian')}):\n${lines.join('\n')}${upiLineHi}\nThank you!${footer}`
          : `Hi everyone, here is the settlement summary for "${title}" (Total: ${formatCurrency(totalSpend, currency, 'indian')}):\n${lines.join('\n')}${upiLineEn}\nThanks!${footer}`
      );
      return;
    }
    const dirEn = direction === 'pay' ? 'to pay' : direction === 'receive' ? 'to receive' : 'settled';
    const dirHi = direction === 'pay' ? 'dena hai' : direction === 'receive' ? 'lene hai' : 'settled hai';
    setMessageText(
      t === 'hinglish'
        ? `Hi ${title}, humara pending settlement ${formattedBalance} ${dirHi} — ek friendly reminder hai.${direction === 'receive' ? upiLineHi : ''}\nThank you!${footer}`
        : `Hi ${title}, quick friendly reminder for our pending settlement of ${formattedBalance} (${dirEn}).${direction === 'receive' ? upiLineEn : ''}\nThanks!${footer}`
    );
  };

  const maybePersistUpi = async () => {
    if (saveUpi && trimmedUpi && /^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(trimmedUpi)) {
      await updateVaultPrefs({ upiId: trimmedUpi, showShareBranding: showBranding });
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  const handleExportImage = async (share: boolean) => {
    if (!cardRef.current) return;
    setIsExporting(true);
    try {
      await maybePersistUpi();
      const blob = await toBlob(cardRef.current, { pixelRatio: 3, backgroundColor: '#FFFFFF' });
      if (!blob) return;
      const filename = `growledger-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-summary.png`;
      const file = new File([blob], filename, { type: 'image/png' });
      if (share && typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${title} Settlement Summary` });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenWhatsApp = async () => {
    await maybePersistUpi();
    window.open(`https://wa.me/?text=${encodeURIComponent(messageText)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={mode === 'group' ? 'Share Trip Split Card' : 'Share / Remind Settlement'}
      maxWidth="lg"
    >
      <div className="space-y-4 overflow-y-auto pr-0.5">
        {isPrivacyMode && (
          <div className="flex items-start gap-2 rounded-xl border border-mari/30 bg-mari-soft/40 p-2.5 text-xs text-mari-text">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Amounts are unmasked inside this share preview so your contact can read them.</span>
          </div>
        )}

        {/* Mode Tabs */}
        <div className="flex gap-1 rounded-xl bg-moss p-1 border border-line">
          <button
            type="button"
            onClick={() => setActiveTab('card')}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'card' ? 'bg-pine text-on-accent' : 'text-muted hover:text-ink'
            }`}
          >
            Share Card (3x PNG)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('text')}
            className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === 'text' ? 'bg-pine text-on-accent' : 'text-muted hover:text-ink'
            }`}
          >
            WhatsApp Text
          </button>
        </div>

        {/* Optional UPI ID & Branding Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-line bg-card2 p-3">
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-muted block">
              Optional UPI ID (text only)
            </label>
            <input
              type="text"
              placeholder="yourname@okaxis"
              value={upiId}
              onChange={(e) => {
                setUpiId(e.target.value);
                refreshMessage(undefined, e.target.value, undefined);
              }}
              className="w-full rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs text-ink focus:border-pine focus:outline-none"
            />
          </div>
          <div className="flex flex-col justify-end gap-1.5">
            <label className="flex items-center gap-2 text-xs text-ink cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showBranding}
                onChange={(e) => {
                  setShowBranding(e.target.checked);
                  refreshMessage(undefined, undefined, e.target.checked);
                }}
                className="rounded border-line text-pine"
              />
              <span>Show GrowLedger footer</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={saveUpi}
                onChange={(e) => setSaveUpi(e.target.checked)}
                className="rounded border-line text-pine"
              />
              <span>Save UPI ID to vault</span>
            </label>
          </div>
        </div>

        {activeTab === 'card' ? (
          <div className="space-y-3">
            {/* Crisp Receipt Paper Card */}
            <div
              ref={cardRef}
              className="rounded-2xl overflow-hidden border border-[#E4E0D0] bg-white text-[#17251D] shadow-sm"
            >
              <div className="bg-[#12855A] px-4 py-3 text-white flex items-center justify-between">
                <div>
                  <div className="text-[11px] uppercase tracking-wider font-semibold opacity-90">
                    {mode === 'group' ? 'Trip Split Summary' : 'Settlement Summary'}
                  </div>
                  <div className="text-base font-extrabold">{title}</div>
                </div>
                <div className="text-right text-[11px] opacity-90">
                  {new Date().toLocaleDateString('en-IN')}
                </div>
              </div>

              <div className="p-4 space-y-3">
                {mode === 'contact' ? (
                  <div className="rounded-xl bg-[#F4F1E8] p-3 text-center">
                    <div className="text-xs font-semibold text-[#26382E] uppercase tracking-wider">
                      {direction === 'receive'
                        ? 'Pending to receive'
                        : direction === 'pay'
                        ? 'Pending to pay'
                        : 'All Settled'}
                    </div>
                    <div className="text-2xl font-extrabold font-mono tabular-nums text-[#0E5138] mt-0.5">
                      {formattedBalance}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[#26382E]">
                      Total Spend: <span className="font-mono font-bold">{formatCurrency(totalSpend, currency, 'indian')}</span>
                    </div>
                    {transfers.map((tr, i) => (
                      <div key={i} className="flex items-center justify-between rounded-lg bg-[#F4F1E8] px-3 py-1.5 text-xs">
                        <span><strong>{tr.from}</strong> pays <strong>{tr.to}</strong></span>
                        <span className="font-mono font-bold text-[#0E5138]">{formatCurrency(tr.amount, currency, 'indian')}</span>
                      </div>
                    ))}
                  </div>
                )}

                {items.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-[#E4E0D0]">
                    {items.slice(0, 5).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between text-xs text-[#26382E]">
                        <span className="truncate pr-2">{item.date} · {item.note || 'Entry'}</span>
                        <span className="font-mono font-semibold tabular-nums shrink-0">
                          {formatCurrency(item.amount, currency, 'indian')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {trimmedUpi && (
                  <div className="flex items-center justify-between rounded-xl bg-[#E3EFE6] border border-[#12855A]/25 px-3 py-2 text-xs text-[#0E5138]">
                    <span className="font-semibold">Pay via UPI: <span className="font-mono">{trimmedUpi}</span></span>
                    <button
                      type="button"
                      data-pdf-hide="true"
                      onClick={() => handleCopy(trimmedUpi, 'upi')}
                      className="p-1 rounded hover:bg-black/5 cursor-pointer"
                      aria-label="Copy UPI ID"
                    >
                      {copiedKey === 'upi' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                )}

                {showBranding && (
                  <div className="pt-2 border-t border-[#E4E0D0] text-center text-[10px] text-[#26382E]/80">
                    <div>Tracked with GrowLedger · 100% Free, Offline &amp; Private</div>
                    <div className="font-mono text-[#12855A]">{GROWLEDGER_URL}</div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className="flex-1 gap-1.5"
                disabled={isExporting}
                onClick={() => handleExportImage(true)}
              >
                <Share2 className="w-4 h-4" />
                <span>Share Image (WhatsApp / Apps)</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-1.5"
                disabled={isExporting}
                onClick={() => handleExportImage(false)}
              >
                <Download className="w-4 h-4" />
                <span>Save PNG</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setTone('en');
                  refreshMessage('en');
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                  tone === 'en' ? 'bg-pine text-on-accent border-pine' : 'border-line text-muted hover:text-ink'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => {
                  setTone('hinglish');
                  refreshMessage('hinglish');
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                  tone === 'hinglish' ? 'bg-pine text-on-accent border-pine' : 'border-line text-muted hover:text-ink'
                }`}
              >
                Hinglish
              </button>
            </div>

            <textarea
              rows={6}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full rounded-xl border border-line bg-card2 p-3 text-xs text-ink focus:border-pine focus:outline-none"
            />

            <div className="flex flex-wrap gap-2">
              <Button type="button" className="flex-1 gap-1.5" onClick={handleOpenWhatsApp}>
                <MessageCircle className="w-4 h-4" />
                <span>Open in WhatsApp</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-1.5"
                onClick={() => handleCopy(messageText, 'msg')}
              >
                {copiedKey === 'msg' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey === 'msg' ? 'Copied' : 'Copy Text'}</span>
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
