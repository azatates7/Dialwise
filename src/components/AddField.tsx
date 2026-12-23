import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useTheme } from '../theme';

type Props = Pick<TextInputProps, 'keyboardType' | 'maxLength' | 'autoFocus'> & {
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
  action: string;
  onSubmit: () => void;
};

/** Tek satırlık giriş ve yanında düğmesi: numara ekle, mesaj ekle, gönder. */
export function AddField({ value, onChange, placeholder, action, onSubmit, ...input }: Props) {
  const { colors } = useTheme();
  const empty = value.trim() === '';
  return (
    <View style={[styles.field, { backgroundColor: colors.surfaceVariant }]}>
      <TextInput
        {...input}
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={() => !empty && onSubmit()}
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        returnKeyType="done"
        style={[styles.input, { color: colors.textPrimary }]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={action}
        accessibilityState={{ disabled: empty }}
        disabled={empty}
        onPress={onSubmit}
        style={styles.action}
      >
        <Text style={[styles.actionText, { color: empty ? colors.textSecondary : colors.accent }]}>{action}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: 24, marginHorizontal: 16 },
  input: { flex: 1, fontSize: 16, paddingLeft: 20, paddingVertical: 0 },
  action: { height: 48, justifyContent: 'center', paddingHorizontal: 20 },
  actionText: { fontSize: 16, fontWeight: '600' },
});
