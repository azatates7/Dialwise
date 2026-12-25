import React from 'react';
import { Text, View } from 'react-native';
import { FEATURES } from '../../app/features';
import { pickOption } from '../../components/SimPicker';
import { useContactImport } from '../../hooks/UseContactImport';
import { TKey, useI18n } from '../../i18n';
import { CANCELLED, Transfer } from '../../native/Transfer';
import { useTheme } from '../../theme';
import { LinkRow, settingStyles } from './SettingRows';
import { Toast } from '../../native/Toast';

/** Not yedeği ve rehber aktarımı. Yer her seferinde sistemin dosya ekranında seçilir. */
export function BackupSettings() {
  const { colors } = useTheme();
  const { t } = useI18n();

  const importContacts = useContactImport();
  const toast = (text: string) => Toast.show(text, Toast.LONG);
  const run = async (action: () => Promise<number>, done: TKey, none: TKey, failed: TKey) => {
    try {
      const count = await action();
      if (count !== CANCELLED) {
        toast(count > 0 ? t(done, { count }) : t(none));
      }
    } catch {
      toast(t(failed));
    }
  };

  const exportContacts = async () => {
    const format = await pickOption('backup.exportContacts', [
      { id: 'vcf', label: t('backup.formatCards') },
      { id: 'txt', label: t('backup.formatNumbers') },
    ]);
    if (format === 'vcf') {
      await run(() => Transfer.exportContacts('vcf'), 'backup.contactsSaved', 'contacts.empty', 'backup.saveFailed');
    } else if (format === 'txt') {
      await run(() => Transfer.exportContacts('txt'), 'backup.numbersSaved', 'contacts.empty', 'backup.saveFailed');
    }
  };

  return (
    <>
      <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
        <LinkRow
          title={t('backup.saveNotes')}
          detail={t('backup.saveNotesDetail')}
          onPress={() => run(Transfer.exportNotes, 'backup.notesSaved', 'backup.noNotes', 'backup.saveFailed')}
        />
        <LinkRow
          title={t('backup.restoreNotes')}
          detail={t('backup.restoreNotesDetail')}
          onPress={() => run(Transfer.importNotes, 'backup.notesRestored', 'backup.nothingNew', 'backup.notesInvalid')}
        />
        <LinkRow title={t('backup.exportContacts')} detail={t('backup.exportDetail')} onPress={exportContacts} />
        <LinkRow
          title={t('backup.importContacts')}
          detail={t('backup.importDetail')}
          onPress={() => importContacts('file')}
        />
        {FEATURES.calls && (
          <LinkRow
            title={t('backup.importSim')}
            detail={t('backup.importSimDetail')}
            onPress={() => importContacts('sim')}
          />
        )}
      </View>
      <Text style={[settingStyles.note, { color: colors.textSecondary }]}>{t('backup.noRecordings')}</Text>
    </>
  );
}
