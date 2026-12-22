import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { RootStackParamList } from '../app/navigation';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import { IconButton } from './IconButton';

/** Sekmelerin ortak başlığı: solda büyük başlık, sağda arama (varsa) ve ⋮ menüsü. */
export function Header({ title, onSearch }: { title: string; onSearch?: () => void }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { marginTop: insets.top }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
        {title}
      </Text>
      {onSearch && (
        <IconButton icon="ic_search" label={t('common.search')} color={colors.textPrimary} onPress={onSearch} />
      )}
      <OverflowMenu />
    </View>
  );
}

/** ⋮ menüsü: Kayıtlar ve Ayarlar. */
function OverflowMenu() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon="ic_more" label={t('menu.more')} color={colors.textPrimary} onPress={() => setOpen(true)} />
      {open && (
        <Modal transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <Pressable accessibilityLabel={t('common.cancel')} style={styles.backdrop} onPress={() => setOpen(false)}>
            <View style={[styles.menu, { backgroundColor: colors.surface, marginTop: insets.top + 8 }]}>
              {(['Records', 'Settings'] as const).map(screen => {
                const label = t(screen === 'Records' ? 'menu.records' : 'menu.settings');
                return (
                  <Pressable
                    key={screen}
                    accessibilityRole="menuitem"
                    accessibilityLabel={label}
                    onPress={() => {
                      setOpen(false);
                      navigation.navigate(screen);
                    }}
                    style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surfaceVariant }]}>
                    <Text style={[styles.itemText, { color: colors.textPrimary }]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </Pressable>
        </Modal>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 4, height: 64 },
  title: { flex: 1, fontSize: 28, fontWeight: '600' },
  backdrop: { flex: 1, alignItems: 'flex-end' },
  menu: { minWidth: 180, borderRadius: 20, marginRight: 12, paddingVertical: 6, elevation: 8, overflow: 'hidden' },
  item: { paddingHorizontal: 22, paddingVertical: 14 },
  itemText: { fontSize: 17 },
});
