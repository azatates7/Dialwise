/* eslint-env jest */
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

// Native modüller Jest'te yok; typed spec'ler sahte karşılıklarıyla değiştirilir.
jest.mock('./src/specs/NativeDialerRole', () => ({
  __esModule: true,
  default: { isDefaultDialer: jest.fn(() => false), requestDefaultDialer: jest.fn(async () => true) },
}));
jest.mock('./src/specs/NativeCallLog', () => ({
  __esModule: true,
  default: {
    query: jest.fn(async () => []),
    markMissedAsRead: jest.fn(),
    onCallLogChanged: jest.fn(() => ({ remove: jest.fn() })),
  },
}));
jest.mock('./src/specs/NativeContacts', () => ({
  __esModule: true,
  default: {
    list: jest.fn(async () => []),
    listPhones: jest.fn(async () => []),
    getById: jest.fn(async () => null),
    findByNumber: jest.fn(async () => 0),
    openInsert: jest.fn(async () => undefined),
    openEdit: jest.fn(async () => undefined),
    onContactsChanged: jest.fn(() => ({ remove: jest.fn() })),
  },
}));
jest.mock('./src/specs/NativeAppSettings', () => ({
  __esModule: true,
  default: { getString: jest.fn(() => null), setString: jest.fn(), getVersion: jest.fn(() => '2.0') },
}));
jest.mock('./src/specs/NativeRecordings', () => {
  const subscription = () => ({ remove: jest.fn() });
  return {
    __esModule: true,
    default: {
      startManual: jest.fn(async () => true),
      stopManual: jest.fn(),
      getRecordingCallId: jest.fn(() => null),
      list: jest.fn(async () => []),
      remove: jest.fn(async () => undefined),
      share: jest.fn(async () => undefined),
      getStorageUsage: jest.fn(async () => ({ count: 0, bytes: 0 })),
      cleanUp: jest.fn(),
      play: jest.fn(async () => undefined),
      pause: jest.fn(),
      seekTo: jest.fn(),
      stopPlayback: jest.fn(),
      getAutoRecordContacts: jest.fn(async () => []),
      setAutoRecordContact: jest.fn(async () => undefined),
      openNotificationSettings: jest.fn(),
      onPlaybackProgress: jest.fn(subscription),
      onRecordingStarted: jest.fn(subscription),
      onRecordingStopped: jest.fn(subscription),
      onRecordingsChanged: jest.fn(subscription),
    },
  };
});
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
      playKeyTone: jest.fn(),
      isEmergencyNumber: jest.fn(() => false),
      formatNumber: jest.fn(number => number),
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
