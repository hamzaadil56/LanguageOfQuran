const { getDefaultConfig } = require('expo/metro-config');
const { mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * This React Native app is the `mobile/` workspace of a monorepo. Expo's
 * workspace support keeps watchFolders/nodeModulesPaths correct for the
 * hoisted root `node_modules`, but it also lifts `server.unstable_serverRoot`
 * to the monorepo root. Native debug builds (including the Expo virtual entry
 * at `/.expo/.virtual-metro-entry.bundle`) talk to the app root, so keep the
 * Metro server root at `mobile/` while retaining the workspace watch folders.
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const defaultConfig = getDefaultConfig(__dirname);
const originalRewriteRequestUrl = defaultConfig.server.rewriteRequestUrl;

const config = {
  server: {
    unstable_serverRoot: __dirname,
    rewriteRequestUrl(url) {
      if (typeof originalRewriteRequestUrl !== 'function') {
        return url;
      }
      // Expo maps the virtual entry relative to the workspace root when
      // workspace detection is enabled (producing `mobile/index`). Temporarily
      // disable workspace-root detection so the rewritten entry stays `index`
      // under our `mobile/` server root.
      const previous = process.env.EXPO_NO_METRO_WORKSPACE_ROOT;
      process.env.EXPO_NO_METRO_WORKSPACE_ROOT = '1';
      try {
        return originalRewriteRequestUrl(url);
      } finally {
        if (previous === undefined) {
          delete process.env.EXPO_NO_METRO_WORKSPACE_ROOT;
        } else {
          process.env.EXPO_NO_METRO_WORKSPACE_ROOT = previous;
        }
      }
    },
  },
};

module.exports = mergeConfig(defaultConfig, config);
