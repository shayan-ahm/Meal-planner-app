// Groundwork for a future Mealset Premium. Nothing is locked and no prices are shown.
//
// Today this only does two things:
// 1. Asks engaged people (after they've cooked a couple of meals) which extra they'd use most.
//    Their answer goes to analytics as `premium_interest`, so we can see demand before building anything.
// 2. Gives the app one place to ask "does this person have Premium?" (always false for now).
//    When Premium launches, connect the App Store subscription here (RevenueCat is the usual choice;
//    it needs a development build, not Expo Go) and keep the screens unchanged.
import type { AppState } from './types';

/** Flip to true only when Premium is really for sale. */
export const PREMIUM_LIVE = false;

/** The extras we're considering. Keys are what analytics records. */
export const PREMIUM_IDEAS = [
  { key: 'share_family', label: 'Share my plan and list with family' },
  { key: 'more_recipes', label: 'New recipes every week' },
  { key: 'own_recipes', label: 'Add my own recipes' },
  { key: 'nutrition', label: 'Track my nutrition' },
] as const;

export type PremiumIdea = (typeof PREMIUM_IDEAS)[number]['key'];

/** Cooked meals needed before we ask. People who've cooked twice know whether the app is useful. */
const ASK_AFTER_COOKS = 2;

export const hasPremium = (_s: AppState) => false;

export const shouldAskPremium = (s: AppState) => !PREMIUM_LIVE && !s.premiumAsk && (s.cooks || 0) >= ASK_AFTER_COOKS;
