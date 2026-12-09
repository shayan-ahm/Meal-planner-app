# Mealset Pro: how it works and how to switch it on

## What's free and what's Pro (decided Dec 9, 2026)

| Free | Pro |
|---|---|
| Up to 3 meals in My meals at a time | As many meals as you like |
| Grocery list, cook mode, swap, favourites | Plan my week (new meals every Sunday) |
| Diet, Keto, Leave out, Quick and easy, cuisines | Nutrition sliders (calories, protein, carbs, fat, fiber, sugar) |
| The last 2 sets in Past meals | Use what I have |
| All recipes | All past meals |

Price: **US$2.99 a month or US$19.99 a year, 7 days free**. Prices live only in App Store
Connect: the app shows whatever is set there, so they can change without an app update.

## The switch

`app.json` → `expo.extra.premium`:

```json
"premium": { "live": false, "iosKey": "", "entitlement": "pro" }
```

- `live: false` (launch): nothing is locked and nothing about Pro is shown. RevenueCat isn't even started.
- `live: true` plus `iosKey` (RevenueCat's public Apple key, starts with `appl_`): the free plan's limits apply,
  and the paywall, the Pro card in Settings and Restore appear.

Because `extra` travels with EAS updates, the switch can be flipped with
`eas update --channel production` on any build that already contains `react-native-purchases`.
**But** Apple requires the *first* subscription to be reviewed together with an app version, so the
first time Pro goes on, submit a new build (with `live: true`) and attach the subscriptions to it.
After that, prices and the switch can change without a new build.

Preview in Expo Go: publish the preview update with `PREMIUM_DEMO=1` to see Pro with sample prices.
Nothing can be bought in the demo.

## Steps for the account holder (once, before switching on)

**In App Store Connect** (appstoreconnect.apple.com):
1. **Business** (top menu): accept the **Paid Apps Agreement**, then add your **bank account** and fill
   in the **tax forms** (as an individual in Canada: the W-8BEN form). Purchases can't work until all three show "Active".
2. **Apps → Mealset → Subscriptions**: create a subscription group called **Mealset Pro**.
3. In that group add two subscriptions:
   - Reference name "Pro Monthly", product ID `mealset_pro_monthly`, 1 month, US$2.99.
   - Reference name "Pro Yearly", product ID `mealset_pro_yearly`, 1 year, US$19.99.
   For each: add a display name and short description, and add an **Introductory Offer → Free, 1 week**.
4. **Users and Access → Integrations → In-App Purchase**: create a key and download the `.p8` file (RevenueCat needs it).

**In RevenueCat** (app.revenuecat.com, free until the app earns about US$2,500 a month):
1. Create a project "Mealset", add an **App Store** app with bundle ID `app.mealset.mealplanner`,
   upload the In-App Purchase key from step 4.
2. **Product catalog → Entitlements**: create `pro`, attach both products.
3. **Offerings**: the `default` offering with a Monthly and an Annual package (one product each). Make it current.
4. **API keys**: copy the public Apple key (`appl_...`) and send it to Claude.

Then Claude sets `live: true` and the key, builds, and submits the new version with the subscriptions attached.

## Code map

- `src/lib/premium.tsx`: the switch, free-plan limits (`FREE_MEALS`, `FREE_PAST`), `ProProvider` / `usePro()`
  (`pro`, `need(reason)` opens the paywall, `buy`, `restore`).
- `src/app/pro.tsx`: the paywall.
- Gates: adding meals (cards, recipe page, Past meals, leftover tip, saved plans, Pick for me, New set),
  Plan my week (Settings switch and the Sunday run), Nutrition card, Use what I have chip, Past meals list.
- If Pro ends, nothing is deleted: extra meals stay in the list, nutrition limits stay until cleared,
  Plan my week pauses.
