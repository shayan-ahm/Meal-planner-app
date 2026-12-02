// Wraps app.json. Store builds (APP_VARIANT=store, set in eas.json "production")
// use the appVersion runtime policy; everything else keeps the sdkVersion policy
// so the preview channel still opens in Expo Go.
module.exports = ({ config }) => ({
  ...config,
  runtimeVersion:
    process.env.APP_VARIANT === 'store' ? { policy: 'appVersion' } : config.runtimeVersion,
});
