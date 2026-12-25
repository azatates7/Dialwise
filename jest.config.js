const shared = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  // React Navigation ve react-native-* paketleri ESM/TS olarak geliyor, Babel'den geçmeleri gerekiyor.
  transformIgnorePatterns: ['node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*)/)'],
};

// Aynı kod iki telefon için ayrı sınanır: ios projesinde .ios.ts dosyaları yüklenir.
module.exports = {
  projects: [
    {
      ...shared,
      displayName: 'android',
      testMatch: ['<rootDir>/__tests__/*.test.{ts,tsx}'],
      haste: { defaultPlatform: 'android', platforms: ['android', 'native'] },
    },
    {
      ...shared,
      displayName: 'ios',
      testMatch: ['<rootDir>/__tests__/ios/*.test.{ts,tsx}'],
      haste: { defaultPlatform: 'ios', platforms: ['ios', 'native'] },
    },
  ],
};
