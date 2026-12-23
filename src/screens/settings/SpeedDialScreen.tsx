import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { useI18n } from '../../i18n';
import { formatPhone } from '../../native/CallControl';
import { updateSettings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { settingStyles } from './SettingRows';

// 0 "+" yazar, 1 sesli mesaja ayrılmıştır.
const DIGITS = ['2', '3', '4', '5', '6', '7', '8', '9'];

/** Tuşlara atanan kişiler. Satıra dokununca kişi seçilir. */
export function SpeedDialScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { speedDial } = useSettings();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const remove = (digit: string) => {
    const next = { ...speedDial };
    delete next[digit];
    updateSettings({ speedDial: next });
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
      <Text style={[styles.info, { color: colors.textSecondary }]}>{t('speed.info')}</Text>
      <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
        {DIGITS.map(digit => {
          const entry = speedDial[digit];
          return (
            <View key={digit} style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${digit}, ${entry ? entry.name : t('speed.pick')}`}
                onPress={() => navigation.navigate('SpeedDialPick', { digit })}
                style={styles.person}
              >
                <Text style={[styles.digit, { color: colors.textPrimary }]}>{digit}</Text>
                <View style={settingStyles.texts}>
                  <Text
                    style={[settingStyles.title, { color: entry ? colors.textPrimary : colors.textSecondary }]}
                    numberOfLines={1}
                  >
                    {entry ? entry.name : t('speed.pick')}
                  </Text>
                  {entry && <Text style={{ color: colors.textSecondary }}>{formatPhone(entry.number)}</Text>}
                </View>
                {!entry && <Icon name="ic_add" color={colors.textSecondary} size={24} />}
              </Pressable>
              {entry && (
                <IconButton
                  icon="ic_close"
                  label={`${t('speed.remove')}, ${entry.name}`}
                  color={colors.textSecondary}
                  onPress={() => remove(digit)}
                />
              )}
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 12, paddingBottom: 32 },
  info: { fontSize: 15, lineHeight: 21, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 16 },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  person: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingLeft: 20,
    paddingRight: 12,
  },
  digit: { width: 24, fontSize: 24 },
});
