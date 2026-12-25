import React from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, IconName } from '../../components/Icon';
import { SectionTitle } from '../../components/SectionTitle';
import { useI18n } from '../../i18n';
import { ContactCard, ContactEditor } from '../../native/ContactEditor';
import { Toast } from '../../native/Toast';
import { useTheme } from '../../theme';
import { birthdayToInput } from '../contactEdit/contactForm';

/** Web adresi başka bir şeye (örneğin uygulama adresine) dönüşmesin: yalnızca http ve https açılır. */
export const websiteUrl = (value: string) => (/^https?:\/\//i.test(value) ? value : `https://${value}`);

const mapUrl = (address: string) =>
  `${Platform.OS === 'ios' ? 'maps:?q=' : 'geo:0,0?q='}${encodeURIComponent(address)}`;

/** Kişinin numaraları dışındaki bilgileri ve diğer uygulamalardaki karşılığı. Boş olan gösterilmez. */
export function ContactInfo({ card }: { card: ContactCard }) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const run = (action: Promise<unknown>) => {
    action.catch(() => Toast.show(t('contacts.openFailed'), Toast.SHORT));
  };
  const work = [card.title, card.company].filter(Boolean).join(', ');
  const rows: { icon: IconName; label: string; value: string; onPress?: () => void }[] = [
    ...card.emails.map(e => ({
      icon: 'ic_email' as const,
      label: e.label || t('contacts.email'),
      value: e.value,
      onPress: () => run(Linking.openURL(`mailto:${encodeURIComponent(e.value)}`)),
    })),
    ...card.addresses.map(a => ({
      icon: 'ic_place' as const,
      label: a.label || t('contacts.address'),
      value: a.value,
      onPress: () => run(Linking.openURL(mapUrl(a.value))),
    })),
    ...card.websites.map(w => ({
      icon: 'ic_globe' as const,
      label: t('contacts.website'),
      value: w.value,
      onPress: () => run(Linking.openURL(websiteUrl(w.value))),
    })),
    ...(work ? [{ icon: 'ic_work' as const, label: t('contacts.company'), value: work }] : []),
    ...(card.birthday
      ? [{ icon: 'ic_cake' as const, label: t('contacts.birthday'), value: birthdayToInput(card.birthday, lang) }]
      : []),
    ...(card.note ? [{ icon: 'ic_edit' as const, label: t('contacts.note'), value: card.note }] : []),
    ...(card.groups.length > 0
      ? [{ icon: 'ic_group' as const, label: t('menu.groups'), value: card.groups.join(', ') }]
      : []),
    ...(card.ringtone ? [{ icon: 'ic_bell' as const, label: t('contacts.ringtone'), value: card.ringtone }] : []),
    ...(card.accounts.length > 0
      ? [
          {
            icon: 'ic_save' as const,
            label: t('contacts.savedIn'),
            value: card.accounts.map(name => name || t('contacts.device')).join(', '),
          },
        ]
      : []),
  ];
  const apps = [...new Set(card.links.map(link => link.app))];
  return (
    <>
      {rows.length > 0 && (
        <View style={[styles.card, styles.info, { backgroundColor: colors.surface }]}>
          {rows.map(({ icon, label, value, onPress }, i) => (
            <Pressable
              key={i}
              accessibilityRole={onPress ? 'button' : 'text'}
              accessibilityLabel={`${label}, ${value}`}
              disabled={!onPress}
              onPress={onPress}
              style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceVariant }]}
            >
              <Icon name={icon} color={colors.textSecondary} size={22} />
              <View style={styles.texts}>
                <Text style={[styles.value, { color: onPress ? colors.accent : colors.textPrimary }]}>{value}</Text>
                <Text style={{ color: colors.textSecondary }}>{label}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}
      {apps.map(app => (
        <React.Fragment key={app}>
          <SectionTitle title={app} />
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            {card.links
              .filter(link => link.app === app)
              .map(link => (
                <Pressable
                  key={link.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${app}, ${link.label}`}
                  onPress={() => run(ContactEditor.openLink(link.id))}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceVariant }]}
                >
                  <Text style={[styles.value, styles.texts, { color: colors.textPrimary }]} numberOfLines={2}>
                    {link.label}
                  </Text>
                  <Icon name="ic_chevron" color={colors.textSecondary} size={22} />
                </Pressable>
              ))}
          </View>
        </React.Fragment>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, marginHorizontal: 12, paddingVertical: 6, overflow: 'hidden' },
  info: { marginTop: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    minHeight: 60,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  texts: { flex: 1, gap: 2 },
  value: { fontSize: 17 },
});
