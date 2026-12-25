import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Icon } from './Icon';
import { IconButton } from './IconButton';

type Props = {
  value: string;
  onChange: (text: string) => void;
  /** Verilmezse "Ara". */
  placeholder?: string;
  autoFocus?: boolean;
  onClose?: () => void;
};

/** Arama alanı. onClose verilirse ✕ alanı kapatır, verilmezse yalnızca metni siler. */
export function SearchField({ value, onChange, placeholder, autoFocus, onClose }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={[styles.field, { backgroundColor: colors.surfaceVariant }]}>
      <Icon name="ic_search" color={colors.textSecondary} size={20} />
      <TextInput
        accessibilityLabel={t('common.search')}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder ?? t('common.search')}
        placeholderTextColor={colors.textSecondary}
        autoFocus={autoFocus}
        autoCorrect={false}
        returnKeyType="search"
        style={[styles.input, { color: colors.textPrimary }]}
      />
      {(onClose || value !== '') && (
        <IconButton
          icon="ic_close"
          label={t(onClose ? 'common.close' : 'common.clear')}
          color={colors.textSecondary}
          onPress={onClose ?? (() => onChange(''))}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 24,
    paddingLeft: 16,
    marginHorizontal: 16,
  },
  input: { flex: 1, fontSize: 16, paddingHorizontal: 10, paddingVertical: 0 },
});
