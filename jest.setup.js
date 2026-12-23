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
    remove: jest.fn(async () => undefined),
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
jest.mock('./src/specs/NativeBlockedNumbers', () => ({
  __esModule: true,
  default: {
    list: jest.fn(async () => []),
    filterBlocked: jest.fn(async () => []),
    block: jest.fn(async () => true),
    unblock: jest.fn(async () => undefined),
  },
}));
jest.mock('./src/specs/NativeFollowUps', () => ({
  __esModule: true,
  default: {
    save: jest.fn(async () => true),
    listNotes: jest.fn(async () => []),
    deleteNote: jest.fn(async () => undefined),
    listReminders: jest.fn(async () => []),
    cancelReminder: jest.fn(async () => undefined),
    pickTime: jest.fn(async () => 0),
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
      endAndAnswer: jest.fn(),
      rejectWithMessage: jest.fn(),
      getCallSummary: jest.fn(() => null),
      closeCallSummary: jest.fn(),
      getRedial: jest.fn(() => null),
      redialNow: jest.fn(),
      cancelRedial: jest.fn(),
      isLocked: jest.fn(() => false),
      onRedial: jest.fn(subscription),
      hangup: jest.fn(),
      addCall: jest.fn(),
      merge: jest.fn(),
      showInCall: jest.fn(),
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
      onCallSummary: jest.fn(subscription),
      onAudioStateChanged: jest.fn(subscription),
    },
  };
});
