import React, { useEffect, useState } from 'react';
import { Alert, KeyboardTypeOptions, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FEATURES } from '../../app/features';
import type { ContactEditProps } from '../../app/navigation';
import { accountLabel, pickAccount } from '../../components/accountPicker';
import { Avatar } from '../../components/Avatar';
import { Icon, IconName } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { Notice } from '../../components/Notice';
import { pickOption } from '../../components/SimPicker';
import { useContactChanges } from '../../hooks/UseContactChanges';
import { TKey, useI18n } from '../../i18n';
import { ContactAccount, ContactCard, ContactEditor, FieldKind } from '../../native/ContactEditor';
import { Toast } from '../../native/Toast';
import { getSettings, updateSettings } from '../../store/settings';
import { useTheme } from '../../theme';
import { emptyRow, FieldList, FieldRow, FormState, removeRow, toForm, toSave } from './contactForm';

type ListInfo = {
  list: FieldList;
  icon: IconName;
  title: TKey;
  add: TKey;
  keyboard: KeyboardTypeOptions;
  /** Türü seçilebilen alanlar. */
  kind?: FieldKind;
};
const LISTS: ListInfo[] = [
  {
    list: 'phones',
    icon: 'ic_call',
    title: 'contacts.phone',
    add: 'contacts.addPhone',
    keyboard: 'phone-pad',
    kind: 'phone',
  },
  {
    list: 'emails',
    icon: 'ic_email',
    title: 'contacts.email',
    add: 'contacts.addEmail',
    keyboard: 'email-address',
    kind: 'email',
  },
  {
    list: 'addresses',
    icon: 'ic_place',
    title: 'contacts.address',
    add: 'contacts.addAddress',
    keyboard: 'default',
    kind: 'address',
  },
  { list: 'websites', icon: 'ic_globe', title: 'contacts.website', add: 'contacts.addWebsite', keyboard: 'url' },
];

/** Yeni kişi veya var olanı düzenleme. Kaydet'e basılana kadar rehbere hiçbir şey yazılmaz. */
export function ContactEditScreen({ navigation, route }: ContactEditProps) {
  const { id = 0, prefill } = route.params;
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  // undefined: okunuyor, null: kişi yok.
  const [card, setCard] = useState<ContactCard | null | undefined>(undefined);
  const [form, setForm] = useState<FormState | null>(null);

  useEffect(() => {
    let active = true;
    // Form bir kez doldurulur: rehber bu sırada değişse de yazılanlar silinmez.
    const fill = (found: ContactCard | null) => {
      if (active) {
        setCard(found);
        setForm(previous => previous ?? toForm(found, prefill ?? {}, lang));
      }
    };
    if (id === 0) {
      fill(null);
    } else {
      ContactEditor.getCard(id)
        .then(fill)
        .catch(() => fill(null));
    }
    return () => {
      active = false;
    };
  }, [id, prefill, lang]);

  if (!form || card === undefined || (id !== 0 && card === null)) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        {id !== 0 && card === null && <Notice text={t('contacts.notFound')} />}
      </View>
    );
  }
  return (
    <Editor
      id={id}
      card={card}
      initial={form}
      hasPrefill={Object.keys(prefill ?? {}).length > 0}
      onSaved={saved => navigation.popTo('ContactDetail', { id: saved })}
      onDiscard={action => navigation.dispatch(action)}
    />
  );
}

type EditorProps = {
  id: number;
  card: ContactCard | null;
  initial: FormState;
  hasPrefill: boolean;
  onSaved: (id: number) => void;
  onDiscard: (action: Parameters<ContactEditProps['navigation']['dispatch']>[0]) => void;
};

function Editor({ id, card, initial, hasPrefill, onSaved, onDiscard }: EditorProps) {
  const { colors } = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { change } = useContactChanges();
  const [form, setForm] = useState(initial);
  const [accounts, setAccounts] = useState<ContactAccount[]>([]);
  const [account, setAccount] = useState<ContactAccount>({ type: '', name: '' });
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState(0);
  const patch = (next: Partial<FormState>) => setForm(previous => ({ ...previous, ...next }));

  useEffect(() => {
    if (id !== 0) {
      return;
    }
    ContactEditor.accounts()
      .then(list => {
        const last = getSettings().contactAccount;
        setAccounts(list);
        setAccount(list.find(a => a.type === last?.type && a.name === last?.name) ?? list[0]);
      })
      .catch(() => undefined);
  }, [id]);

  // Kaydedilince uyarı kalkar, sayfa ondan sonra kapanır.
  usePreventRemove((form !== initial || hasPrefill) && savedId === 0, ({ data }) => {
    Alert.alert(t('contacts.discard'), undefined, [
      { text: t('contacts.keepEditing'), style: 'cancel' },
      { text: t('contacts.discardAction'), style: 'destructive', onPress: () => onDiscard(data.action) },
    ]);
  });
  useEffect(() => {
    if (savedId !== 0) {
      onSaved(savedId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- yalnızca kaydedilince bir kez
  }, [savedId]);

  const save = async () => {
    const input = toSave(form, id, account, lang);
    if (typeof input === 'string') {
      Toast.show(t(input), Toast.LONG);
      return;
    }
    setSaving(true);
    const saved = await change(() => ContactEditor.save(input), 'contacts.saveFailed');
    setSaving(false);
    if (saved !== null) {
      setSavedId(saved || id);
    }
  };

  const photo = form.photo === 'remove' ? '' : form.photo || card?.photo || '';
  const changePhoto = async () => {
    const choice = await pickOption('contacts.photo', [
      { id: 'camera', label: t('contacts.camera') },
      { id: 'gallery', label: t('contacts.gallery') },
      ...(photo ? [{ id: 'remove', label: t('contacts.removePhoto') }] : []),
    ]);
    if (choice === 'remove') {
      patch({ photo: card?.photo ? 'remove' : '' });
    } else if (choice === 'camera' || choice === 'gallery') {
      try {
        const picked = await ContactEditor.pickPhoto(choice);
        if (picked) {
          patch({ photo: picked });
        }
      } catch {
        Toast.show(t('contacts.photoFailed'), Toast.LONG);
      }
    }
  };
  const changeAccount = async () => {
    const chosen = await pickAccount(accounts, t);
    if (chosen) {
      setAccount(chosen);
      updateSettings({ contactAccount: chosen });
    }
  };
  const photoLabel = t(photo ? 'contacts.changePhoto' : 'contacts.addPhoto');

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={photoLabel}
          onPress={changePhoto}
          style={({ pressed }) => [styles.photo, pressed && styles.pressed]}
        >
          <View>
            <Avatar name={form.name} photo={photo} size={104} />
            <View style={[styles.camera, { backgroundColor: colors.accent, borderColor: colors.background }]}>
              <Icon name="ic_camera" color={colors.onAccent} size={18} />
            </View>
          </View>
        </Pressable>

        {accounts.length > 1 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('contacts.saveTo')}, ${accountLabel(account, t)}`}
            onPress={changeAccount}
            style={[styles.card, styles.account, { backgroundColor: colors.surface }]}
          >
            <Icon name="ic_save" color={colors.textSecondary} size={22} />
            <View style={styles.grow}>
              <Text style={{ color: colors.textSecondary }}>{t('contacts.saveTo')}</Text>
              <Text style={[styles.accountName, { color: colors.textPrimary }]} numberOfLines={1}>
                {accountLabel(account, t)}
              </Text>
            </View>
            <Icon name="ic_chevron" color={colors.textSecondary} size={22} />
          </Pressable>
        )}

        <Card>
          <Line
            icon="ic_person"
            label={t('contacts.name')}
            value={form.name}
            onChange={name => patch({ name })}
            capitalize="words"
            autoFocus={id === 0 && !hasPrefill}
          />
          <Line
            icon="ic_work"
            label={t('contacts.company')}
            value={form.company}
            onChange={company => patch({ company })}
          />
          <Line label={t('contacts.jobTitle')} value={form.title} onChange={title => patch({ title })} />
        </Card>

        {LISTS.map(info => (
          <FieldCard key={info.list} info={info} form={form} setForm={setForm} />
        ))}

        <Card>
          <Line
            icon="ic_cake"
            label={t('contacts.birthday')}
            hint={t('contacts.birthdayHint')}
            value={form.birthday}
            onChange={birthday => patch({ birthday })}
            keyboard="numbers-and-punctuation"
          />
          {FEATURES.contactTools && (
            <Line
              icon="ic_edit"
              label={t('contacts.note')}
              value={form.note}
              onChange={note => patch({ note })}
              multiline
            />
          )}
        </Card>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + 10 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.save')}
          accessibilityState={{ disabled: saving }}
          disabled={saving}
          onPress={save}
          style={({ pressed }) => [
            styles.save,
            { backgroundColor: colors.accent },
            (pressed || saving) && styles.pressed,
          ]}
        >
          <Text style={[styles.saveText, { color: colors.onAccent }]}>{t('common.save')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface }]}>{children}</View>;
}

type LineProps = {
  icon?: IconName;
  label: string;
  hint?: string;
  value: string;
  onChange: (text: string) => void;
  keyboard?: KeyboardTypeOptions;
  capitalize?: 'none' | 'words' | 'sentences';
  multiline?: boolean;
  autoFocus?: boolean;
  /** Alanın sağı: tür ve kaldır. */
  children?: React.ReactNode;
};

function Line({ icon, label, hint, value, onChange, keyboard, capitalize, multiline, autoFocus, children }: LineProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.line}>
      <View style={styles.icon}>{icon && <Icon name={icon} color={colors.textSecondary} size={22} />}</View>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={hint ? `${label}: ${hint}` : label}
        placeholderTextColor={colors.textSecondary}
        keyboardType={keyboard}
        autoCapitalize={capitalize ?? 'sentences'}
        multiline={multiline}
        autoFocus={autoFocus}
        style={[styles.input, { color: colors.textPrimary }]}
      />
      {children}
    </View>
  );
}

type FieldCardProps = {
  info: ListInfo;
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
};

/** Numara, e-posta, adres veya web sitesi satırları ve sonda "ekle". */
function FieldCard({ info: { list, icon, title, add, keyboard, kind }, form, setForm }: FieldCardProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const rows = form[list];
  const [types] = useState(() => (kind ? ContactEditor.fieldTypes(kind) : []));
  const labelOf = (row: FieldRow) =>
    row.label || types.find(type => type.type === row.type)?.label || t('contacts.type');
  const edit = (row: FieldRow, next: Partial<FieldRow>) =>
    setForm(previous => ({
      ...previous,
      [list]: previous[list].map(r => (r.key === row.key ? { ...r, ...next } : r)),
    }));
  const pickType = async (row: FieldRow) => {
    const chosen = await pickOption(
      'contacts.type',
      types.map(type => ({ id: String(type.type), label: type.label })),
    );
    const type = types.find(item => String(item.type) === chosen);
    if (type) {
      edit(row, { type: type.type, label: type.label });
    }
  };
  return (
    <Card>
      {rows.map((row, i) => (
        <Line
          key={row.key}
          icon={i === 0 ? icon : undefined}
          label={t(title)}
          value={row.value}
          onChange={value => edit(row, { value })}
          keyboard={keyboard}
          capitalize={list === 'addresses' ? 'words' : 'none'}
          multiline={list === 'addresses'}
        >
          {kind && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('contacts.type')}, ${labelOf(row)}`}
              onPress={() => pickType(row)}
              style={({ pressed }) => [
                styles.type,
                { backgroundColor: colors.surfaceVariant },
                pressed && styles.pressed,
              ]}
            >
              <Text style={{ color: colors.textPrimary }} numberOfLines={1}>
                {labelOf(row)}
              </Text>
            </Pressable>
          )}
          <IconButton
            icon="ic_close"
            label={`${t('contacts.removeField')}, ${row.value || t(title)}`}
            color={colors.textSecondary}
            onPress={() => setForm(previous => removeRow(previous, list, row))}
          />
        </Line>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(add)}
        onPress={() => setForm(previous => ({ ...previous, [list]: [...previous[list], emptyRow(list)] }))}
        style={({ pressed }) => [styles.line, pressed && styles.pressed]}
      >
        <View style={styles.icon}>
          <Icon name={rows.length === 0 ? icon : 'ic_add'} color={colors.accent} size={22} />
        </View>
        <Text style={[styles.add, { color: colors.accent }]}>{t(add)}</Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 12, gap: 12, paddingBottom: 24 },
  grow: { flex: 1, gap: 2 },
  photo: { alignSelf: 'center', marginVertical: 6 },
  camera: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { borderRadius: 24, paddingVertical: 6 },
  account: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 64, paddingLeft: 18, paddingRight: 16 },
  accountName: { fontSize: 17 },
  line: { flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingLeft: 6, paddingRight: 6 },
  icon: { width: 46, alignItems: 'center' },
  input: { flex: 1, minHeight: 48, fontSize: 17, paddingHorizontal: 4, paddingVertical: 8, marginRight: 8 },
  type: { minHeight: 36, maxWidth: 110, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 14 },
  add: { fontSize: 16, fontWeight: '600', paddingHorizontal: 4 },
  footer: { paddingHorizontal: 16, paddingTop: 10 },
  save: { height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: 17, fontWeight: '600' },
  pressed: { opacity: 0.6 },
});
