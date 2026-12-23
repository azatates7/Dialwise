import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, IconName } from '../../components/Icon';
import { useActiveCalls } from '../../hooks/UseActiveCalls';
import { useMicrophonePermission } from '../../hooks/UseMicrophonePermission';
import { useRecordingCall } from '../../hooks/UseRecordingCall';
import { useI18n } from '../../i18n';
import { AudioState, CallControl, CallInfo, formatPhone, PhoneAccount } from '../../native/CallControl';
import { Recordings } from '../../native/Recordings';
import { useTheme } from '../../theme';
import { DtmfPad } from './DtmfPad';
import { fallbackRoute, formatTimer, isEnding, pickCalls, statusKey } from './callState';

/** Görüşme ekranı (InCallActivity). */
export function InCallScreen() {
  const { colors } = useTheme();
  const { calls, audio } = useActiveCalls();
  const { primary, other } = pickCalls(calls);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* key: çağrı değişince tuş takımı gibi ekran durumu sıfırlanır. */}
      {primary && <CallView key={primary.id} call={primary} other={other} audio={audio} />}
    </SafeAreaView>
  );
}

function CallView({ call, other, audio }: { call: CallInfo; other?: CallInfo; audio: AudioState }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [padOpen, setPadOpen] = useState(false);
  const [digits, setDigits] = useState('');
  const recordingId = useRecordingCall();
  const status = statusKey(call);

  const nameOf = (c: CallInfo) => c.name || formatPhone(c.number) || t('incall.unknown');

  return (
    <>
      <View style={styles.header}>
        {other && (
          <Text style={[styles.other, { color: colors.textSecondary }]}>
            {t('incall.otherCall', { number: nameOf(other) })}
          </Text>
        )}
        <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
          {nameOf(call)}
        </Text>
        {call.name !== '' && (
          <Text style={[styles.other, { color: colors.textSecondary }]}>{formatPhone(call.number)}</Text>
        )}
        {status ? (
          <Text style={[styles.status, { color: colors.textSecondary }]}>{t(status)}</Text>
        ) : (
          <CallTimer connectTime={call.connectTime} />
        )}
        {recordingId !== null && (
          <Text style={[styles.recording, { color: colors.callRed }]} accessibilityLabel={t('incall.recording')}>
            ● REC
          </Text>
        )}
        {padOpen && (
          <Text style={[styles.digits, { color: colors.textPrimary }]} numberOfLines={1} ellipsizeMode="head">
            {digits}
          </Text>
        )}
      </View>

      {call.state === 'ringing' && <IncomingActions callId={call.id} />}
      {call.state === 'select_account' && <SimChooser callId={call.id} />}
      {call.state !== 'ringing' && call.state !== 'select_account' && (
        <View style={styles.bottom}>
          {/* Tuş takımı ve ızgara birlikte küçük ekranlara sığmaz: takım açıkken ızgara gizlenir. */}
          {padOpen ? (
            <>
              <DtmfPad callId={call.id} onDigit={d => setDigits(prev => prev + d)} />
              <View style={styles.padActions}>
                <SpeakerButton call={call} audio={audio} />
                <EndButton call={call} />
                <ControlButton
                  icon="ic_dialpad"
                  label={t('incall.hideKeypad')}
                  selected
                  disabled={false}
                  onPress={() => setPadOpen(false)}
                />
              </View>
            </>
          ) : (
            <>
              <CallControls call={call} audio={audio} recordingId={recordingId} onOpenPad={() => setPadOpen(true)} />
              <EndButton call={call} />
            </>
          )}
        </View>
      )}
    </>
  );
}

function CallTimer({ connectTime }: { connectTime: number }) {
  const { colors } = useTheme();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const seconds = connectTime > 0 ? (now - connectTime) / 1000 : 0;
  return <Text style={[styles.status, styles.timer, { color: colors.textSecondary }]}>{formatTimer(seconds)}</Text>;
}

type AudioProps = { call: CallInfo; audio: AudioState };

function toggleRoute(audio: AudioState, route: 'speaker' | 'bluetooth') {
  CallControl.setAudioRoute(audio.route === route ? fallbackRoute(audio.supportedRoutes) : route);
}

function SpeakerButton({ call, audio }: AudioProps) {
  const { t } = useI18n();
  return (
    <ControlButton
      icon="ic_speaker"
      label={t('incall.speaker')}
      selected={audio.route === 'speaker'}
      disabled={isEnding(call)}
      onPress={() => toggleRoute(audio, 'speaker')}
    />
  );
}

/** Kaydı açar veya kapatır. Hata olursa native taraf bildirim gösterir; arama etkilenmez. */
async function toggleRecording(callId: string, recording: boolean, askMicrophone: () => Promise<boolean>) {
  if (recording) {
    Recordings.stop(callId);
  } else if (await askMicrophone()) {
    await Recordings.start(callId);
  }
}

type CallControlsProps = AudioProps & { recordingId: string | null; onOpenPad: () => void };

function CallControls({ call, audio, recordingId, onOpenPad }: CallControlsProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const ending = isEnding(call);
  const held = call.state === 'holding';
  const connected = call.state === 'active' || held;
  const recording = recordingId === call.id;
  const askMicrophone = useMicrophonePermission();

  return (
    <View style={[styles.controls, { backgroundColor: colors.surface }]}>
      <SpeakerButton call={call} audio={audio} />
      <ControlButton
        icon="ic_mic_off"
        label={t('incall.mute')}
        selected={audio.muted}
        disabled={ending}
        onPress={() => CallControl.setMuted(!audio.muted)}
      />
      <ControlButton
        icon="ic_dialpad"
        label={t('incall.keypad')}
        selected={false}
        disabled={ending}
        onPress={onOpenPad}
      />
      <ControlButton
        icon="ic_pause"
        label={t('incall.hold')}
        selected={held}
        disabled={!connected || !call.canHold}
        onPress={() => CallControl.hold(call.id, !held)}
      />
      <ControlButton
        icon="ic_record"
        label={t('incall.record')}
        selected={recording}
        // Aynı anda tek kayıt yapılır: diğer arama kaydediliyorsa bu buton kapalıdır.
        disabled={!connected || (recordingId !== null && !recording)}
        onPress={() => toggleRecording(call.id, recording, askMicrophone).catch(() => undefined)}
      />
      {audio.supportedRoutes.includes('bluetooth') && (
        <ControlButton
          icon="ic_bluetooth"
          label={t('incall.bluetooth')}
          selected={audio.route === 'bluetooth'}
          disabled={ending}
          onPress={() => toggleRoute(audio, 'bluetooth')}
        />
      )}
    </View>
  );
}

type ControlButtonProps = {
  icon: IconName;
  label: string;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
};

function ControlButton({ icon, label, selected, disabled, onPress }: ControlButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.control, pressed && styles.pressed, disabled && styles.disabled]}>
      <View style={[styles.controlIcon, selected && { backgroundColor: colors.accent }]}>
        <Icon name={icon} color={selected ? colors.onAccent : colors.textPrimary} />
      </View>
      <Text style={[styles.controlLabel, { color: colors.textPrimary }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

type RoundButtonProps = { icon: IconName; color: string; label: string; disabled?: boolean; onPress: () => void };

function RoundButton({ icon, color, label, disabled, onPress }: RoundButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { backgroundColor: color },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Icon name={icon} color={colors.onAccent} size={34} />
    </Pressable>
  );
}

function EndButton({ call }: { call: CallInfo }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={styles.end}>
      <RoundButton
        icon="ic_call_end"
        color={colors.callRed}
        label={t('incall.end')}
        disabled={isEnding(call)}
        onPress={() => CallControl.hangup(call.id)}
      />
    </View>
  );
}

function IncomingActions({ callId }: { callId: string }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const label = [styles.controlLabel, { color: colors.textPrimary }];
  return (
    <View style={styles.incoming}>
      <View style={styles.incomingItem}>
        <RoundButton
          icon="ic_call"
          color={colors.callGreen}
          label={t('incall.answer')}
          onPress={() => CallControl.answer(callId)}
        />
        <Text style={label}>{t('incall.answer')}</Text>
      </View>
      <View style={styles.incomingItem}>
        <RoundButton
          icon="ic_call_end"
          color={colors.callRed}
          label={t('incall.decline')}
          onPress={() => CallControl.reject(callId)}
        />
        <Text style={label}>{t('incall.decline')}</Text>
      </View>
    </View>
  );
}

/** Varsayılan SIM yoksa sistem çağrıyı 'select_account' durumunda bekletir; seçim yapılmadan arama başlamaz. */
function SimChooser({ callId }: { callId: string }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [accounts, setAccounts] = useState<PhoneAccount[]>([]);

  useEffect(() => {
    CallControl.getPhoneAccounts()
      .then(setAccounts)
      .catch(() => undefined);
  }, []);

  return (
    <View style={styles.bottom}>
      {accounts.map(account => (
        <Pressable
          key={account.id}
          accessibilityRole="button"
          onPress={() => CallControl.selectPhoneAccount(callId, account.id)}
          style={({ pressed }) => [styles.sim, { backgroundColor: colors.surface }, pressed && styles.pressed]}>
          <Text style={[styles.simLabel, { color: colors.textPrimary }]}>{account.label}</Text>
        </Pressable>
      ))}
      <View style={styles.end}>
        <RoundButton
          icon="ic_call_end"
          color={colors.callRed}
          label={t('common.cancel')}
          onPress={() => CallControl.hangup(callId)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: 20 },
  header: { flex: 1, alignItems: 'center', paddingTop: 56, gap: 8 },
  other: { fontSize: 14 },
  name: { fontSize: 34, fontWeight: '600' },
  status: { fontSize: 18 },
  timer: { fontVariant: ['tabular-nums'] },
  recording: { fontSize: 14, fontWeight: '600' },
  digits: { fontSize: 28, marginTop: 8 },
  bottom: { gap: 16, paddingBottom: 32 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 28, paddingVertical: 12 },
  control: { width: '33.33%', alignItems: 'center', gap: 4, paddingVertical: 10 },
  controlIcon: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  controlLabel: { fontSize: 14 },
  round: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  padActions: { flexDirection: 'row', alignItems: 'center' },
  end: { flexGrow: 1, alignItems: 'center', paddingTop: 8 },
  incoming: { flexDirection: 'row', justifyContent: 'space-around', paddingBottom: 72 },
  incomingItem: { alignItems: 'center', gap: 10 },
  sim: { borderRadius: 20, paddingVertical: 18, paddingHorizontal: 20 },
  simLabel: { fontSize: 18 },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.35 },
});
