// Ayarlar'ın bölümleri ve "Ayarlarda ara" listesi. React bağımlılığı yok: Jest'te doğrudan test edilir.
import { FEATURES } from '../../app/features';
import type { SettingsSectionId } from '../../app/navigation';
import type { TKey } from '../../i18n';
import { searchable } from '../contacts/contactList';

export const SECTION_TITLES: Record<SettingsSectionId, TKey> = {
  calls: 'settings.callsTitle',
  blocking: 'settings.blockingTitle',
  reminders: 'settings.remindersTitle',
  recording: 'settings.recording',
  contacts: 'settings.contactsTitle',
  backup: 'backup.section',
  appearance: 'settings.theme',
  language: 'settings.language',
};

/** Her bölümdeki ayarlar; aramada başlık ve açıklamaları taranır. */
const ENTRIES: Record<SettingsSectionId, readonly (readonly [title: TKey, detail?: TKey])[]> = {
  calls: [
    ['settings.defaultApp'],
    ['settings.keypadTones'],
    ['settings.swipe', 'settings.swipeDetail'],
    ['settings.avoidBluetooth', 'settings.avoidBluetoothDetail'],
    ['settings.flip', 'settings.flipDetail'],
    ['settings.lockNote', 'settings.lockNoteDetail'],
    ['settings.sim'],
  ],
  blocking: [['blocked.hidden', 'blocked.hiddenDetail'], ['blocked.title'], ['reject.title']],
  reminders: [
    ['followUp.rejected', 'followUp.rejectedDetail'],
    ['redial.title', 'redial.detail'],
  ],
  recording: [['settings.autoRecord', 'settings.autoRecordDetail'], ['settings.recordNotification'], ['settings.keep']],
  contacts: [
    ['settings.frequent', 'settings.frequentDetail'],
    ['speed.title'],
    ['birthday.setting', 'birthday.settingDetail'],
    ['menu.groups'],
    ['menu.duplicates'],
  ],
  backup: [
    ['backup.saveNotes'],
    ['backup.restoreNotes'],
    ['backup.exportContacts'],
    ['backup.importContacts'],
    ['backup.importSim'],
  ],
  appearance: [['settings.theme', 'settings.themeWords']],
  language: [['settings.language']],
};

/** Bu telefonda olmayan ayarlar aramada çıkmaz. */
const HIDDEN: ReadonlySet<TKey> = new Set<TKey>([
  ...(FEATURES.calls
    ? []
    : ([
        ...[...ENTRIES.blocking, ...ENTRIES.reminders, ...ENTRIES.recording].map(([title]) => title),
        'settings.defaultApp',
        'settings.avoidBluetooth',
        'settings.flip',
        'settings.lockNote',
        'settings.sim',
        'settings.frequent',
        'backup.importSim',
      ] as TKey[])),
  ...(FEATURES.contactTools ? [] : (['menu.groups', 'menu.duplicates'] as TKey[])),
]);

export type SettingMatch = { section: SettingsSectionId; title: TKey };

export function searchSettings(query: string, t: (key: TKey) => string, multiSim: boolean): SettingMatch[] {
  const text = searchable(query.trim());
  return (Object.keys(ENTRIES) as SettingsSectionId[]).flatMap(section =>
    ENTRIES[section]
      .filter(([title, detail]) => {
        const words = [title, SECTION_TITLES[section], ...(detail ? [detail] : [])].map(key => t(key)).join(' ');
        return !HIDDEN.has(title) && (multiSim || title !== 'settings.sim') && searchable(words).includes(text);
      })
      .map(([title]) => ({ section, title })),
  );
}
