/**
 * Universal Native Notification Service for GrowLedger
 * Supports:
 * - Desktop Electron native OS notifications via IPC
 * - Mobile/Web Notification API (PWA / Browser)
 * - Scheduled notifications via @capacitor/local-notifications (Android/iOS)
 * - Android Notification Channels with high importance and vibration
 * - Multi-offset bill reminders, custom recurring reminders, and master mute guard
 */

import { registerPlugin } from '@capacitor/core';
import { LocalNotifications, Weekday } from '@capacitor/local-notifications';
import { isNativeMobile } from './native';
import type { CustomReminder, PlannedExpense, SavingsGoal } from '../types';

interface NotificationOptions {
  title: string;
  body: string;
  icon?: string;
  tag?: string;
}

const PLAN_OFFSET_CANDIDATES = [0, 1, 2, 3, 5, 7, 14] as const;

/**
 * Checks whether global notifications are enabled in localStorage.
 * Migrates from legacy `khataghar_notifications_enabled` seamlessly.
 */
export function areNotificationsEnabled(): boolean {
  if (typeof localStorage === 'undefined') return true;
  const val =
    localStorage.getItem('growledger_notifications_enabled') ??
    localStorage.getItem('khataghar_notifications_enabled');
  return val !== 'false';
}

/**
 * Deterministically hash any string ID into a 32-bit positive integer for Capacitor local notifications.
 */
export function hashStringToInt(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 2147483647 || 1;
}

function parseReminderHourMinute(timeStr?: string, fallbackHour = 9, fallbackMinute = 0): { hour: number; minute: number } {
  if (!timeStr || !/^\d{1,2}:\d{2}$/.test(timeStr.trim())) {
    return { hour: fallbackHour, minute: fallbackMinute };
  }
  const [hStr, mStr] = timeStr.trim().split(':');
  const hour = Math.min(23, Math.max(0, Number(hStr)));
  const minute = Math.min(59, Math.max(0, Number(mStr)));
  return {
    hour: Number.isFinite(hour) ? hour : fallbackHour,
    minute: Number.isFinite(minute) ? minute : fallbackMinute,
  };
}

function formatNotifAmount(amount: number, currencySymbol: string): string {
  const sym = currencySymbol.endsWith(' ') ? currencySymbol : currencySymbol;
  return `${sym}${amount.toLocaleString('en-IN')}`;
}

let channelInitialized = false;

/**
 * Initialize high-importance Android notification channel for bill and goal reminders.
 */
export async function initNotificationChannels(): Promise<void> {
  if (!isNativeMobile || channelInitialized) return;
  try {
    await LocalNotifications.createChannel({
      id: 'reminders',
      name: 'Bill & Goal Reminders',
      description: 'Scheduled alerts for upcoming bills, commitments, and financial targets',
      importance: 4,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#12855a',
    });
    channelInitialized = true;
  } catch (err) {
    console.warn('[Notification] Failed to create notification channel:', err);
  }
}

interface GrowLedgerFilesChannelPlugin {
  openNotificationChannelSettings(options: { channelId: string }): Promise<void>;
}

const GrowLedgerFilesNative = registerPlugin<GrowLedgerFilesChannelPlugin>('GrowLedgerFiles');

export async function openAndroidNotificationSoundSettings(): Promise<boolean> {
  if (!isNativeMobile) return false;
  try {
    await initNotificationChannels();
    await GrowLedgerFilesNative.openNotificationChannelSettings({ channelId: 'reminders' });
    return true;
  } catch (err) {
    console.warn('[Notification] Failed to open Android channel sound settings:', err);
    return false;
  }
}

/**
 * Request notification permissions across Electron, Android native, or Web.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  // 1. Electron always has permission
  if ((window as any).electronAPI?.notification) {
    return true;
  }

  // 2. Android / iOS Native Capacitor
  if (isNativeMobile) {
    try {
      const status = await LocalNotifications.checkPermissions();
      if (status.display === 'granted') return true;
      const req = await LocalNotifications.requestPermissions();
      return req.display === 'granted';
    } catch {
      return false;
    }
  }

  // 3. Web / PWA Notification API
  if (!('Notification' in window)) {
    return false;
  }

  if (Notification.permission === 'granted') {
    return true;
  }

  if (Notification.permission !== 'denied') {
    try {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * Send an immediate native notification.
 */
export async function sendNativeNotification(options: NotificationOptions): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!areNotificationsEnabled()) return false;

  const { title, body, icon = '/favicon.svg', tag } = options;

  // 1. Electron Native OS Notification
  const electronAPI = (window as any).electronAPI;
  if (electronAPI?.notification?.show) {
    try {
      await electronAPI.notification.show({ title, body });
      return true;
    } catch (e) {
      console.warn('[Notification] Electron notification failed:', e);
    }
  }

  // 2. Mobile Native Local Notifications (Capacitor)
  if (isNativeMobile) {
    try {
      await initNotificationChannels();
      const hasPerm = await requestNotificationPermission();
      if (hasPerm) {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: Math.floor(Math.random() * 1000000) + 1,
              title,
              body,
              channelId: 'reminders',
              smallIcon: 'ic_stat_growledger',
              iconColor: '#0E4A2E',
              autoCancel: true,
              ongoing: false,
            },
          ],
        });
        return true;
      }
    } catch (e) {
      console.warn('[Notification] Capacitor notification failed:', e);
    }
  }

  // 3. Web / PWA / Browser Notification API
  if ('Notification' in window) {
    if (Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body,
          icon,
          tag,
          badge: icon,
        });
        return true;
      } catch (e) {
        console.warn('[Notification] Web notification failed:', e);
      }
    } else if (Notification.permission !== 'denied') {
      try {
        const perm = await Notification.requestPermission();
        if (perm === 'granted') {
          new Notification(title, { body, icon, tag });
          return true;
        }
      } catch {}
    }
  }

  return false;
}

/**
 * Schedule native OS notifications for a planned expense / bill across one or more day offsets.
 * Uses `plan.reminderTime` (default "09:00") and the vault's real currency symbol.
 */
export async function schedulePlanNotification(
  plan: PlannedExpense,
  offsetsOrLegacyDays: number | number[] = 0,
  currencySymbol: string = '₹'
): Promise<boolean> {
  if (!areNotificationsEnabled()) return false;
  if (!isNativeMobile) return false;

  try {
    await cancelPlanNotification(plan.id);

    const rawOffsets = Array.isArray(offsetsOrLegacyDays)
      ? offsetsOrLegacyDays
      : [offsetsOrLegacyDays];
    const offsets = Array.from(
      new Set(rawOffsets.filter((d) => Number.isFinite(d) && d >= 0).map((d) => Math.round(d)))
    ).sort((a, b) => b - a);

    if (offsets.length === 0) return false;

    await initNotificationChannels();
    const hasPerm = await requestNotificationPermission();
    if (!hasPerm) return false;

    const [y, m, d] = plan.dueDate.split('-').map(Number);
    if (!y || !m || !d) return false;

    const { hour, minute } = parseReminderHourMinute(plan.reminderTime, 9, 0);
    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const formattedAmt = formatNotifAmount(plan.amount, currencySymbol);

    const notifications = offsets.flatMap((offsetDays) => {
      const targetDate = new Date(y, m - 1, d, hour, minute, 0);
      if (offsetDays > 0) {
        targetDate.setDate(targetDate.getDate() - offsetDays);
      }

      if (targetDate.getTime() <= now.getTime()) {
        const targetDateStr = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(
          2,
          '0'
        )}-${String(targetDate.getDate()).padStart(2, '0')}`;
        if (targetDateStr === todayStr) {
          targetDate.setTime(now.getTime() + 5000);
        } else {
          return [];
        }
      }

      const notifId = hashStringToInt(`${plan.id}_d${offsetDays}`);
      const duePhrase =
        offsetDays === 0
          ? 'today'
          : offsetDays === 1
          ? 'in 1 day'
          : `in ${offsetDays} days`;

      return [
        {
          id: notifId,
          title: `Upcoming Payment: ${plan.name}`,
          body: `${formattedAmt} is due ${duePhrase} (${plan.dueDate})`,
          channelId: 'reminders',
          schedule: { at: targetDate, allowWhileIdle: true },
          smallIcon: 'ic_stat_growledger',
              iconColor: '#0E4A2E',
          extra: { planId: plan.id, offsetDays },
        },
      ];
    });

    if (notifications.length === 0) return false;

    await LocalNotifications.schedule({ notifications });
    return true;
  } catch (err) {
    console.warn('[Notification] Failed to schedule plan notification:', err);
    return false;
  }
}

/**
 * Cancel all scheduled notifications (legacy + multi-offset IDs) for a planned expense.
 */
export async function cancelPlanNotification(planId: string): Promise<void> {
  if (!isNativeMobile) return;
  try {
    const ids = [
      hashStringToInt(planId),
      ...PLAN_OFFSET_CANDIDATES.map((d) => hashStringToInt(`${planId}_d${d}`)),
    ];
    await LocalNotifications.cancel({
      notifications: Array.from(new Set(ids)).map((id) => ({ id })),
    });
  } catch {}
}

/**
 * Schedule a custom recurring reminder (daily / weekdays / weekends) on native mobile.
 */
export async function scheduleCustomReminder(
  vaultId: string,
  reminder: CustomReminder
): Promise<{ scheduled: boolean; permissionDenied: boolean }> {
  if (!areNotificationsEnabled() || !reminder.enabled) {
    await cancelCustomReminder(vaultId, reminder.id);
    return { scheduled: false, permissionDenied: false };
  }

  const hasPerm = await requestNotificationPermission();
  if (!hasPerm) {
    return { scheduled: false, permissionDenied: true };
  }
  if (!isNativeMobile) {
    return { scheduled: false, permissionDenied: false };
  }

  try {
    await cancelCustomReminder(vaultId, reminder.id);
    await initNotificationChannels();
    const { hour, minute } = parseReminderHourMinute(reminder.time, 9, 0);

    const notifications =
      reminder.days === 'daily'
        ? [
            {
              id: hashStringToInt(`custom_rem_${vaultId}_${reminder.id}`),
              title: reminder.title,
              body: 'GrowLedger scheduled reminder',
              channelId: 'reminders',
              schedule: { on: { hour, minute }, allowWhileIdle: true },
              smallIcon: 'ic_stat_growledger',
              iconColor: '#0E4A2E',
              extra: { type: 'custom_reminder', vaultId, reminderId: reminder.id },
            },
          ]
        : (reminder.days === 'weekdays'
            ? [
                Weekday.Monday,
                Weekday.Tuesday,
                Weekday.Wednesday,
                Weekday.Thursday,
                Weekday.Friday,
              ]
            : [Weekday.Sunday, Weekday.Saturday]
          ).map((weekday) => ({
            id: hashStringToInt(`custom_rem_${vaultId}_${reminder.id}_w${weekday}`),
            title: reminder.title,
            body: 'GrowLedger scheduled reminder',
            channelId: 'reminders',
            schedule: { on: { weekday, hour, minute }, allowWhileIdle: true },
            smallIcon: 'ic_stat_growledger',
              iconColor: '#0E4A2E',
            extra: { type: 'custom_reminder', vaultId, reminderId: reminder.id },
          }));

    await LocalNotifications.schedule({ notifications });
    return { scheduled: true, permissionDenied: false };
  } catch (err) {
    console.warn('[Notification] Failed to schedule custom reminder:', err);
    return { scheduled: false, permissionDenied: false };
  }
}

/**
 * Cancel all scheduled Capacitor IDs for a custom recurring reminder.
 */
export async function cancelCustomReminder(vaultId: string, reminderId: string): Promise<void> {
  if (!isNativeMobile) return;
  try {
    const ids = [
      hashStringToInt(`custom_rem_${vaultId}_${reminderId}`),
      ...[1, 2, 3, 4, 5, 6, 7].map((w) =>
        hashStringToInt(`custom_rem_${vaultId}_${reminderId}_w${w}`)
      ),
    ];
    await LocalNotifications.cancel({
      notifications: ids.map((id) => ({ id })),
    });
  } catch {}
}

/**
 * Schedule a daily repeating local reminder to count household cash ("Ghar ka Cash").
 */
export async function scheduleDailyHouseholdReminder(
  vaultId: string,
  hour: number,
  minute: number
): Promise<{ scheduled: boolean; permissionDenied: boolean }> {
  if (!areNotificationsEnabled()) {
    return { scheduled: false, permissionDenied: false };
  }
  const hasPerm = await requestNotificationPermission();
  if (!hasPerm) {
    return { scheduled: false, permissionDenied: true };
  }
  if (!isNativeMobile) {
    return { scheduled: false, permissionDenied: false };
  }
  try {
    await initNotificationChannels();
    const notifId = hashStringToInt(`household_reminder_${vaultId}`);
    await LocalNotifications.cancel({ notifications: [{ id: notifId }] }).catch(() => {});
    await LocalNotifications.schedule({
      notifications: [
        {
          id: notifId,
          title: 'Household Cash',
          body: "Did you log today's household expenses? Count your cash.",
          channelId: 'reminders',
          schedule: {
            on: { hour, minute },
            allowWhileIdle: true,
          },
          smallIcon: 'ic_stat_growledger',
              iconColor: '#0E4A2E',
          extra: { type: 'household_reminder', vaultId },
        },
      ],
    });
    return { scheduled: true, permissionDenied: false };
  } catch (err) {
    console.warn('[Notification] Failed to schedule household reminder:', err);
    return { scheduled: false, permissionDenied: false };
  }
}

/**
 * Cancel the daily repeating household cash reminder.
 */
export async function cancelDailyHouseholdReminder(vaultId: string): Promise<void> {
  if (!isNativeMobile) return;
  try {
    const notifId = hashStringToInt(`household_reminder_${vaultId}`);
    await LocalNotifications.cancel({ notifications: [{ id: notifId }] });
  } catch {}
}

/**
 * Check and notify user of upcoming reminders upon vault unlock / app boot.
 * Scans for pending bills due within 2 days and savings goals approaching target date.
 */
export async function checkAndNotifyUpcomingReminders(
  plannedExpenses: PlannedExpense[],
  goals: SavingsGoal[] = [],
  currencySymbol: string = '₹'
): Promise<void> {
  if (typeof window === 'undefined') return;
  if (!areNotificationsEnabled()) return;

  const todayStr = new Date().toISOString().split('T')[0];
  const sessionKey = `khataghar_reminders_checked_${todayStr}`;
  if (sessionStorage.getItem(sessionKey)) return;
  sessionStorage.setItem(sessionKey, 'true');

  const todayTime = new Date(todayStr + 'T00:00:00').getTime();

  // 1. Pending bills due today or within 2 days
  const duePlans = plannedExpenses.filter((p) => {
    if (p.status !== 'pending') return false;
    const pTime = new Date(p.dueDate + 'T00:00:00').getTime();
    const diffDays = Math.round((pTime - todayTime) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 2;
  });

  for (const plan of duePlans) {
    const pTime = new Date(plan.dueDate + 'T00:00:00').getTime();
    const diffDays = Math.round((pTime - todayTime) / (1000 * 60 * 60 * 24));
    const dueText = diffDays === 0 ? 'today' : diffDays === 1 ? 'tomorrow' : 'in 2 days';
    await sendNativeNotification({
      title: `Upcoming Payment Due (${dueText})`,
      body: `${plan.name} of ${formatNotifAmount(plan.amount, currencySymbol)} is due ${dueText}.`,
      tag: `bill-${plan.id}`,
    });
  }

  // 2. Savings goals approaching deadline within 7 days
  const approachingGoals = goals.filter((g) => {
    if (g.isCompleted || !g.targetDate) return false;
    const gTime = new Date(g.targetDate + 'T00:00:00').getTime();
    const diffDays = Math.round((gTime - todayTime) / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 7 && g.currentAmount < g.targetAmount;
  });

  for (const goal of approachingGoals) {
    await sendNativeNotification({
      title: `Savings Goal Target Approaching`,
      body: `${goal.name}: ${formatNotifAmount(goal.currentAmount, currencySymbol)} of ${formatNotifAmount(
        goal.targetAmount,
        currencySymbol
      )} accumulated. Target date: ${goal.targetDate}.`,
      tag: `goal-${goal.id}`,
    });
  }
}
