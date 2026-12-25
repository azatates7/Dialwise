import React from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ContactPicker } from '../components/ContactPicker';
import { IconButton } from '../components/IconButton';
import { pickNumber, SimPickerHost } from '../components/SimPicker';
import { I18nProvider, useI18n } from '../i18n';
import { ContactEditor } from '../native/ContactEditor';
import { useTheme } from '../theme';

/** PickContactActivity'nin kök bileşeni ("PickContact"): başka bir uygulama kişi veya numara istedi. */
export function PickContactRoot({ phone = false }: { phone?: boolean }) {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <PickContact phone={phone} />
        <SimPickerHost />
      </I18nProvider>
    </SafeAreaProvider>
  );
}

function PickContact({ phone }: { phone: boolean }) {
  const { dark, colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const pick = async (id: number, numbers: string[]) => {
    if (!phone) {
      ContactEditor.finishPick(id, '');
      return;
    }
    const number = numbers.length > 1 ? await pickNumber(numbers) : numbers[0];
    if (number) {
      ContactEditor.finishPick(id, number);
    }
  };
  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <View style={styles.header}>
        <IconButton
          icon="ic_close"
          label={t('common.close')}
          color={colors.textPrimary}
          onPress={() => ContactEditor.finishPick(0, '')}
        />
        <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>
          {t('contacts.pick')}
        </Text>
      </View>
      <ContactPicker phonesOnly={phone} onPick={({ id }, numbers) => pick(id, numbers)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 60, paddingHorizontal: 6 },
  title: { fontSize: 21, fontWeight: '600' },
});
