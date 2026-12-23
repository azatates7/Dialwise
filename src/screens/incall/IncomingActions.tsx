import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, IconName } from '../../components/Icon';
import { useI18n } from '../../i18n';
import { CallControl, CallInfo } from '../../native/CallControl';
import { useTheme } from '../../theme';
import { RejectWithMessage } from './RejectWithMessage';

type Props = {
  call: CallInfo;
  /** Süren görüşme. */
  other: CallInfo;
  otherName: string;
  /** Başka bekleyen çağrı yoksa süren görüşme beklemeye alınabilir. */
  canHoldOther: boolean;
};

/** Görüşme sürerken çalan ikinci aramanın düğmeleri. Cevaplamanın süren görüşmeye ne yapacağı açıkça seçilir. */
export function IncomingActions({ call, other, otherName, canHoldOther }: Props) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [messaging, setMessaging] = useState(false);
  const closeMessages = useCallback(() => setMessaging(false), []);
  const answer = () => CallControl.answer(call.id);
  const reject = () => CallControl.reject(call.id);

  if (messaging) {
    return <RejectWithMessage callId={call.id} onClose={closeMessages} />;
  }

  const withMessage = call.canText && (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('reject.action')}
      onPress={() => setMessaging(true)}
      style={({ pressed }) => [styles.message, pressed && styles.pressed]}
    >
      <Icon name="ic_message" color={colors.accent} size={22} />
      <Text style={[styles.messageText, { color: colors.textPrimary }]}>{t('reject.action')}</Text>
    </Pressable>
  );

  // Zaten bekletilen aramanın yanına ikinci bir arama gelirse o beklemede kalır; bitirilecek görüşme yoktur.
  const onHold = other.state === 'holding';
  return (
    <View style={styles.wide}>
      {onHold && canHoldOther ? (
        <WideButton icon="ic_call" color={colors.callGreen} title={t('incall.answer')} onPress={answer} />
      ) : (
        <>
          {canHoldOther && other.canHold && (
            <WideButton
              icon="ic_pause"
              color={colors.callGreen}
              title={t('incall.holdAnswer')}
              detail={t('incall.holdAnswerDetail', { name: otherName })}
              onPress={answer}
            />
          )}
          <WideButton
            icon="ic_call"
            color={colors.surfaceVariant}
            title={t('incall.hangUpAnswer')}
            detail={t('incall.hangUpAnswerDetail', { name: otherName })}
            onPress={() => CallControl.endAndAnswer(call.id)}
          />
        </>
      )}
      <WideButton
        icon="ic_call_end"
        color={colors.callRed}
        title={t('incall.decline')}
        detail={onHold ? undefined : t('incall.declineDetail', { name: otherName })}
        onPress={reject}
      />
      {withMessage}
    </View>
  );
}

type WideButtonProps = { icon: IconName; color: string; title: string; detail?: string; onPress: () => void };

function WideButton({ icon, color, title, detail, onPress }: WideButtonProps) {
  const { colors } = useTheme();
  const text = color === colors.surfaceVariant ? colors.textPrimary : colors.onAccent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={detail}
      onPress={onPress}
      style={({ pressed }) => [styles.wideButton, { backgroundColor: color }, pressed && styles.pressed]}
    >
      <Icon name={icon} color={text} size={24} />
      <View style={styles.wideTexts}>
        <Text style={[styles.wideTitle, { color: text }]}>{title}</Text>
        {detail && (
          <Text style={{ color: text }} numberOfLines={1}>
            {detail}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  message: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 20,
  },
  messageText: { fontSize: 16 },
  wide: { gap: 12, paddingBottom: 28 },
  wideButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 72,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  wideTexts: { flex: 1, gap: 2 },
  wideTitle: { fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
