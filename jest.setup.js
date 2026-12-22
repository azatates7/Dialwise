/* eslint-env jest */
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Native modüller Jest'te yok; typed spec'ler sahte karşılıklarıyla değiştirilir.
jest.mock('./src/specs/NativeDialerRole', () => ({
  __esModule: true,
  default: { isDefaultDialer: jest.fn(() => false), requestDefaultDialer: jest.fn(async () => true) },
}));
jest.mock('./src/specs/NativeCallControl', () => {
  const subscription = () => ({ remove: jest.fn() });
  return {
    __esModule: true,
    default: {
      placeCall: jest.fn(async () => undefined),
      answer: jest.fn(),
      reject: jest.fn(),
      hangup: jest.fn(),
      hold: jest.fn(),
      selectPhoneAccount: jest.fn(),
      setMuted: jest.fn(),
      setAudioRoute: jest.fn(),
      playDtmf: jest.fn(),
      stopDtmf: jest.fn(),
      getActiveCalls: jest.fn(() => []),
      getAudioState: jest.fn(() => ({ muted: false, route: 'earpiece', supportedRoutes: ['earpiece', 'speaker'] })),
      getPhoneAccounts: jest.fn(async () => []),
      onCallAdded: jest.fn(subscription),
      onCallStateChanged: jest.fn(subscription),
      onCallRemoved: jest.fn(subscription),
      onAudioStateChanged: jest.fn(subscription),
    },
  };
});
