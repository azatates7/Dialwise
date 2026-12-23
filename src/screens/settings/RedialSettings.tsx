import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FilterChip } from '../../components/FilterChip';
import { useI18n } from '../../i18n';
import { updateSettings, useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { settingStyles, Toggle } from './SettingRows';

const COUNTS = [1, 3, 5, 10];
/** Saniye. */
const INTERVALS = [10, 30, 60, 120];

/** "Meşgulse yeniden ara": açılınca deneme sayısı ve aralığı seçilir. */
export function RedialSettings() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { redial, redialCount, redialInterval } = useSettings();
  const label = [styles.label, { color: colors.textSecondary }];
  return (
    <>
      <Text style={[settingStyles.section, { color: colors.textSecondary }]}>{t('redial.section')}</Text>
      <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
        <Toggle
          title={t('redial.title')}
          detail={t('redial.detail')}
          value={redial}
          onChange={on => updateSettings({ redial: on })}
        />
        {redial && (
          <View style={styles.options}>
            <Text style={label}>{t('redial.count')}</Text>
            <View style={styles.chips}>
              {COUNTS.map(count => (
                <FilterChip
                  key={count}
                  label={t('redial.times', { count })}
                  selected={redialCount === count}
                  onPress={() => updateSettings({ redialCount: count })}
                />
              ))}
            </View>
            <Text style={label}>{t('redial.interval')}</Text>
            <View style={styles.chips}>
              {INTERVALS.map(seconds => (
                <FilterChip
                  key={seconds}
                  label={
                    seconds < 60
                      ? t('redial.seconds', { count: seconds })
                      : t('redial.minutes', { count: seconds / 60 })
                  }
                  selected={redialInterval === seconds}
                  onPress={() => updateSettings({ redialInterval: seconds })}
                />
              ))}
            </View>
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  options: { paddingHorizontal: 20, paddingBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', paddingTop: 10, paddingBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
