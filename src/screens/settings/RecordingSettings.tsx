import React, { useCallback, useState } from 'react';
import { Alert, AppState, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useFocusEffect, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { useMicrophonePermission } from '../../hooks/UseMicrophonePermission';
import { formatBytes, useI18n } from '../../i18n';
import { Recordings, StorageUsage } from '../../native/Recordings';
import { AutoRecordMode, updateSettings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { Choice, LinkRow, settingStyles as shared, Toggle } from './SettingRows';

const KEEP_DAYS = [0, 30, 90, 365];

/** "Arama kaydı" bölümü. Kayıt varsayılan olarak kapalıdır. */
export function RecordingSettings() {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const { autoRecord, deleteAfterDays } = useSettings();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const askMicrophone = useMicrophonePermission();
  const [usage, setUsage] = useState<StorageUsage | null>(null);
  const [contactCount, setContactCount] = useState(0);
  /** Ayrı kurulan yardımcı; kurulu değilse ('none') hiçbir şey gösterilmez. */
  const [helper, setHelper] = useState('none');
  /** Son kayıtta Android mikrofonu kapatmış mı. */
  const [blocked, setBlocked] = useState(false);

  // Kişi seçiminden veya Kayıtlar'dan dönünce sayılar güncellenir.
  useFocusEffect(
    useCallback(() => {
      const read = () => {
        Recordings.getStorageUsage()
          .then(setUsage)
          .catch(() => undefined);
        Recordings.list({ limit: 1, offset: 0 })
          .then(([last]) => setBlocked(last?.silence === 'blocked'))
          .catch(() => undefined);
        Recordings.getHelperStatus()
          .then(setHelper)
          .catch(() => undefined);
        Recordings.getAutoRecordContacts()
          .then(ids => setContactCount(ids.length))
          .catch(() => undefined);
      };
      read();
      const subs = [
        Recordings.onChanged(read),
        // Yardımcının kurulumundan dönünce durumu güncellenir.
        AppState.addEventListener('change', state => {
          if (state === 'active') {
            read();
          }
        }),
      ];
      return () => subs.forEach(s => s.remove());
    }, []),
  );

  const toggle = async (on: boolean) => {
    // İzin verilmezse anahtar kapalı kalır.
    if (!on || (await askMicrophone())) {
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
      <View style={card}>
        <Toggle
          title={t('settings.autoRecord')}
          detail={t('settings.autoRecordDetail')}
          value={autoRecord !== 'off'}
          onChange={on => {
            toggle(on).catch(() => undefined);
          }}
        />
        {autoRecord !== 'off' && blocked && helper !== 'ready' && (
          <Text style={[styles.usage, { color: colors.callRed }]}>{t('settings.recordBlocked')}</Text>
        )}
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
        {helper !== 'none' && (
          <LinkRow
            title={t('settings.recordHelper')}
            detail={t(helper === 'ready' ? 'settings.recordHelperReady' : 'settings.recordHelperSetup')}
            onPress={Recordings.openHelper}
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

const styles = StyleSheet.create({ usage: { paddingHorizontal: 20, paddingVertical: 12 } });
