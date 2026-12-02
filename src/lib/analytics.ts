// Anonymous usage stats, so we can see what people actually use before deciding on Premium.
//
// - Sends events to PostHog (free tier) with plain fetch: no extra native code, works in Expo Go.
// - Nothing is sent until a PostHog project key is put in app.json → expo.extra.analytics.posthogKey.
// - Each install gets a random id. No name, email, contacts, notes or location, and no ad tracking.
// - People can switch it off in Preferences (state.analytics === false).
// - Events are batched and sent every 30 seconds, after 20 events, or when the app goes to the background.
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { AppState, Platform } from 'react-native';

type Props = Record<string, string | number | boolean | null | undefined>;
type Event = { event: string; timestamp: string; properties: Props };

const cfg = (Constants.expoConfig?.extra?.analytics ?? {}) as { posthogKey?: string; posthogHost?: string };
const API_KEY = (cfg.posthogKey || '').trim();
const HOST = (cfg.posthogHost || 'https://us.i.posthog.com').replace(/\/$/, '');
const ID_KEY = 'mealset.anon-id.v1';
const MAX_QUEUE = 200;

let enabled = true;
let started = false;
let anonId: string | null = null;
let installedAt = 0;
let queue: Event[] = [];
let sending = false;
let timer: ReturnType<typeof setInterval> | null = null;
let backgroundAt = 0;

const randomId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

// Lets us leave out our own testing in Expo Go when reading the numbers.
const build = Constants.executionEnvironment === ExecutionEnvironment.StoreClient ? 'expo_go' : __DEV__ ? 'dev' : 'app';

/** Base properties on every event. */
function base(): Props {
  return {
    distinct_id: anonId,
    $process_person_profile: false, // anonymous events only, no person profiles
    $geoip_disable: true, // don't look up the city or country from the IP address
    $lib: 'mealset',
    app_version: Constants.expoConfig?.version ?? null,
    build,
    $os: Platform.OS === 'ios' ? 'iOS' : Platform.OS === 'android' ? 'Android' : Platform.OS,
    $os_version: String(Platform.Version ?? ''),
    days_since_install: installedAt ? Math.floor((Date.now() - installedAt) / 86400000) : 0,
  };
}

async function flush() {
  if (!enabled || !API_KEY || !anonId || sending || !queue.length) return;
  sending = true;
  const batch = queue.slice(0, 50);
  try {
    const res = await fetch(`${HOST}/batch/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: API_KEY, batch: batch.map((e) => ({ ...e, properties: { ...base(), ...e.properties } })) }),
    });
    // Drop the batch on success, and on a 4xx (bad data never gets better). Keep it for network/5xx errors.
    if (res.ok || (res.status >= 400 && res.status < 500)) queue = queue.slice(batch.length);
  } catch {
    // Offline: try again later.
  } finally {
    sending = false;
  }
  if (queue.length >= 50) flush();
}

/** Record something the person did. Safe to call any time; it never throws. */
export function track(event: string, properties: Props = {}) {
  if (!enabled) return;
  if (__DEV__) console.log('[analytics]', event, properties);
  queue.push({ event, timestamp: new Date().toISOString(), properties: { ...properties, $insert_id: randomId() } });
  if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
  if (queue.length >= 20) flush();
}

/** Turn sending on or off (the Preferences switch). Turning it off also drops anything not sent yet. */
export function setAnalyticsEnabled(on: boolean) {
  enabled = on;
  if (!on) queue = [];
}

/** Call once when the app has loaded its saved state. */
export async function startAnalytics(on: boolean, openProps: Props = {}) {
  enabled = on;
  if (started) return;
  started = true;
  let firstOpen = false;
  try {
    const saved = await AsyncStorage.getItem(ID_KEY);
    const parsed = saved ? (JSON.parse(saved) as { id: string; at: number }) : null;
    if (parsed?.id) {
      anonId = parsed.id;
      installedAt = parsed.at || Date.now();
    } else {
      anonId = randomId();
      installedAt = Date.now();
      firstOpen = true;
      await AsyncStorage.setItem(ID_KEY, JSON.stringify({ id: anonId, at: installedAt }));
    }
  } catch {
    anonId = anonId || randomId();
    installedAt = installedAt || Date.now();
  }
  if (firstOpen) track('first_open');
  track('app_opened', { ...openProps, cold_start: true });
  flush();

  timer = timer || setInterval(flush, 30000);
  AppState.addEventListener('change', (st) => {
    if (st === 'active') {
      // Coming back after 30+ minutes counts as a new visit (used for weekly retention).
      if (backgroundAt && Date.now() - backgroundAt > 30 * 60000) track('app_opened', { cold_start: false });
      backgroundAt = 0;
    } else if (st === 'background') {
      backgroundAt = Date.now();
      flush();
    }
  });
}

export const analyticsConfigured = !!API_KEY;
