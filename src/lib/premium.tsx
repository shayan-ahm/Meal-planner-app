// Mealset Pro: the paid plan.
//
// Everything here sits behind ONE switch, app.json → expo.extra.premium.live.
//   live = false (today): nothing is locked, no prices are shown, the app is fully free.
//   live = true: the free plan has the limits below and Pro unlocks them.
// The switch travels with an EAS update, so Pro can be turned on (or off again) without a new
// App Store build, as long as the build already contains react-native-purchases (it does now).
//
// Purchases go through RevenueCat (react-native-purchases). It checks receipts with Apple,
// remembers who paid, handles restore and the free trial, and shows revenue in its dashboard.
// In Expo Go it runs in "preview mode": the paywall shows, but nothing can really be bought.
// Setup steps for the App Store and RevenueCat: docs/pro.md.
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { track } from './analytics';
import type { AppState } from './types';

type ProConfig = { live?: boolean; iosKey?: string; entitlement?: string; demo?: boolean };
const cfg: ProConfig = (Constants.expoConfig?.extra?.premium as ProConfig) || {};

/** The RevenueCat entitlement that means "this person has Pro". */
const ENTITLEMENT = cfg.entitlement || 'pro';

/**
 * Demo: a look at Pro in Expo Go before the App Store side exists. Sample prices, nothing is charged,
 * and "buying" only lasts until the app is closed. Turned on only for preview updates (PREMIUM_DEMO=1).
 */
const DEMO = !!cfg.demo;

/** True only when Pro is really for sale on this phone (or in the demo). */
export const PREMIUM_LIVE = DEMO || (!!cfg.live && Platform.OS === 'ios' && !!cfg.iosKey);

/* ---------- What the free plan includes ---------- */

/** Meals in My meals at once on the free plan. */
export const FREE_MEALS = 3;
/** Past sets of meals shown on the free plan. */
export const FREE_PAST = 2;

/** Why the paywall was opened. Each one leads the paywall with the matching benefit. */
export type ProReason = 'meals' | 'week' | 'nutrition' | 'have' | 'past' | 'settings' | 'advanced';

export const PRO_BENEFITS: { key: ProReason; icon: 'restaurant-outline' | 'calendar-outline' | 'nutrition-outline' | 'basket-outline' | 'time-outline' | 'locate-outline'; title: string; text: string }[] = [
  { key: 'meals', icon: 'restaurant-outline', title: 'Plan as many meals as you like', text: 'Free plan: 3 at a time.' },
  { key: 'advanced', icon: 'locate-outline', title: 'Daily targets and variety', text: 'Hit your calories and protein, no repeats too soon, portions sized for you.' },
  { key: 'week', icon: 'calendar-outline', title: 'Plan my week, automatically', text: 'New meals every Sunday and a reminder to shop.' },
  { key: 'nutrition', icon: 'nutrition-outline', title: 'Nutrition targets', text: 'Calories, protein, carbs, fat, fiber and sugar per serving.' },
  { key: 'have', icon: 'basket-outline', title: 'Use what I have', text: 'Meals that use up what’s already in your kitchen.' },
  { key: 'past', icon: 'time-outline', title: 'All your past meals', text: 'Cook old favourites again any time.' },
];

/** How many more meals fit in My meals. */
export const mealRoom = (s: AppState, pro: boolean) => (pro ? Infinity : Math.max(0, FREE_MEALS - s.plan.length));

/* ---------- "Help shape Mealset" question (before Pro is live) ---------- */

/** The extras we asked about. Keys are what analytics records. */
export const PREMIUM_IDEAS = [
  { key: 'share_family', label: 'Share my plan and list with family' },
  { key: 'more_recipes', label: 'New recipes every week' },
  { key: 'own_recipes', label: 'Add my own recipes' },
  { key: 'nutrition', label: 'Track my nutrition' },
] as const;

export type PremiumIdea = (typeof PREMIUM_IDEAS)[number]['key'];

/** Cooked meals needed before we ask. People who've cooked twice know whether the app is useful. */
const ASK_AFTER_COOKS = 2;

export const shouldAskPremium = (s: AppState) => !PREMIUM_LIVE && !s.premiumAsk && (s.cooks || 0) >= ASK_AFTER_COOKS;

/* ---------- Pro status, purchases and restore ---------- */

const CACHE = 'mealset.pro.v1'; // last known answer, so Pro works offline and at launch

type ProCtx = {
  /** Pro is for sale (the switch is on). */
  live: boolean;
  /** This person can use everything: Pro, or Pro isn't live yet. */
  pro: boolean;
  /** This person pays for Pro (or is in the free trial). */
  subscribed: boolean;
  /** When the subscription renews or ends, if known. */
  until: string | null;
  willRenew: boolean;
  /** Opens the paywall when Pro is needed. Returns true when the person can go ahead. */
  need: (why: ProReason) => boolean;
  packages: () => Promise<PurchasesPackage[]>;
  buy: (p: PurchasesPackage) => Promise<'done' | 'cancelled'>;
  restore: () => Promise<boolean>;
};

const Ctx = createContext<ProCtx | null>(null);

const hasPro = (c: CustomerInfo) => !!c.entitlements.active[ENTITLEMENT];

export function ProProvider({ children }: { children: ReactNode }) {
  const [info, setInfo] = useState<{ on: boolean; until: string | null; willRenew: boolean }>({ on: false, until: null, willRenew: false });

  useEffect(() => {
    if (!PREMIUM_LIVE || DEMO) return;
    AsyncStorage.getItem(CACHE).then((t) => { if (t) setInfo((i) => (i.on ? i : JSON.parse(t))); }).catch(() => {});
    const apply = (c: CustomerInfo) => {
      const e = c.entitlements.active[ENTITLEMENT];
      const next = { on: hasPro(c), until: e?.expirationDate || null, willRenew: !!e?.willRenew };
      setInfo(next);
      AsyncStorage.setItem(CACHE, JSON.stringify(next)).catch(() => {});
    };
    try {
      Purchases.configure({ apiKey: cfg.iosKey! });
      Purchases.addCustomerInfoUpdateListener(apply);
      Purchases.getCustomerInfo().then(apply).catch(() => {});
    } catch {
      // Store not reachable (or Expo Go without preview support): keep the cached answer.
    }
    return () => { try { Purchases.removeCustomerInfoUpdateListener(apply); } catch { /* ignore */ } };
  }, []);

  const pro = !PREMIUM_LIVE || info.on;

  const need = useCallback((why: ProReason) => {
    if (pro) return true;
    track('paywall_shown', { why });
    router.push(`/pro?why=${why}`);
    return false;
  }, [pro]);

  const packages = useCallback(async () => {
    if (DEMO) return demoPackages();
    const o = await Purchases.getOfferings();
    const list = o.current?.availablePackages || [];
    // Yearly first: it's the better deal and the one with the free trial.
    const rank = (p: PurchasesPackage) => (p.packageType === 'ANNUAL' ? 0 : p.packageType === 'MONTHLY' ? 1 : 2);
    return [...list].sort((a, b) => rank(a) - rank(b));
  }, []);

  const buy = useCallback(async (p: PurchasesPackage) => {
    if (DEMO) { setInfo({ on: true, until: null, willRenew: true }); return 'done' as const; }
    try {
      const r = await Purchases.purchasePackage(p);
      track('pro_bought', { product: p.product.identifier, active: hasPro(r.customerInfo) });
      return 'done' as const;
    } catch (e) {
      if ((e as { userCancelled?: boolean })?.userCancelled) return 'cancelled' as const;
      throw e;
    }
  }, []);

  const restore = useCallback(async () => {
    if (DEMO) return false;
    const c = await Purchases.restorePurchases();
    track('pro_restored', { found: hasPro(c) });
    return hasPro(c);
  }, []);

  const value = useMemo<ProCtx>(
    () => ({ live: PREMIUM_LIVE, pro, subscribed: info.on, until: info.until, willRenew: info.willRenew, need, packages, buy, restore }),
    [pro, info, need, packages, buy, restore],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePro() {
  const c = useContext(Ctx);
  if (!c) throw new Error('usePro must be used inside ProProvider');
  return c;
}

/** Sample plans for the demo, shaped like what RevenueCat returns. */
function demoPackages(): PurchasesPackage[] {
  const make = (id: string, type: 'ANNUAL' | 'MONTHLY', price: number, monthly: string) => ({
    identifier: type === 'ANNUAL' ? 'annual' : 'monthly',
    packageType: type,
    offeringIdentifier: 'default',
    product: {
      identifier: id, price, priceString: '$' + price.toFixed(2), pricePerMonthString: monthly, currencyCode: 'USD',
      subscriptionPeriod: type === 'ANNUAL' ? 'P1Y' : 'P1M',
      introPrice: { price: 0, priceString: '$0.00', cycles: 1, period: 'P1W', periodUnit: 'DAY', periodNumberOfUnits: 7 },
    },
  }) as unknown as PurchasesPackage;
  return [make('mealset_pro_yearly', 'ANNUAL', 19.99, '$1.67'), make('mealset_pro_monthly', 'MONTHLY', 2.99, '$2.99')];
}
