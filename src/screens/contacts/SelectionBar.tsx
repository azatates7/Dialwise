import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FEATURES } from '../../app/features';
import type { RootStackParamList } from '../../app/navigation';
import { IconButton } from '../../components/IconButton';
import { useContactChanges } from '../../hooks/UseContactChanges';
import { useI18n } from '../../i18n';
import type { Contact } from '../../native/Contacts';
import { Toast } from '../../native/Toast';
import { Transfer } from '../../native/Transfer';
import { useTheme } from '../../theme';

/** Kişi seçilirken başlığın yerini alır: kaç kişi seçildiği ve onlarla yapılabilecekler. */
export function SelectionBar({ selected, onClose }: { selected: readonly Contact[]; onClose: () => void }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { remove, merge } = useContactChanges();
  const ids = selected.map(c => c.id);
  const share = () => {
    Transfer.shareCards(ids)
      .then(onClose)
      .catch(() => Toast.show(t('share.failed'), Toast.SHORT));
  };
  const openGroups = () => {
    onClose();
    navigation.navigate('ContactGroups', { ids });
  };
  return (
    <View style={[styles.bar, { marginTop: insets.top }]}>
      <IconButton icon="ic_close" label={t('common.close')} color={colors.textPrimary} onPress={onClose} />
      <Text
        accessibilityRole="header"
        accessibilityLiveRegion="polite"
        style={[styles.title, { color: colors.textPrimary }]}
        numberOfLines={1}
      >
        {t('contacts.selected', { count: selected.length })}
      </Text>
      {FEATURES.contactTools && selected.length > 1 && (
        <IconButton
          icon="ic_merge"
          label={t('contacts.merge')}
          color={colors.textPrimary}
          onPress={() => merge(selected, onClose)}
        />
      )}
      {FEATURES.contactTools && (
        <IconButton icon="ic_group" label={t('menu.groups')} color={colors.textPrimary} onPress={openGroups} />
      )}
      <IconButton icon="ic_share" label={t('share.title')} color={colors.textPrimary} onPress={share} />
      <IconButton
        icon="ic_delete"
        label={t('records.delete')}
        color={colors.callRed}
        onPress={() => remove(selected, onClose)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', height: 64, paddingHorizontal: 4 },
  title: { flex: 1, fontSize: 20, fontWeight: '600', paddingLeft: 4 },
});
