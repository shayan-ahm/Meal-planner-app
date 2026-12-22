# Usage stats and Premium decisions

Mealset sends a small number of anonymous events so we can tell whether people come back each week and which extras they'd pay for. This page explains what is sent, how to switch it on, and which numbers to watch before launching Premium.

## Switching it on (one time, about 10 minutes)

Nothing is sent until a PostHog key is added. PostHog is free up to 1 million events a month, which is far more than Mealset needs for a long time.

1. Go to posthog.com and sign up (choose **US Cloud**). Name the organisation "Zifab Solutions" and the project "Mealset".
2. When it asks how to install, skip the code steps. Open **Settings → Project** and copy the **Project API key**. It starts with `phc_`. This key is safe to share: it can only send events, not read them.
3. While you're in Project settings, turn on **Discard client IP data**. This way PostHog never stores IP addresses.
4. Send the key to Claude (or paste it into `app.json` under `expo.extra.analytics.posthogKey`). Claude will publish an update so the app starts sending.

## What is sent

Every event carries: a random id made by the app on first open (not tied to the phone, the Apple ID or any person), app version, iOS version, days since install, and whether it's a real install or our own testing in Expo Go (`build` = `app` / `expo_go`). No name, email, notes, location, contacts or ad identifier. The person can turn it off in **Preferences → Privacy**.

| Event | When | Extra details |
|---|---|---|
| `first_open` | first time the app opens | |
| `app_opened` | app opens, or comes back after 30+ min | meals in plan, meals cooked so far |
| `intro_finished` | first-time guide closed | skipped or not |
| `meal_added` / `meal_removed` | + on a card, recipe page, leftover tip | recipe, where |
| `pick_for_me_used` | "Pick for me" tapped | how many |
| `recipe_viewed` | recipe page opened | recipe |
| `recipes_filtered` | category or cuisine chosen | category / cuisine |
| `grocery_list_viewed` | Grocery list tab opened | items, meals |
| `grocery_list_shared` | Share list | |
| `grocery_item_added` | own item added (the text is not sent) | |
| `cook_started` / `cook_finished` / `cook_exited_early` | cook mode | recipe, step reached |
| `timer_started` | a cook-mode timer | minutes |
| `recipe_rated`, `favourite_toggled`, `note_added` | | recipe, stars (note text is not sent) |
| `plan_saved`, `saved_plan_used`, `plan_cleared` | | number of meals |
| `preferences_saved` | | diet, units, people, *counts* of allergies/goals (not which ones) |
| `premium_question_shown`, `premium_interest` | "Help shape Mealset" card | which extra was picked |
| `stats_viewed` | "Your cooking" opened from Past meals | how many cooked meals are saved |
| `meals_glance_viewed` | "At a glance" opened from My meals | number of meals |
| `analytics_turned_off` | the Privacy switch turned off | (last event from that phone) |

## The "Help shape Mealset" card

After someone has finished cooking 2 meals, My meals shows a one-time card asking which extra they'd use most:

- Share my plan and list with family
- New recipes every week
- Add my own recipes
- Track my nutrition
- None of these

No prices, nothing locked. It disappears after one tap. The answers tell us what Premium should contain. The options live in `src/lib/premium.ts` and can be changed any time.

## The numbers to watch (in PostHog)

Make these four insights and pin them to one dashboard. In each one, add the filter `build = app` so our own testing isn't counted.

1. **Weekly active people**: Trends → `app_opened` → "Unique users", weekly.
2. **Do people come back?**: Retention → start event `first_open`, return event `app_opened`, weekly. Read the "Week 4" column.
3. **Is it actually used for cooking?**: Trends → `cook_finished`, total count ÷ weekly active people.
4. **What would they pay for?**: Trends → `premium_interest`, broken down by `choice`.

Helpful extras: a funnel `first_open → meal_added → grocery_list_viewed → cook_finished` shows where newcomers get stuck, and `recipe_viewed` / `cook_finished` by `recipe` shows which recipes to make more of.

## When to start Premium

A good rule of thumb for a small subscription app:

- **Weekly active people** is a few hundred or more, and
- **Week 4 retention** is about 20% or higher (people still using it a month later), and
- **About a third or more** of people asked pick one of the extras (not "None of these"), with one clear favourite.

If retention is low, fix that first: a subscription won't help an app people stop opening. If one extra clearly wins, build that one as the first Premium feature.

## Turning on real Premium later

`src/lib/premium.ts` has `PREMIUM_LIVE` (false) and `hasPremium()` (always false). When it's time: set up the subscription in App Store Connect, add RevenueCat (needs a real development build, not Expo Go), make `hasPremium()` read from it, and set `PREMIUM_LIVE` to true. The "Help shape Mealset" card hides itself once Premium is live.

## App Store privacy answers (App Store Connect → App Privacy)

With usage stats on, the answer is no longer "Data Not Collected". Answer:

- **Do you collect data?** Yes.
- **Usage Data → Product Interaction**: purpose **Analytics**. Linked to the user's identity: **No**. Used for tracking: **No**.
- **Identifiers → Device ID** (the random id the app makes): purpose **Analytics**. Linked: **No**. Tracking: **No**.
- Everything else: not collected.

No "Allow tracking?" pop-up (App Tracking Transparency) is needed, because nothing is shared with advertisers or combined with other companies' data. The privacy policy at `website/privacy.html` already describes this.
