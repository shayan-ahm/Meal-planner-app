// "Plan my week": once a week (Sunday), new meals are picked for you and a reminder is sent.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppState } from './types';
import { t } from '../i18n';

/** Start of this week (Sunday, midnight, local time). */
export function weekStart(now = Date.now()): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d.getTime();
}

/** True when "Plan my week" is on and this week's meals haven't been picked yet. */
export const weekDue = (w: AppState['week'], now = Date.now()) => !!w?.on && weekStart(now) > (w.last || 0);

const REMINDER = 'weekly-plan';

/**
 * Turns the Sunday reminder on or off. Asks for permission the first time.
 * Returns false when reminders aren't allowed (the weekly plan still works).
 */
export async function setWeeklyReminder(on: boolean): Promise<boolean> {
  if (Platform.OS === 'web') return true;
  try {
    await Notifications.cancelScheduledNotificationAsync(REMINDER).catch(() => {});
    if (!on) return true;
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return false;
    await Notifications.scheduleNotificationAsync({
      identifier: REMINDER,
      content: { title: t('Your meals for this week') + ' 🍽️', body: t('New meals are ready. Open Mealset to see them and your grocery list.') },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 10, minute: 0 },
    });
    return true;
  } catch {
    return false;
  }
}
