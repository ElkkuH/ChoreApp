import 'dotenv/config';

export default {
  expo: {
    name: 'ChoreApp',
    slug: 'ChoreApp',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    updates: {
      fallbackToCacheTimeout: 0,
    },
    assetBundlePatterns: ['**/*'],
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.elkkuh.ChoreApp',
      jsEngine: 'hermes'
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      package: 'com.elkkuh.ChoreApp',
      jsEngine: 'hermes'
    },
    web: {
      favicon: './assets/favicon.png',
    },
    extra: {
      googleCloudProjectId: process.env.EXPO_PUBLIC_GOOGLE_CLOUD_PROJECT_ID,
      googleCloudApiKey: process.env.EXPO_PUBLIC_GOOGLE_CLOUD_VISION_API_KEY,
      eas: {
        projectId: "1061b4db-f5a5-4c3a-8cc1-bcc1906d5ff5"
      }
    },
    plugins: [
      '@react-native-community/datetimepicker'
    ]
  },
}; 