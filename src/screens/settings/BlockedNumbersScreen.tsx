import React, { useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { AddField } from '../../components/AddField';
import { IconButton } from '../../components/IconButton';
import { Notice } from '../../components/Notice';
import { useBlocking } from '../../hooks/UseBlocking';
import { useI18n } from '../../i18n';
import { formatPhone } from '../../native/CallControl';
import { DialerRole } from '../../native/DialerRole';
import { refreshBlockedNumbers, useBlockedNumbers } from '../../store/blockedNumbers';
import { useTheme } from '../../theme';

/** Boşluk, tire ve parantez yazılabilir; en az üç rakam gerekir. */
export function parseNumber(text: string): string | null {
  const number = text.replace(/[\s().\-/]/g, '');
  return /^\+?\d{3,15}$/.test(number) ? number : null;
}

/** Sistemin engelleme listesi: görme, numara ekleme ve silme. */
export function BlockedNumbersScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { status, numbers } = useBlockedNumbers();
  const { add, confirmUnblock } = useBlocking();
  const [text, setText] = useState('');

  const submit = async () => {
    const number = parseNumber(text);
    if (!number) {
      Alert.alert(t('blocked.invalid'));
      return;
    }
    if (await add(number)) {
      setText('');
    }
  };
  const makeDefault = () => {
    DialerRole.request()
      .then(refreshBlockedNumbers)
      .catch(() => undefined);
  };

  const empty = {
    loading: undefined,
    notDefault: <Notice text={t('blocked.notDefault')} action={t('onboarding.action')} onAction={makeDefault} />,
    error: <Notice text={t('blocked.error')} action={t('common.retry')} onAction={refreshBlockedNumbers} />,
    ready: <Notice text={t('blocked.empty')} />,
  }[status];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {status === 'ready' && (
        <AddField
          value={text}
          onChange={setText}
          placeholder={t('blocked.placeholder')}
          action={t('blocked.add')}
          onSubmit={submit}
          keyboardType="phone-pad"
          maxLength={30}
        />
      )}
      <FlatList
        data={numbers}
        keyExtractor={item => item.number}
        renderItem={({ item }) => (
          <View style={[styles.row, { backgroundColor: colors.surface }]}>
            <View style={styles.texts}>
              <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
                {item.name || formatPhone(item.number)}
              </Text>
              {item.name !== '' && <Text style={{ color: colors.textSecondary }}>{formatPhone(item.number)}</Text>}
            </View>
            <IconButton
              icon="ic_delete"
              label={`${t('blocked.remove')}, ${item.name || item.number}`}
              color={colors.textSecondary}
              onPress={() => confirmUnblock(item.number)}
            />
          </View>
        )}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 4 },
  list: { flexGrow: 1, paddingTop: 12, paddingBottom: 24 },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8 },
  texts: { flex: 1, gap: 2 },
  title: { fontSize: 17 },
});
