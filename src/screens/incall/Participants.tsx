import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Avatar } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { useCallerInfo } from '../../hooks/UseCallerInfo';
import { useI18n } from '../../i18n';
import { CallControl, CallInfo } from '../../native/CallControl';
import { useTheme } from '../../theme';
import { endCall } from './endCall';

type ParticipantsProps = { calls: CallInfo[]; nameOf: (call: CallInfo) => string };

/** Birleştirilmiş görüşmedeki kişiler. Düğmeler yalnızca operatör izin veriyorsa görünür. */
export function Participants({ calls, nameOf }: ParticipantsProps) {
  const { colors } = useTheme();
  return (
    <ScrollView style={[styles.list, { backgroundColor: colors.surface }]}>
      {calls.map(call => (
        <Participant key={call.id} call={call} name={nameOf(call)} />
      ))}
    </ScrollView>
  );
}

function Participant({ call, name }: { call: CallInfo; name: string }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { photo, label } = useCallerInfo(call.number);
  return (
    <View style={styles.row}>
      <Avatar name={call.name} photo={photo} size={44} />
      <View style={styles.text}>
        <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
          {name}
        </Text>
        {label !== '' && <Text style={{ color: colors.textSecondary }}>{label}</Text>}
      </View>
      {call.canSplit && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('incall.privateWith', { name })}
          onPress={() => CallControl.split(call.id)}
          style={({ pressed }) => [styles.split, { backgroundColor: colors.surfaceVariant }, pressed && styles.pressed]}
        >
          <Text style={[styles.splitText, { color: colors.textPrimary }]}>{t('incall.private')}</Text>
        </Pressable>
      )}
      {call.canDrop && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('incall.drop', { name })}
          onPress={() => endCall(call.id)}
          style={({ pressed }) => [styles.drop, { backgroundColor: colors.callRed }, pressed && styles.pressed]}
        >
          <Icon name="ic_call_end" color={colors.onAccent} size={22} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { alignSelf: 'stretch', flexGrow: 0, flexShrink: 1, borderRadius: 24, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64, paddingLeft: 16, paddingRight: 12 },
  text: { flex: 1 },
  name: { fontSize: 17 },
  split: { minHeight: 48, justifyContent: 'center', borderRadius: 24, paddingHorizontal: 16 },
  splitText: { fontSize: 14, fontWeight: '600' },
  drop: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
