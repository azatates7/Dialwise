import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { Avatar } from './Avatar';
import { IconButton } from './IconButton';

type Props = {
  /** Kayıtlı değilse boş; yerine title gösterilir. */
  name: string;
  photo?: string;
  title: string;
  detail: string;
  onPress: () => void;
  onCall: () => void;
};

/** Daire, ad, kısa bilgi ve sağda yeşil arama düğmesi. */
export function PersonRow({ name, photo, title, detail, onPress, onCall }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title}, ${detail}`}
        onPress={onPress}
        style={({ pressed }) => [styles.person, pressed && styles.pressed]}
      >
        <Avatar name={name} photo={photo} size={44} />
        <View style={styles.texts}>
          <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
            {title}
          </Text>
          <Text style={{ color: colors.textSecondary }} numberOfLines={1}>
            {detail}
          </Text>
        </View>
      </Pressable>
      <IconButton icon="ic_call" label={`${t('call.call')}, ${title}`} color={colors.callGreen} onPress={onCall} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 6 },
  person: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, paddingLeft: 16 },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 17 },
  pressed: { opacity: 0.6 },
});
