import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../components/Avatar';
import { Icon, IconName } from '../../components/Icon';
import { useActiveCalls } from '../../hooks/UseActiveCalls';
import { useCallerInfo } from '../../hooks/UseCallerInfo';
import { useI18n } from '../../i18n';
import { AudioState, CallControl, CallInfo, formatPhone, PhoneAccount } from '../../native/CallControl';
import { Toast } from '../../native/Toast';
import { useSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { RoundButton } from '../../components/RoundButton';
import { DtmfPad } from './DtmfPad';
import { IncomingActions } from './IncomingActions';
import { IncomingCallView } from './IncomingCallView';
import { Participants } from './Participants';
import { PostDialPrompt } from './PostDialPrompt';
import { RedialView } from './RedialView';
import { fallbackRoute, formatTimer, isEnding, pickCalls, statusKey, topCalls } from './callState';
import { endCall } from './endCall';

/** Görüşme ekranı (InCallActivity). */
export function InCallScreen() {
  const { colors } = useTheme();
  const { calls, audio, redial } = useActiveCalls();
  const { primary, other } = pickCalls(calls);
  const others = topCalls(calls).filter(c => c !== primary && !isEnding(c));

  if (primary?.state === 'ringing' && !other) {
    return <IncomingCallView key={primary.id} call={primary} />;
  }
  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* key: çağrı değişince tuş takımı gibi ekran durumu sıfırlanır. */}
      {primary && (
        <CallView
          key={primary.id}
          call={primary}
          participants={calls.filter(c => c.parentId === primary.id && !isEnding(c))}
          other={other}
          otherCount={others.length}
          audio={audio}
        />
      )}
      {!primary && redial && <RedialView redial={redial} />}
    </SafeAreaView>
  );
}

type CallViewProps = {
  call: CallInfo;
  /** Birleştirilmiş görüşmedeki kişiler. */
  participants: CallInfo[];
  other?: CallInfo;
  otherCount: number;
  audio: AudioState;
};

function CallView({ call, participants, other, otherCount, audio }: CallViewProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [padOpen, setPadOpen] = useState(false);
  const [digits, setDigits] = useState('');
  const status = other && call.state === 'ringing' ? 'incall.secondIncoming' : statusKey(call);

  const { height } = useWindowDimensions();
  const info = useCallerInfo(call.number);
  // Tuş takımı veya ikinci aramanın düğmeleri açıkken resim ve nota yer kalmaz.
  const compact = padOpen || call.state === 'ringing';
  // Bekleyen arama şeridi veya not varken alttaki düğmelere yer kalsın.
  const tight = other !== undefined || (info.note !== '' && height < 840) || height < 700;
  const avatarSize = other ? 64 : tight ? 84 : 120;
  const line = [
    ...(call.name !== '' ? [info.label || formatPhone(call.number)].filter(Boolean) : []),
    ...(call.simSlot > 0 ? [`SIM ${call.simSlot}`] : []),
  ].join(' · ');

  const nameOf = (c: CallInfo) =>
    c.name || formatPhone(c.number) || t(c.conference ? 'incall.conference' : 'incall.unknown');

  return (
    <>
      {other && <OtherCall call={other} name={nameOf(other)} canSwap={call.state === 'active'} />}
      <View style={[styles.header, tight && styles.headerTight, padOpen && styles.headerCompact]}>
        {!compact && participants.length === 0 && <Avatar name={call.name} photo={info.photo} size={avatarSize} />}
        <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
          {nameOf(call)}
        </Text>
        {line !== '' && <Text style={[styles.line, { color: colors.textSecondary }]}>{line}</Text>}
        {compact && participants.length > 0 && (
          <Text style={[styles.participants, { color: colors.textSecondary }]} numberOfLines={3}>
            {participants.map(nameOf).join(', ')}
          </Text>
        )}
        {status ? (
          <Text style={[styles.status, { color: colors.textSecondary }]}>{t(status)}</Text>
        ) : (
          <CallTimer connectTime={call.connectTime} />
        )}
        {call.postDial !== '' && <PostDialPrompt call={call} />}
        {!compact && participants.length > 0 && <Participants calls={participants} nameOf={nameOf} />}
        {!compact && info.note !== '' && (
          <View style={[styles.note, { backgroundColor: colors.surface }]}>
            <Text style={{ color: colors.textSecondary }}>{t('incall.noteTitle')}</Text>
            <Text style={[styles.noteText, { color: colors.textPrimary }]} numberOfLines={2}>
              {info.note}
            </Text>
          </View>
        )}
        {padOpen && (
          <Text style={[styles.digits, { color: colors.textPrimary }]} numberOfLines={1} ellipsizeMode="head">
            {digits}
          </Text>
        )}
      </View>

      {call.state === 'ringing' && other && (
        <IncomingActions call={call} other={other} otherName={nameOf(other)} canHoldOther={otherCount === 1} />
      )}
      {call.state === 'select_account' && <SimChooser callId={call.id} />}
      {call.state !== 'ringing' && call.state !== 'select_account' && (
        <View style={styles.bottom}>
          {/* Tuş takımı ve ızgara birlikte küçük ekranlara sığmaz: takım açıkken ızgara gizlenir. */}
          {padOpen ? (
            <>
              <DtmfPad callId={call.id} onDigit={d => setDigits(prev => prev + d)} />
              <View style={styles.padActions}>
                <SpeakerButton call={call} audio={audio} />
                <ControlButton
                  icon="ic_dialpad"
                  label={t('incall.hideKeypad')}
                  selected
                  disabled={false}
                  onPress={() => setPadOpen(false)}
                />
              </View>
              <EndButton call={call} />
            </>
          ) : (
            <>
              <CallControls call={call} audio={audio} other={other} onOpenPad={() => setPadOpen(true)} />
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
  return (
    <View style={[styles.timer, { backgroundColor: colors.greenSoft }]}>
      <Text style={[styles.timerText, { color: colors.onGreenSoft }]}>{formatTimer(seconds)}</Text>
    </View>
  );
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

type CallControlsProps = AudioProps & { other?: CallInfo; onOpenPad: () => void };

function CallControls({ call, audio, other, onOpenPad }: CallControlsProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const ending = isEnding(call);
  const held = call.state === 'holding';
  const connected = call.state === 'active' || held;
  const { avoidBluetooth } = useSettings();
  const bluetoothReady = audio.supportedRoutes.includes('bluetooth');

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
      {/* Hat en çok iki çağrı taşır: ikincisi varken eklemenin yerini birleştirme alır. */}
      {other ? (
        <ControlButton
          icon="ic_merge"
          label={t('incall.merge')}
          selected={false}
          disabled={call.state !== 'active' || other.state !== 'holding' || !call.canMerge}
          onPress={() => CallControl.merge(call.id)}
        />
      ) : (
        <ControlButton
          icon="ic_add"
          label={t('incall.addCall')}
          selected={false}
          disabled={!connected || !call.canHold}
          onPress={CallControl.addCall}
        />
      )}
      {(bluetoothReady || !avoidBluetooth) && (
        <ControlButton
          icon="ic_bluetooth"
          label={t('incall.bluetooth')}
          selected={audio.route === 'bluetooth'}
          disabled={ending}
          onPress={() =>
            bluetoothReady ? toggleRoute(audio, 'bluetooth') : Toast.show(t('incall.noBluetooth'), Toast.SHORT)
          }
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

/** Açık olan (hoparlör, Bluetooth, sessiz, beklet) yeşil görünür. */
function ControlButton({ icon, label, selected, disabled, onPress }: ControlButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.control, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <View style={[styles.controlIcon, { backgroundColor: selected ? colors.callGreen : colors.surfaceVariant }]}>
        <Icon name={icon} color={selected ? colors.onAccent : colors.textPrimary} />
      </View>
      <Text style={[styles.controlLabel, { color: colors.textPrimary }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** Tek dokunuşla kapatır. */
function EndButton({ call }: { call: CallInfo }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const disabled = isEnding(call);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('incall.end')}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => endCall(call.id)}
      style={({ pressed }) => [
        styles.endCall,
        { backgroundColor: colors.callRed },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon name="ic_call_end" color={colors.onAccent} size={36} />
    </Pressable>
  );
}

/** Arkadaki çağrı. Bekliyorsa "Geç" ona döner; sistem şu ankini beklemeye alır. */
function OtherCall({ call, name, canSwap }: { call: CallInfo; name: string; canSwap: boolean }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const held = call.state === 'holding';
  return (
    <View style={[styles.otherCall, { backgroundColor: colors.surface }]}>
      <Icon name={held ? 'ic_pause' : 'ic_call'} color={colors.textSecondary} size={20} />
      <Text style={[styles.otherName, { color: colors.textPrimary }]} numberOfLines={1}>
        {t(held ? 'incall.held' : 'incall.onCall', { name })}
      </Text>
      {held && canSwap && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${t('incall.swap')}, ${name}`}
          onPress={() => CallControl.hold(call.id, false)}
          style={styles.swap}
        >
          <Text style={[styles.swapText, { color: colors.accent }]}>{t('incall.swap')}</Text>
        </Pressable>
      )}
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
          style={({ pressed }) => [styles.sim, { backgroundColor: colors.surface }, pressed && styles.pressed]}
        >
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
  header: { flex: 1, overflow: 'hidden', alignItems: 'center', paddingTop: 32, gap: 8 },
  headerTight: { paddingTop: 16 },
  headerCompact: { paddingTop: 16, gap: 4 },
  line: { fontSize: 16 },
  participants: { fontSize: 16, textAlign: 'center' },
  otherCall: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    borderRadius: 20,
    marginTop: 12,
    paddingLeft: 18,
  },
  otherName: { flex: 1, fontSize: 15 },
  swap: { minHeight: 52, justifyContent: 'center', paddingHorizontal: 18 },
  swapText: { fontSize: 16, fontWeight: '600' },
  name: { fontSize: 34, fontWeight: '600' },
  status: { fontSize: 18 },
  timer: { borderRadius: 18, paddingHorizontal: 16, paddingVertical: 7, marginTop: 4 },
  timerText: { fontSize: 17, fontWeight: '600', fontVariant: ['tabular-nums'] },
  note: { alignSelf: 'stretch', borderRadius: 20, paddingHorizontal: 18, paddingVertical: 12, marginTop: 10, gap: 2 },
  noteText: { fontSize: 16 },
  digits: { fontSize: 28, marginTop: 8 },
  bottom: { gap: 16, paddingBottom: 32 },
  controls: { flexDirection: 'row', flexWrap: 'wrap', borderRadius: 28, paddingVertical: 12 },
  control: { width: '33.33%', alignItems: 'center', gap: 8, paddingVertical: 10 },
  controlIcon: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  controlLabel: { fontSize: 14 },
  padActions: { flexDirection: 'row', justifyContent: 'space-evenly' },
  end: { alignItems: 'center', paddingTop: 8 },
  endCall: {
    alignSelf: 'center',
    width: 160,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sim: { borderRadius: 20, paddingVertical: 18, paddingHorizontal: 20 },
  simLabel: { fontSize: 18 },
  pressed: { opacity: 0.6 },
  disabled: { opacity: 0.35 },
});
