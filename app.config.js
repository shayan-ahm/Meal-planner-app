// Wraps app.json. Store builds (APP_VARIANT=store, set in eas.json "production")
// use the appVersion runtime policy; everything else keeps the sdkVersion policy
// so the preview channel still opens in Expo Go.
// PREMIUM_DEMO=1 (preview updates only) shows Mealset Pro with sample prices, for a look in Expo Go.
module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    premium: { ...config.extra?.premium, ...(process.env.PREMIUM_DEMO === '1' ? { demo: true } : {}) },
  },
  runtimeVersion:
    process.env.APP_VARIANT === 'store' ? { policy: 'appVersion' } : config.runtimeVersion,
});
