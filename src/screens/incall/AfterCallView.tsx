import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  AppState,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from 'react-native';
import { FilterChip } from '../../components/FilterChip';
import { dayHeader, formatDuration, formatTime, useI18n } from '../../i18n';
import { CallControl, CallSummary, formatPhone } from '../../native/CallControl';
import { FollowUps } from '../../native/FollowUps';
import { useTheme } from '../../theme';
import { reminderOptions } from './reminderTimes';

const AUTO_CLOSE_MS = 8000;

/** Görüşme bitince not ve geri arama hatırlatması. Dokunulmazsa kendiliğinden kapanır. */
export function AfterCallView({ summary }: { summary: CallSummary }) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const [note, setNote] = useState('');
  const [remindAt, setRemindAt] = useState<number | null>(null);
  const [options] = useState(() => reminderOptions(new Date()));
  const [touched, setTouched] = useState(false);
  const done = useRef(false);

  const saveAndClose = useCallback(async () => {
    if (done.current) {
      return;
    }
    done.current = true;
    const text = note.trim();
    try {
      if (text || remindAt !== null) {
        const visible = await FollowUps.save(summary.number, text, remindAt);
        if (!visible) {
          ToastAndroid.show(t('followUp.notificationsOff'), ToastAndroid.LONG);
        }
      }
      CallControl.closeCallSummary();
    } catch {
      // Yazılan not kaybolmasın: ekran açık kalır.
      done.current = false;
      ToastAndroid.show(t('followUp.failed'), ToastAndroid.LONG);
    }
  }, [note, remindAt, summary.number, t]);

  // Ekran okuyucu kullanılıyorsa süre yetmeyebilir; kendiliğinden kapanmaz.
  useEffect(() => {
    if (touched) {
      return undefined;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .catch(() => false)
      .then(reading => {
        if (active && !reading) {
          timer = setTimeout(() => CallControl.closeCallSummary(), AUTO_CLOSE_MS);
        }
      });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [touched]);

  // Bu ekrana geri dönülemez; ekrandan çıkılınca yazılan kaydedilir.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background') {
        saveAndClose();
      }
    });
    return () => sub.remove();
  }, [saveAndClose]);

  const touch = () => setTouched(true);
  const choose = (at: number) => {
    touch();
    setRemindAt(prev => (prev === at ? null : at));
  };
  const pick = async () => {
    touch();
    const at = await FollowUps.pickTime().catch(() => null);
    if (at !== null) {
      setRemindAt(at);
    }
  };

  const picked = remindAt !== null && !options.some(o => o.at === remindAt) ? new Date(remindAt) : null;
  const labels = { today: t('common.today'), yesterday: t('common.yesterday') };
  const section = [styles.section, { color: colors.textSecondary }];

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.fill} onTouchStart={touch}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
          {summary.name || formatPhone(summary.number)}
        </Text>
        <Text style={[styles.ended, { color: colors.textSecondary }]}>
          {t('followUp.ended', { duration: formatDuration(summary.duration, lang) })}
        </Text>

        <Text style={section}>{t('followUp.note')}</Text>
        <TextInput
          accessibilityLabel={t('followUp.note')}
          value={note}
          onChangeText={text => {
            touch();
            setNote(text);
          }}
          onFocus={touch}
          placeholder={t('followUp.notePlaceholder')}
          placeholderTextColor={colors.textSecondary}
          multiline
          maxLength={1000}
          style={[styles.note, { color: colors.textPrimary, backgroundColor: colors.surface }]}
        />

        <Text style={section}>{t('followUp.remind')}</Text>
        <View style={styles.chips}>
          {options.map(({ label, at }) => (
            <FilterChip key={label} label={t(label)} selected={remindAt === at} onPress={() => choose(at)} />
          ))}
          <FilterChip
            label={
              picked
                ? `${dayHeader(picked, new Date(), lang, labels)}, ${formatTime(picked, lang)}`
                : t('followUp.pick')
            }
            selected={picked !== null}
            onPress={pick}
          />
        </View>
      </ScrollView>
      <View style={styles.actions}>
        <Action
          label={t('common.close')}
          color={colors.surfaceVariant}
          text={colors.textPrimary}
          onPress={CallControl.closeCallSummary}
        />
        <Action
          label={t('common.save')}
          color={colors.accent}
          text={colors.onAccent}
          disabled={note.trim() === '' && remindAt === null}
          onPress={saveAndClose}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

type ActionProps = { label: string; color: string; text: string; disabled?: boolean; onPress: () => void };

function Action({ label, color, text, disabled, onPress }: ActionProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.action, { backgroundColor: color }, (pressed || disabled) && styles.dimmed]}
    >
      <Text style={[styles.actionText, { color: text }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingTop: 56, paddingBottom: 16 },
  name: { fontSize: 34, fontWeight: '600', textAlign: 'center' },
  ended: { fontSize: 16, textAlign: 'center', marginTop: 8 },
  section: { fontSize: 14, fontWeight: '600', paddingTop: 28, paddingBottom: 8 },
  note: { minHeight: 96, maxHeight: 180, borderRadius: 24, padding: 18, fontSize: 17, textAlignVertical: 'top' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', gap: 12, paddingVertical: 16 },
  action: { flex: 1, minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  actionText: { fontSize: 16, fontWeight: '600' },
  dimmed: { opacity: 0.5 },
});
