import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { useTheme } from '../../theme';

type ToggleProps = { title: string; detail?: string; value: boolean; onChange: (value: boolean) => void };

export function Toggle({ title, detail, value, onChange }: ToggleProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={settingStyles.row}
    >
      <View style={settingStyles.texts}>
        <Text style={[settingStyles.title, { color: colors.textPrimary }]}>{title}</Text>
        {detail && <Text style={{ color: colors.textSecondary }}>{detail}</Text>}
      </View>
      <Switch
        importantForAccessibility="no"
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.accent, false: colors.surfaceVariant }}
        thumbColor={colors.onAccent}
      />
    </Pressable>
  );
}

export function Choice({ title, selected, onPress }: { title: string; selected: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={title}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={settingStyles.row}
    >
      <View style={[settingStyles.radio, { borderColor: selected ? colors.accent : colors.textSecondary }]}>
        {selected && <View style={[settingStyles.radioDot, { backgroundColor: colors.accent }]} />}
      </View>
      <Text style={[settingStyles.title, { color: colors.textPrimary }]}>{title}</Text>
    </Pressable>
  );
}

export function LinkRow({ title, detail, onPress }: { title: string; detail?: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={settingStyles.row}>
      <View style={settingStyles.texts}>
        <Text style={[settingStyles.title, { color: colors.textPrimary }]}>{title}</Text>
        {detail && <Text style={{ color: colors.textSecondary }}>{detail}</Text>}
      </View>
      <Icon name="ic_chevron" color={colors.textSecondary} size={22} />
    </Pressable>
  );
}

export const settingStyles = StyleSheet.create({
  section: { fontSize: 14, fontWeight: '600', paddingHorizontal: 12, paddingTop: 20, paddingBottom: 8 },
  note: { fontSize: 14, paddingHorizontal: 12, paddingTop: 8 },
  card: { borderRadius: 24, paddingVertical: 4 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 12,
    minHeight: 64,
  },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 17 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 12, height: 12, borderRadius: 6 },
});
