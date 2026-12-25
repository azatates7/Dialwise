/* eslint-env jest */
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

jest.mock('react-native/Libraries/Components/ToastAndroid/NativeToastAndroid', () => ({
  __esModule: true,
  default: { show: jest.fn(), getConstants: () => ({ SHORT: 0, LONG: 1, TOP: 48, BOTTOM: 80, CENTER: 17 }) },
}));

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
    countNewMissed: jest.fn(async () => 0),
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
    idOfKey: jest.fn(async () => 0),
    setStarred: jest.fn(async () => undefined),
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
jest.mock('./src/specs/NativeTransfer', () => ({
  __esModule: true,
  default: {
    exportNotes: jest.fn(async () => 0),
    importNotes: jest.fn(async () => 0),
    exportContacts: jest.fn(async () => 0),
    findInFile: jest.fn(async () => 0),
    findInPending: jest.fn(async () => 0),
    findInSim: jest.fn(async () => 0),
    importFound: jest.fn(async () => 0),
    shareCards: jest.fn(async () => undefined),
  },
}));
jest.mock('./src/specs/NativeContactEditor', () => ({
  __esModule: true,
  default: {
    getCard: jest.fn(async () => null),
    fieldTypes: jest.fn(() => [
      { type: 2, label: 'Mobile' },
      { type: 1, label: 'Home' },
    ]),
    accounts: jest.fn(async () => [{ type: '', name: '' }]),
    save: jest.fn(async form => form.id || 100),
    remove: jest.fn(async ids => ids.length),
    merge: jest.fn(async ids => ids[0]),
    pickPhoto: jest.fn(async () => ''),
    pickRingtone: jest.fn(async () => false),
    addShortcut: jest.fn(async () => true),
    openLink: jest.fn(async () => undefined),
    groups: jest.fn(async () => []),
    createGroup: jest.fn(async () => undefined),
    renameGroup: jest.fn(async () => undefined),
    deleteGroup: jest.fn(async () => undefined),
    setGroupMember: jest.fn(async () => undefined),
    updateBirthdayAlarm: jest.fn(),
    finishPick: jest.fn(),
  },
}));
jest.mock('./src/specs/NativeFollowUps', () => ({
  __esModule: true,
  default: {
    save: jest.fn(async () => true),
    listNotes: jest.fn(async () => []),
    listAllNotes: jest.fn(async () => []),
    deleteNote: jest.fn(async () => undefined),
    listReminders: jest.fn(async () => []),
    cancelReminder: jest.fn(async () => undefined),
    pickTime: jest.fn(async () => 0),
  },
}));
jest.mock('./src/specs/NativeAppSettings', () => ({
  __esModule: true,
  default: { getString: jest.fn(() => null), setString: jest.fn(), getVersion: jest.fn(() => '4.0'), tick: jest.fn() },
}));
jest.mock('./src/specs/NativeRecordings', () => {
  const subscription = () => ({ remove: jest.fn() });
  return {
    __esModule: true,
    default: {
      list: jest.fn(async () => []),
      remove: jest.fn(async () => undefined),
      getStorageUsage: jest.fn(async () => ({ count: 0, bytes: 0 })),
      cleanUp: jest.fn(),
      play: jest.fn(async () => undefined),
      pause: jest.fn(),
      seekTo: jest.fn(),
      setSpeed: jest.fn(),
      stopPlayback: jest.fn(),
      getAutoRecordContacts: jest.fn(async () => []),
      setAutoRecordContact: jest.fn(async () => undefined),
      openNotificationSettings: jest.fn(),
      getHelperStatus: jest.fn(async () => 'none'),
      openHelper: jest.fn(),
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
      getRedial: jest.fn(() => null),
      redialNow: jest.fn(),
      cancelRedial: jest.fn(),
      isLocked: jest.fn(() => false),
      onRedial: jest.fn(subscription),
      hangup: jest.fn(),
      addCall: jest.fn(),
      merge: jest.fn(),
      split: jest.fn(),
      continuePostDial: jest.fn(),
      callVoicemail: jest.fn(async () => true),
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
      onAudioStateChanged: jest.fn(subscription),
    },
  };
});
jest.mock('./src/specs/NativeDevice', () => ({
  __esModule: true,
  default: {
    contactsPermission: jest.fn(() => 'granted'),
    requestContacts: jest.fn(async () => true),
    showToast: jest.fn(),
    playKeyTone: jest.fn(),
    composeMessage: jest.fn(async () => undefined),
    takeLink: jest.fn(() => ''),
    onLink: jest.fn(() => ({ remove: jest.fn() })),
  },
}));
