const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

config.resolver.unstable_enablePackageExports = false;

// Enable inline requires to improve startup time by deferring module initialization
config.transformer = {
  ...config.transformer,
  inlineRequires: true,
};

module.exports = config; 