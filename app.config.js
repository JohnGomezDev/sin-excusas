/** @type {(config: import('expo/config').ExpoConfig) => import('expo/config').ExpoConfig} */
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile:
      process.env.GOOGLE_SERVICES_JSON ?? config.android?.googleServicesFile,
  },
});
