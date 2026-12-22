module.exports = {
  preset: '@react-native/jest-preset',
  setupFiles: ['<rootDir>/jest.setup.js'],
  // React Navigation ve react-native-* paketleri ESM/TS olarak geliyor, Babel'den geçmeleri gerekiyor.
  transformIgnorePatterns: ['node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-.*)/)'],
};
