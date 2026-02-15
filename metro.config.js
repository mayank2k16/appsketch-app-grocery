/* eslint-env node */

const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Prefer node crawler when Watchman has permission issues (e.g. "Operation not permitted")
if (process.env.CI === '1') {
  config.watcher = { ...config.watcher, useWatchman: false };
}

module.exports = withNativeWind(config, { input: './global.css' });
