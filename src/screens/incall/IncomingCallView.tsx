import React, { useCallback, useState } from 'react';
import { Image, Pressable, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon } from '../../components/Icon';
import { useCallerInfo } from '../../hooks/UseCallerInfo';
import { dayHeader, formatDuration, formatTime, useI18n } from '../../i18n';
import { CallControl, CallInfo, formatPhone } from '../../native/CallControl';
import { incomingColors } from '../../theme/colors';
import { RejectWithMessage } from './RejectWithMessage';
import { SwipeToAnswer } from './SwipeToAnswer';
import { simName } from './callState';

/** Tek başına çalan aramanın tam ekranı. Görüşme sürerken gelen ikinci arama IncomingActions'tadır. */
export function IncomingCallView({ call }: { call: CallInfo }) {
  const { t, lang } = useI18n();
  const { photo, label, lastCall, note } = useCallerInfo(call.number);
  // Kısa ekranda düğmelere yer kalsın.
  const tight = useWindowDimensions().height < 720;
  const [messaging, setMessaging] = useState(false);
  const closeMessages = useCallback(() => setMessaging(false), []);

  const lastDate = lastCall && new Date(lastCall.date);
  const labels = { today: t('common.today'), yesterday: t('common.yesterday') };

  return (
    <View style={styles.background}>
      <StatusBar barStyle="light-content" />
      <SafeAreaView style={styles.screen}>
        <View style={[styles.caller, tight && styles.callerTight]}>
          <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>
            {call.name || formatPhone(call.number) || t('incall.unknown')}
          </Text>
          {call.name !== '' && (
            <Text style={styles.number}>{[label, formatPhone(call.number)].filter(Boolean).join(' · ')}</Text>
          )}
          {call.simSlot > 0 && (
            <View style={styles.sim}>
              <Text style={styles.simText} numberOfLines={1}>
                {simName(call)}
              </Text>
            </View>
          )}
          {/* Mesaj yazarken klavyeye yer kalsın. */}
          {!messaging && (
            <>
              <View style={[styles.avatar, tight && styles.avatarTight]}>
                {photo ? (
                  <Image source={{ uri: photo }} style={styles.photo} />
                ) : (
                  <Icon name="ic_person" color={incomingColors.icon} size={tight ? 60 : 92} />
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
            <SwipeToAnswer onAnswer={() => CallControl.answer(call.id)} onDecline={() => CallControl.reject(call.id)} />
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
  callerTight: { paddingTop: 20 },
  avatarTight: { width: 88, height: 88, marginTop: 12 },
  name: { fontSize: 36, fontWeight: '600', color: incomingColors.text },
  number: { fontSize: 16, color: incomingColors.text },
  sim: {
    maxWidth: '100%',
    borderRadius: 16,
    marginTop: 4,
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: incomingColors.button,
  },
  simText: { fontSize: 15, fontWeight: '600', color: incomingColors.icon },
  avatar: {
    width: 136,
    height: 136,
    borderRadius: 68,
    marginTop: 28,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: incomingColors.avatar,
  },
  photo: { width: '100%', height: '100%', borderRadius: 68 },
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
  actions: { gap: 28, paddingBottom: 40 },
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
