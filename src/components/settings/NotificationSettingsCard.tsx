import React, { useState, useEffect, useCallback } from 'react';
import {
  Bell,
  Volume2,
  CheckCircle2,
  Play,
  Shield,
  Plus,
  Clock,
  Trash2,
  Edit2,
  Check,
  X,
  Upload,
  Music,
  SlidersHorizontal,
} from 'lucide-react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Button } from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import { isNativeMobile } from '../../utils/native';
import { markFilePickerOpened, markFilePickerClosed } from '../../utils/filePickerGuard';
import type { CustomReminder } from '../../types';
import {
  areNotificationsEnabled,
  cancelCustomReminder,
  openAndroidNotificationSoundSettings,
  requestNotificationPermission,
  scheduleCustomReminder,
  sendNativeNotification,
} from '../../utils/nativeNotification';
import {
  type NotificationTone,
  type CustomToneMeta,
  getSavedNotificationTone,
  setSavedNotificationTone,
  getCustomNotificationToneMeta,
  saveCustomNotificationTone,
  clearCustomNotificationTone,
  playNotificationTone,
  playSynthesizedTone,
  stopActiveCustomAudio,
} from '../../services/notificationTone';

export type { NotificationTone };
export { playSynthesizedTone };

const NOTIF_ENABLED_KEY = 'growledger_notifications_enabled';
const LEGACY_NOTIF_ENABLED_KEY = 'khataghar_notifications_enabled';

function getCustomRemindersStorageKey(vaultId: string): string {
  return `growledger_custom_reminders_${vaultId || 'default'}`;
}

function getDefaultSuggestions(): CustomReminder[] {
  return [
    {
      id: 'preset-morning-bill-check',
      title: 'Morning Bill Check',
      time: '09:00',
      days: 'daily',
      enabled: false,
    },
    {
      id: 'preset-weekend-budget-review',
      title: 'Weekend Budget Review',
      time: '10:30',
      days: 'weekends',
      enabled: false,
    },
  ];
}

function loadCustomReminders(vaultId: string): CustomReminder[] {
  if (typeof localStorage === 'undefined') return getDefaultSuggestions();
  try {
    const raw = localStorage.getItem(getCustomRemindersStorageKey(vaultId));
    if (!raw) return getDefaultSuggestions();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return getDefaultSuggestions();
    return parsed.filter(
      (item): item is CustomReminder =>
        Boolean(item && typeof item.id === 'string' && typeof item.title === 'string')
    );
  } catch {
    return getDefaultSuggestions();
  }
}

export const NotificationSettingsCard: React.FC = () => {
  const { activeVault } = useAuth();
  const vaultId = activeVault?.id || 'default';

  const [permissionStatus, setPermissionStatus] = useState<'granted' | 'denied' | 'default'>('default');
  const [isEnabled, setIsEnabled] = useState<boolean>(() => areNotificationsEnabled());

  const [selectedTone, setSelectedTone] = useState<NotificationTone>(() => getSavedNotificationTone());
  const [customToneMeta, setCustomToneMeta] = useState<CustomToneMeta | null>(null);
  const [toneError, setToneError] = useState<string | null>(null);
  const audioInputRef = React.useRef<HTMLInputElement>(null);

  const [testSent, setTestSent] = useState(false);

  useEffect(() => {
    let active = true;
    void getCustomNotificationToneMeta().then((meta) => {
      if (active) setCustomToneMeta(meta);
    });
    return () => {
      active = false;
      stopActiveCustomAudio();
    };
  }, []);

  // Custom Recurring Reminders (Feature 1B)
  const [customReminders, setCustomReminders] = useState<CustomReminder[]>(() =>
    loadCustomReminders(vaultId)
  );
  const [isAddingReminder, setIsAddingReminder] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('20:30');
  const [newDays, setNewDays] = useState<'daily' | 'weekdays' | 'weekends'>('daily');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editTime, setEditTime] = useState('09:00');
  const [editDays, setEditDays] = useState<'daily' | 'weekdays' | 'weekends'>('daily');

  const loadedVaultIdRef = React.useRef(vaultId);
  useEffect(() => {
    if (loadedVaultIdRef.current === vaultId) return;
    loadedVaultIdRef.current = vaultId;
    setCustomReminders(loadCustomReminders(vaultId));
    setIsAddingReminder(false);
    setEditingId(null);
  }, [vaultId]);

  const persistReminders = useCallback(
    (next: CustomReminder[]) => {
      setCustomReminders(next);
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(getCustomRemindersStorageKey(vaultId), JSON.stringify(next));
        } catch {}
      }
    },
    [vaultId]
  );

  // Fix N-1: Check Capacitor LocalNotifications permission after initial paint so navigation stays instant
  useEffect(() => {
    let active = true;
    const syncPermission = async () => {
      if (isNativeMobile) {
        try {
          const status = await LocalNotifications.checkPermissions();
          if (!active) return;
          if (status.display === 'granted') setPermissionStatus('granted');
          else if (status.display === 'denied') setPermissionStatus('denied');
          else setPermissionStatus('default');
        } catch {
          if (active) setPermissionStatus('default');
        }
        return;
      }

      if (typeof window !== 'undefined' && (window as any).electronAPI?.notification) {
        if (active) setPermissionStatus('granted');
        return;
      }

      if (typeof window !== 'undefined' && 'Notification' in window) {
        if (active) {
          setPermissionStatus(Notification.permission as 'granted' | 'denied' | 'default');
        }
      }
    };
    const rafId = window.requestAnimationFrame(() => {
      void syncPermission();
    });
    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleToggleEnable = async () => {
    const next = !isEnabled;
    setIsEnabled(next);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(NOTIF_ENABLED_KEY, String(next));
      localStorage.setItem(LEGACY_NOTIF_ENABLED_KEY, String(next));
    }

    if (next && permissionStatus !== 'granted') {
      const granted = await requestNotificationPermission();
      setPermissionStatus(granted ? 'granted' : 'denied');
    }

    if (isNativeMobile) {
      for (const rem of customReminders) {
        if (next && rem.enabled) {
          await scheduleCustomReminder(vaultId, rem);
        } else {
          await cancelCustomReminder(vaultId, rem.id);
        }
      }
    }
  };

  const handleToneChange = (tone: NotificationTone) => {
    setSelectedTone(tone);
    setSavedNotificationTone(tone);
    setToneError(null);
    void playNotificationTone(tone);
  };

  const handleCustomAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    markFilePickerClosed();
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setToneError(null);
    try {
      const meta = await saveCustomNotificationTone(file);
      setCustomToneMeta(meta);
      setSelectedTone('custom');
      setSavedNotificationTone('custom');
      void playNotificationTone('custom');
    } catch (err) {
      setToneError(
        err instanceof Error ? err.message : 'Could not load that audio file.'
      );
    }
  };

  const handleRemoveCustomTone = async () => {
    await clearCustomNotificationTone();
    setCustomToneMeta(null);
    setToneError(null);
    if (selectedTone === 'custom') {
      setSelectedTone('chime');
      setSavedNotificationTone('chime');
    }
  };

  const handleSendTest = async () => {
    if (permissionStatus !== 'granted') {
      const granted = await requestNotificationPermission();
      setPermissionStatus(granted ? 'granted' : 'denied');
      if (!granted) return;
    }

    await playNotificationTone(selectedTone);
    await sendNativeNotification({
      title: 'GrowLedger · Alert Verification',
      body: 'Your notifications and sound tones are working seamlessly on this device!',
    });

    setTestSent(true);
    setTimeout(() => setTestSent(false), 2500);
  };

  const handleToggleCustomReminder = async (id: string) => {
    const target = customReminders.find((r) => r.id === id);
    if (!target) return;

    const updatedItem: CustomReminder = { ...target, enabled: !target.enabled };
    if (updatedItem.enabled && permissionStatus !== 'granted') {
      const granted = await requestNotificationPermission();
      setPermissionStatus(granted ? 'granted' : 'denied');
      if (!granted) return;
    }

    const next = customReminders.map((r) => (r.id === id ? updatedItem : r));
    persistReminders(next);

    if (isNativeMobile) {
      if (updatedItem.enabled && isEnabled) {
        await scheduleCustomReminder(vaultId, updatedItem);
      } else {
        await cancelCustomReminder(vaultId, updatedItem.id);
      }
    }
  };

  const handleAddCustomReminder = async () => {
    const title = newTitle.trim();
    if (!title) return;

    const created: CustomReminder = {
      id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      time: newTime || '09:00',
      days: newDays,
      enabled: true,
    };

    const next = [...customReminders, created];
    persistReminders(next);
    setNewTitle('');
    setNewTime('20:30');
    setNewDays('daily');
    setIsAddingReminder(false);

    if (isNativeMobile && isEnabled) {
      const res = await scheduleCustomReminder(vaultId, created);
      if (res.permissionDenied) {
        setPermissionStatus('denied');
      } else if (res.scheduled) {
        setPermissionStatus('granted');
      }
    }
  };

  const handleStartEditReminder = (rem: CustomReminder) => {
    setEditingId(rem.id);
    setEditTitle(rem.title);
    setEditTime(rem.time);
    setEditDays(rem.days);
  };

  const handleSaveEditReminder = async (id: string) => {
    const title = editTitle.trim();
    if (!title) return;
    let updatedItem: CustomReminder | null = null;
    const next = customReminders.map((r) => {
      if (r.id !== id) return r;
      updatedItem = {
        ...r,
        title,
        time: editTime || '09:00',
        days: editDays,
      };
      return updatedItem;
    });
    persistReminders(next);
    setEditingId(null);

    if (isNativeMobile && updatedItem) {
      if ((updatedItem as CustomReminder).enabled && isEnabled) {
        await scheduleCustomReminder(vaultId, updatedItem);
      } else {
        await cancelCustomReminder(vaultId, id);
      }
    }
  };

  const handleDeleteCustomReminder = async (id: string) => {
    const next = customReminders.filter((r) => r.id !== id);
    persistReminders(next);
    if (editingId === id) setEditingId(null);
    if (isNativeMobile) {
      await cancelCustomReminder(vaultId, id);
    }
  };

  const daysBadgeLabel = (days: CustomReminder['days']) => {
    if (days === 'weekdays') return 'Weekdays';
    if (days === 'weekends') return 'Weekends';
    return 'Daily';
  };

  return (
    <div className="rounded-2xl border border-line bg-card p-4 sm:p-5 space-y-4 shadow-sm lift">
      {/* Header with Enable Switch */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-2.5 rounded-xl bg-pine-50 dark:bg-pine-950/50 text-pine-600 border border-pine-200/60 dark:border-pine-800/40 shadow-2xs shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-ink">Notifications &amp; Alerts</h3>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                  permissionStatus === 'granted'
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : permissionStatus === 'denied'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {permissionStatus === 'granted'
                  ? 'Allowed'
                  : permissionStatus === 'denied'
                  ? 'Blocked'
                  : 'Prompt Required'}
              </span>
            </div>
            <p className="text-sm text-muted mt-0.5">
              Receive timely native reminders for upcoming bills, commitments, and custom routines
            </p>
          </div>
        </div>

        {/* Master Toggle Switch */}
        <label className="relative inline-flex items-center cursor-pointer shrink-0 mt-1">
          <input
            type="checkbox"
            checked={isEnabled}
            onChange={handleToggleEnable}
            aria-label="Enable notifications"
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-moss peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-line after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pine border border-line"></div>
        </label>
      </div>

      {/* Tone Selector, Test Action, & Custom Recurring Reminders */}
      {isEnabled && (
        <div className="space-y-4 pt-3 border-t border-line/60">
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-ink flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-pine-600" />
              <span>In-App Notification Tone</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {[
                { id: 'chime', label: 'Default Chime' },
                { id: 'bell', label: 'Soft Bell' },
                { id: 'ping', label: 'Ascending Ping' },
                { id: 'custom', label: 'Custom Audio' },
                { id: 'silent', label: 'Silent / Mute' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleToneChange(t.id as NotificationTone)}
                  className={`p-2 rounded-xl border text-xs font-semibold flex items-center justify-between gap-1.5 min-w-0 text-left transition-all cursor-pointer ${
                    selectedTone === t.id
                      ? 'border-pine-500 bg-pine-50/80 dark:bg-pine-950/60 text-pine-700 dark:text-pine-300 font-bold ring-2 ring-pine-500 ring-offset-1 ring-offset-card shadow-xs'
                      : 'border-line bg-moss/40 hover:bg-moss text-muted hover:text-ink'
                  }`}
                >
                  <span className="truncate">{t.label}</span>
                  {t.id !== 'silent' && (
                    <Play className="w-3 h-3 opacity-60 hover:opacity-100 shrink-0" />
                  )}
                </button>
              ))}
            </div>

            {(selectedTone === 'custom' || customToneMeta !== null) && (
              <div className="rounded-xl border border-line bg-card2/60 p-3 space-y-2">
                <input
                  ref={audioInputRef}
                  type="file"
                  accept={isNativeMobile ? 'audio/*' : 'audio/*,.mp3,.wav,.ogg,.m4a,.aac'}
                  className="hidden"
                  onChange={handleCustomAudioUpload}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <Music className="w-4 h-4 text-pine-600 shrink-0" />
                    <div className="min-w-0">
                      {customToneMeta ? (
                        <>
                          <div className="text-xs font-bold text-ink truncate">
                            {customToneMeta.name}
                          </div>
                          <div className="text-[11px] text-muted">
                            {Math.max(1, Math.round(customToneMeta.size / 1024))} KB · Stored locally offline
                          </div>
                        </>
                      ) : (
                        <div className="text-xs text-muted">
                          Upload your own .mp3, .wav, .ogg, .m4a, or .aac chime (under 1.5 MB)
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {customToneMeta && (
                      <>
                        <button
                          type="button"
                          onClick={() => void playNotificationTone('custom')}
                          className="px-2.5 py-1.5 rounded-lg border border-line bg-card hover:bg-moss text-xs font-semibold text-ink flex items-center gap-1 cursor-pointer"
                          title="Preview custom tone"
                        >
                          <Play className="w-3 h-3" />
                          <span>Play</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRemoveCustomTone()}
                          className="p-1.5 rounded-lg border border-line bg-card hover:bg-moss text-muted hover:text-flare-600 cursor-pointer"
                          aria-label="Remove custom tone"
                          title="Remove custom tone"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        markFilePickerOpened();
                        audioInputRef.current?.click();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-pine hover:bg-pine-strong text-on-accent text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{customToneMeta ? 'Replace' : 'Choose Audio'}</span>
                    </button>
                  </div>
                </div>
                {toneError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                    {toneError}
                  </p>
                )}
              </div>
            )}

            {isNativeMobile && (
              <div className="rounded-xl border border-line bg-moss/30 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-ink">
                    Android System / Background Ringtone
                  </div>
                  <p className="text-[11px] text-muted mt-0.5">
                    Pick any phone ringtone or MP3 for background scheduled reminders.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void openAndroidNotificationSoundSettings()}
                  className="px-2.5 py-1.5 rounded-lg border border-line bg-card hover:bg-moss text-xs font-bold text-ink flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-pine-600" />
                  <span>Open Sound Settings</span>
                </button>
              </div>
            )}
          </div>

          {/* Custom Recurring Reminders */}
          <div className="pt-3 border-t border-line/60 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-ink flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-pine-600" />
                  <span>Custom Recurring Reminders</span>
                </h4>
                <p className="text-xs text-muted mt-0.5">
                  Daily, weekday, or weekend nudges scheduled natively on your device
                </p>
              </div>
              {!isAddingReminder && (
                <button
                  type="button"
                  onClick={() => setIsAddingReminder(true)}
                  className="px-2.5 py-1.5 rounded-xl border border-line bg-card2 hover:border-pine/50 text-xs font-bold text-pine-text flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Reminder</span>
                </button>
              )}
            </div>

            {isAddingReminder && (
              <div className="p-3 rounded-xl border border-pine/30 bg-pine-soft/30 space-y-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Evening Cash Count, SIP Review…"
                    aria-label="Reminder title"
                    className="sm:col-span-6 rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-pine-500"
                    autoFocus
                  />
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    aria-label="Reminder time"
                    className="sm:col-span-3 rounded-lg border border-line bg-card px-2 py-1.5 text-xs font-mono font-bold text-ink outline-none focus:border-pine-500"
                  />
                  <select
                    value={newDays}
                    onChange={(e) =>
                      setNewDays(e.target.value as 'daily' | 'weekdays' | 'weekends')
                    }
                    aria-label="Reminder schedule frequency"
                    className="sm:col-span-3 rounded-lg border border-line bg-card px-2 py-1.5 text-xs font-semibold text-ink outline-none focus:border-pine-500 cursor-pointer"
                  >
                    <option value="daily">Daily</option>
                    <option value="weekdays">Weekdays</option>
                    <option value="weekends">Weekends</option>
                  </select>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddingReminder(false);
                      setNewTitle('');
                    }}
                    className="px-2.5 py-1 rounded-lg border border-line bg-card text-xs font-semibold text-muted hover:text-ink cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!newTitle.trim()}
                    onClick={() => void handleAddCustomReminder()}
                    className="px-3 py-1 rounded-lg bg-pine text-on-accent text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Reminder</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              {customReminders.map((rem) => {
                const isEditing = editingId === rem.id;
                return (
                  <div
                    key={rem.id}
                    className="rounded-xl border border-line bg-card2/50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    {isEditing ? (
                      <div className="w-full space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="sm:col-span-6 rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs font-semibold text-ink outline-none focus:border-pine-500"
                          />
                          <input
                            type="time"
                            value={editTime}
                            onChange={(e) => setEditTime(e.target.value)}
                            className="sm:col-span-3 rounded-lg border border-line bg-card px-2 py-1.5 text-xs font-mono font-bold text-ink outline-none focus:border-pine-500"
                          />
                          <select
                            value={editDays}
                            onChange={(e) =>
                              setEditDays(e.target.value as 'daily' | 'weekdays' | 'weekends')
                            }
                            className="sm:col-span-3 rounded-lg border border-line bg-card px-2 py-1.5 text-xs font-semibold text-ink outline-none focus:border-pine-500 cursor-pointer"
                          >
                            <option value="daily">Daily</option>
                            <option value="weekdays">Weekdays</option>
                            <option value="weekends">Weekends</option>
                          </select>
                        </div>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg border border-line bg-card text-muted hover:text-ink cursor-pointer"
                            aria-label="Cancel edit"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSaveEditReminder(rem.id)}
                            className="p-1.5 rounded-lg bg-pine text-on-accent cursor-pointer"
                            aria-label="Save reminder edit"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-ink truncate">{rem.title}</div>
                          <div className="flex items-center gap-2 text-xs text-muted mt-0.5">
                            <span className="font-mono font-semibold">{rem.time}</span>
                            <span>·</span>
                            <span>{daysBadgeLabel(rem.days)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEditReminder(rem)}
                            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-moss transition-colors cursor-pointer"
                            aria-label={`Edit ${rem.title}`}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCustomReminder(rem.id)}
                            className="p-1.5 rounded-lg text-muted hover:text-flare-600 hover:bg-moss transition-colors cursor-pointer"
                            aria-label={`Delete ${rem.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={rem.enabled}
                              onChange={() => void handleToggleCustomReminder(rem.id)}
                              aria-label={`Toggle ${rem.title}`}
                              className="sr-only peer"
                            />
                            <div className="w-9 h-5 bg-moss peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-line after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-pine border border-line"></div>
                          </label>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Test Notification Action */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-line/60">
            <span className="text-sm text-muted flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-pine-600" />
              <span>Zero external trackers or analytics</span>
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleSendTest}
              className="cursor-pointer"
            >
              {testSent ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mr-1.5" />
                  <span>Notification Sent!</span>
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5 mr-1.5 text-pine-600" />
                  <span>Send Test Notification</span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
