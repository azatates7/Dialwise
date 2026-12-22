import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { formatBytes, useI18n } from '../../i18n';
import { requestMicrophonePermission } from '../../native/Permissions';
import { Recordings, StorageUsage } from '../../native/Recordings';
import { AutoRecordMode, updateSettings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { Choice, settingStyles as shared, Toggle } from './SettingRows';

const KEEP_DAYS = [0, 30, 90, 365];

/** Ayarlar'ın "Arama kaydı" bölümü. Kayıt varsayılan olarak kapalıdır. */
export function RecordingSettings() {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const { autoRecord, deleteAfterDays } = useSettings();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [contactCount, setContactCount] = useState(0);

  // Kişi seçiminden veya Kayıtlar'dan dönünce sayılar güncellenir.
  useFocusEffect(
    useCallback(() => {
      const read = () => {
        Recordings.getStorageUsage()
          .then(setUsage)
          .catch(() => undefined);
        Recordings.getAutoRecordContacts()
          .then(ids => setContactCount(ids.length))
          .catch(() => undefined);
      };
      read();
      const sub = Recordings.onChanged(read);
      return () => sub.remove();
    }, []),
  );

  const toggle = async (on: boolean) => {
    // İzin verilmezse anahtar kapalı kalır.
    if (!on || (await requestMicrophonePermission())) {
      updateSettings({ autoRecord: on ? 'all' : 'off' });
    }
  };
  const keep = (days: number) => {
    const apply = () => {
      updateSettings({ deleteAfterDays: days });
      Recordings.cleanUp();
    };
    if (days === 0) {
      apply();
      return;
    }
    Alert.alert(t('settings.keepConfirm', { days }), t('settings.keepConfirmDetail'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('settings.keepApply'), style: 'destructive', onPress: apply },
    ]);
  };

  const mode = (value: AutoRecordMode) => ({
    selected: autoRecord === value,
    onPress: () => updateSettings({ autoRecord: value }),
  });
  const section = [shared.section, { color: colors.textSecondary }];
  const card = [shared.card, { backgroundColor: colors.surface }];

  return (
    <>
      <Text style={section}>{t('settings.recording')}</Text>
      <View style={card}>
        <Toggle
          title={t('settings.autoRecord')}
          detail={t('settings.autoRecordDetail')}
          value={autoRecord !== 'off'}
          onChange={on => {
            toggle(on).catch(() => undefined);
          }}
        />
        {autoRecord !== 'off' && (
          <>
            <Choice title={t('settings.recordAll')} {...mode('all')} />
            <Choice title={t('settings.recordUnknown')} {...mode('unknown')} />
            <Choice title={t('settings.recordSelected')} {...mode('selected')} />
          </>
        )}
        {autoRecord === 'selected' && (
          <LinkRow
            title={t('settings.recordContacts')}
            detail={t(contactCount > 0 ? 'settings.recordContactsCount' : 'settings.recordContactsNone', {
              count: contactCount,
            })}
            onPress={() => navigation.navigate('AutoRecordContacts')}
          />
        )}
        <LinkRow
          title={t('settings.recordNotification')}
          detail={t('settings.recordNotificationDetail')}
          onPress={Recordings.openNotificationSettings}
        />
      </View>

      <Text style={section}>{t('settings.keep')}</Text>
      <View style={card}>
        {KEEP_DAYS.map(days => (
          <Choice
            key={days}
            title={days === 0 ? t('settings.keepForever') : t('settings.keepDays', { days })}
            selected={deleteAfterDays === days}
            onPress={() => keep(days)}
          />
        ))}
        {usage && (
          <Text style={[styles.usage, { color: colors.textSecondary }]}>
            {t('settings.storage', { count: usage.count, size: formatBytes(usage.bytes, lang) })}
          </Text>
        )}
      </View>
    </>
  );
}

function LinkRow({ title, detail, onPress }: { title: string; detail: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={shared.row}>
      <View style={shared.texts}>
        <Text style={[shared.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={{ color: colors.textSecondary }}>{detail}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({ usage: { paddingHorizontal: 20, paddingVertical: 12 } });
