import React, { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FEATURES } from '../app/features';
import type { RootStackParamList } from '../app/navigation';
import { useI18n } from '../i18n';
import { useTheme } from '../theme';
import type { IconName } from './Icon';
import { IconButton } from './IconButton';

type HeaderProps = {
  title: string;
  action?: { icon: IconName; label: string; color?: string; onPress: () => void };
  /** ⋮ menüsünün başına eklenen sayfalar. */
  menu?: readonly MenuScreen[];
};

/** Sekmelerin ortak başlığı: solda büyük başlık, sağda sekmenin işlemi (varsa) ve ⋮ menüsü. */
export function Header({ title, action, menu = [] }: HeaderProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { marginTop: insets.top }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
        {title}
      </Text>
      {action && (
        <IconButton
          icon={action.icon}
          label={action.label}
          color={action.color ?? colors.textPrimary}
          onPress={action.onPress}
        />
      )}
      <OverflowMenu extra={menu} />
    </View>
  );
}

const MENU = {
  Groups: 'menu.groups',
  Duplicates: 'menu.duplicates',
  Records: 'menu.records',
  Notes: 'menu.notes',
  Settings: 'menu.settings',
} as const;
type MenuScreen = keyof typeof MENU;

const PAGES: readonly MenuScreen[] = FEATURES.calls ? ['Records', 'Notes', 'Settings'] : ['Notes', 'Settings'];

/** ⋮ menüsü: Kayıtlar, Notlarım ve Ayarlar. */
function OverflowMenu({ extra }: { extra: readonly MenuScreen[] }) {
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
              {[...extra, ...PAGES].map(screen => {
                const label = t(MENU[screen]);
                return (
                  <Pressable
                    key={screen}
                    accessibilityRole="menuitem"
                    accessibilityLabel={label}
                    onPress={() => {
                      setOpen(false);
                      navigation.navigate(screen);
                    }}
                    style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.surfaceVariant }]}
                  >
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

/** elevation'ın iPhone karşılığı. Gölge kırpılmasın diye orada taşan içerik gizlenmez. */
const IOS_SHADOW = Platform.select({
  ios: { shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  default: { overflow: 'hidden' as const },
});

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 4, height: 64 },
  title: { flex: 1, fontSize: 28, fontWeight: '600' },
  backdrop: { flex: 1, alignItems: 'flex-end' },
  menu: { minWidth: 180, borderRadius: 20, marginRight: 12, paddingVertical: 6, elevation: 8, ...IOS_SHADOW },
  item: { paddingHorizontal: 22, paddingVertical: 14 },
  itemText: { fontSize: 17 },
});
