// The paywall: what Pro adds, two plans (yearly first, with the free trial), one green button.
// Apple asks for: the price and length of each plan, what happens after the trial, Restore,
// and links to the terms and the privacy policy. All of it is on this one screen.
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { track } from '../lib/analytics';
import { PRO_BENEFITS, usePro, type ProReason } from '../lib/premium';
import { Button, Muted, tap } from '../ui/kit';
import { C, F, ls } from '../ui/theme';
import { t as tr, tn } from '../i18n';

const TERMS = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';
const PRIVACY = 'https://mealset.shayanxahmadi.workers.dev/privacy.html';

const UNIT: Record<string, string> = { DAY: 'day', WEEK: 'week', MONTH: 'month', YEAR: 'year' };
const per = (p: PurchasesPackage) => (p.packageType === 'ANNUAL' ? 'year' : p.packageType === 'MONTHLY' ? 'month' : (p.product.subscriptionPeriod || '').includes('Y') ? 'year' : 'month');
/** "7 days free", from the trial set up in App Store Connect. */
const trialText = (p: PurchasesPackage) => {
  const t = p.product.introPrice;
  if (!t || t.price > 0) return '';
  const n = t.periodNumberOfUnits * (t.periodUnit === 'WEEK' ? 7 : 1);
  const u = t.periodUnit === 'WEEK' ? 'day' : UNIT[t.periodUnit] || 'day';
  return tn(n, `{n} ${u}`, `{n} ${u}s`);
};

export default function Paywall() {
  const { why } = useLocalSearchParams<{ why?: ProReason }>();
  const { subscribed, packages, buy, restore } = usePro();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<PurchasesPackage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [pick, setPick] = useState(0);
  const [busy, setBusy] = useState(false);

  const fetchPlans = useCallback(() => {
    packages().then((l) => { setList(l); setFailed(!l.length); }).catch(() => setFailed(true));
  }, [packages]);
  useEffect(fetchPlans, [fetchPlans]);
  const load = () => { setFailed(false); fetchPlans(); };
  // Bought (or restored) while this screen is open: say thanks and close.
  useEffect(() => { if (subscribed) router.back(); }, [subscribed]);

  // The reason the paywall opened comes first, so it answers what the person just tried to do.
  const benefits = [...PRO_BENEFITS].sort((a, b) => Number(b.key === why) - Number(a.key === why));
  const chosen = list?.[pick];
  const trial = chosen ? trialText(chosen) : '';
  const yearly = list?.find((p) => per(p) === 'year');
  const monthly = list?.find((p) => per(p) === 'month');
  const save = yearly && monthly ? Math.round((1 - yearly.product.price / (monthly.product.price * 12)) * 100) : 0;

  const go = async () => {
    if (!chosen || busy) return;
    tap();
    setBusy(true);
    track('pro_buy_tapped', { product: chosen.product.identifier, why: why || '' });
    try {
      const r = await buy(chosen);
      if (r === 'done') router.back();
    } catch {
      Alert.alert(tr('That didn’t go through'), tr('Nothing was charged. Please check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  };
  const doRestore = async () => {
    tap();
    setBusy(true);
    try {
      const found = await restore();
      if (found) router.back();
      else Alert.alert(tr('No Pro plan found'), tr('We couldn’t find a Mealset Pro plan on this Apple ID.'));
    } catch {
      Alert.alert(tr('Couldn’t restore'), tr('Please check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Pressable accessibilityLabel={tr('Close')} hitSlop={12} onPress={() => router.back()} style={[s.close, { top: 14 }]}>
        <Ionicons name="close" size={24} color={C.muted} />
      </Pressable>
      <ScrollView contentContainerStyle={[s.main, { paddingBottom: 24 + insets.bottom }]}>
        <View style={s.badge}><Ionicons name="sparkles" size={26} color={C.leaf} /></View>
        <Text style={s.title} accessibilityRole="header">Mealset Pro</Text>
        <Muted style={s.lead}>{tr('Less deciding, more eating well.')}</Muted>

        <View style={s.benefits}>
          {benefits.map((b) => (
            <View key={b.key} style={s.benefit}>
              <View style={s.bIcon}><Ionicons name={b.icon} size={18} color={C.leaf} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.bTitle}>{tr(b.title)}</Text>
                <Text style={s.bText}>{tr(b.text)}</Text>
              </View>
            </View>
          ))}
        </View>

        {!list && !failed && <ActivityIndicator color={C.leaf} style={{ marginVertical: 24 }} />}
        {failed && (
          <View style={{ gap: 8, alignItems: 'center', marginVertical: 12 }}>
            <Muted style={{ textAlign: 'center' }}>{tr('Couldn’t reach the App Store. Check your connection and try again.')}</Muted>
            <Button title={tr('Try again')} kind="link" onPress={load} />
          </View>
        )}

        {!!list?.length && (
          <View style={{ gap: 10 }}>
            {list.map((p, i) => {
              const on = i === pick;
              const isYear = per(p) === 'year';
              const t = trialText(p);
              return (
                <Pressable key={p.identifier} accessibilityRole="radio" accessibilityState={{ selected: on }}
                  onPress={() => { tap(); setPick(i); }} style={[s.plan, on && s.planOn]}>
                  <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? C.leaf : C.muted} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.planName}>{tr(isYear ? 'Yearly' : 'Monthly')}{t ? `  ·  ${tr('{time} free', { time: t })}` : ''}</Text>
                    <Text style={s.planPrice}>
                      {tr(`{price} a ${per(p)}`, { price: p.product.priceString })}
                      {isYear && p.product.pricePerMonthString ? `  (${tr('{price} a month', { price: p.product.pricePerMonthString })})` : ''}
                    </Text>
                  </View>
                  {isYear && save > 0 && <Text style={s.save}>{tr('Save {n}%', { n: save })}</Text>}
                </Pressable>
              );
            })}

            <Button big title={busy ? tr('One moment…') : trial ? tr('Try {time} free', { time: trial }) : tr('Continue')} disabled={busy} onPress={go} style={{ marginTop: 4 }} />
            {chosen && (
              <Text style={s.fine}>
                {trial ? tr(`Free for {time}, then {price} a ${per(chosen)}.`, { time: trial, price: chosen.product.priceString }) : tr(`{price} a ${per(chosen)}.`, { price: chosen.product.priceString })}
                {' '}{tr('Renews automatically. Cancel any time in your iPhone Settings, at least a day before it renews.')}
              </Text>
            )}
          </View>
        )}

        <View style={s.links}>
          <Pressable hitSlop={8} onPress={doRestore} disabled={busy}><Text style={s.link}>{tr('Restore purchases')}</Text></Pressable>
          <Text style={s.dot}>·</Text>
          <Pressable hitSlop={8} onPress={() => Linking.openURL(TERMS)}><Text style={s.link}>{tr('Terms')}</Text></Pressable>
          <Text style={s.dot}>·</Text>
          <Pressable hitSlop={8} onPress={() => Linking.openURL(PRIVACY)}><Text style={s.link}>{tr('Privacy')}</Text></Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  close: { position: 'absolute', right: 16, zIndex: 2 },
  main: { padding: 20, paddingTop: 40, gap: 14 },
  badge: { width: 56, height: 56, borderRadius: 28, backgroundColor: C.leafSoft, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  title: { fontFamily: F.displayBold, fontSize: 28, color: C.ink, textAlign: 'center', letterSpacing: ls(-0.4) },
  lead: { textAlign: 'center', fontSize: 15, marginTop: -8 },
  benefits: { gap: 12, backgroundColor: C.surface, borderRadius: 16, padding: 16 },
  benefit: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  bIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  bTitle: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  bText: { fontFamily: F.body, fontSize: 13, lineHeight: 18, color: C.muted },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1.5, borderColor: C.line, borderRadius: 14, padding: 14 },
  planOn: { borderColor: C.leaf, backgroundColor: C.soft },
  planName: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  planPrice: { fontFamily: F.body, fontSize: 13, color: C.muted, marginTop: 1 },
  save: { fontFamily: F.semibold, fontSize: 12, color: C.leafInk, backgroundColor: C.leaf, borderRadius: 99, paddingVertical: 3, paddingHorizontal: 8, overflow: 'hidden' },
  fine: { fontFamily: F.body, fontSize: 12, lineHeight: 17, color: C.muted, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 4 },
  link: { fontFamily: F.semibold, fontSize: 13, color: C.leaf },
  dot: { color: C.muted },
});
