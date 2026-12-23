import React, { useCallback, useState } from 'react';
import { Image, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { RoundButton } from '../../components/RoundButton';
import { useCallerInfo } from '../../hooks/UseCallerInfo';
import { dayHeader, formatDuration, formatTime, useI18n } from '../../i18n';
import { CallControl, CallInfo, formatPhone } from '../../native/CallControl';
import { incomingColors } from '../../theme/colors';
import { RejectWithMessage } from './RejectWithMessage';

/** Tek başına çalan aramanın tam ekranı. Görüşme sürerken gelen ikinci arama IncomingActions'tadır. */
export function IncomingCallView({ call }: { call: CallInfo }) {
  const { t, lang } = useI18n();
  const { photo, label, lastCall, note } = useCallerInfo(call.number);
  const [messaging, setMessaging] = useState(false);
  const closeMessages = useCallback(() => setMessaging(false), []);

  const lastDate = lastCall && new Date(lastCall.date);
  const labels = { today: t('common.today'), yesterday: t('common.yesterday') };

  return (
    <View style={styles.background}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.screen}>
        <View style={styles.caller}>
          <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
            {call.name || formatPhone(call.number) || t('incall.unknown')}
          </Text>
          {call.name !== '' && (
            <Text style={styles.number}>{[label, formatPhone(call.number)].filter(Boolean).join(' · ')}</Text>
          )}
          {/* Mesaj yazarken klavyeye yer kalsın. */}
          {!messaging && (
            <>
              <View style={styles.avatar}>
                {photo ? (
                  <Image source={{ uri: photo }} style={styles.photo} />
                ) : (
                  <Icon name="ic_person" color={incomingColors.icon} size={92} />
                )}
              </View>
              <Text style={styles.status}>{t('incall.calling')}</Text>
              {(lastDate || note !== '') && (
                <View style={styles.info}>
                  {lastDate && (
                    <Text style={styles.infoText}>
                      {t('incall.lastCall', {
                        when: `${dayHeader(lastDate, new Date(), lang, labels)} ${formatTime(lastDate, lang)}`,
                        duration: formatDuration(lastCall.duration, lang),
                      })}
                    </Text>
                  )}
                  {note !== '' && (
                    <Text style={styles.infoText} numberOfLines={2}>
                      {t('incall.note', { note })}
                    </Text>
                  )}
                </View>
              )}
            </>
          )}
        </View>
        {messaging ? (
          <RejectWithMessage callId={call.id} onClose={closeMessages} />
        ) : (
          <View style={styles.actions}>
            <View style={styles.buttons}>
              <RoundButton
                icon="ic_call"
                color={incomingColors.button}
                iconColor={incomingColors.answer}
                label={t('incall.answer')}
                onPress={() => CallControl.answer(call.id)}
              />
              <RoundButton
                icon="ic_call_end"
                color={incomingColors.button}
                iconColor={incomingColors.decline}
                label={t('incall.decline')}
                onPress={() => CallControl.reject(call.id)}
              />
            </View>
            {call.canText && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('incall.sendMessage')}
                onPress={() => setMessaging(true)}
                style={({ pressed }) => [styles.message, pressed && styles.pressed]}
              >
                <Text style={styles.messageText}>{t('incall.sendMessage')}</Text>
              </Pressable>
            )}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: incomingColors.bottom,
    experimental_backgroundImage: `linear-gradient(to bottom, ${incomingColors.top}, ${incomingColors.bottom})`,
  },
  screen: { flex: 1, paddingHorizontal: 20 },
  caller: { flex: 1, alignItems: 'center', paddingTop: 56, gap: 8 },
  name: { fontSize: 36, fontWeight: '600', color: incomingColors.text },
  number: { fontSize: 16, color: incomingColors.text },
  avatar: {
    width: 136,
    height: 136,
    borderRadius: 68,
    marginTop: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: incomingColors.avatar,
  },
  photo: { width: 136, height: 136, borderRadius: 68 },
  status: { fontSize: 20, letterSpacing: 2, marginTop: 20, color: incomingColors.text },
  info: {
    alignSelf: 'stretch',
    gap: 6,
    borderRadius: 22,
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: incomingColors.pill,
  },
  infoText: { fontSize: 15, color: incomingColors.text },
  actions: { gap: 40, paddingBottom: 40 },
  buttons: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 32 },
  message: {
    alignSelf: 'center',
    minHeight: 48,
    justifyContent: 'center',
    borderRadius: 24,
    paddingHorizontal: 28,
    backgroundColor: incomingColors.pill,
  },
  messageText: { fontSize: 16, fontWeight: '600', color: incomingColors.text },
  pressed: { opacity: 0.6 },
});
