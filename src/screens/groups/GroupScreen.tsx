import React, { useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { GroupProps } from '../../app/navigation';
import { AddField } from '../../components/AddField';
import { Avatar } from '../../components/Avatar';
import { CardItem } from '../../components/CardItem';
import { IconButton } from '../../components/IconButton';
import { LIST_TUNING } from '../../components/listTuning';
import { Notice } from '../../components/Notice';
import { QuickAction } from '../../components/QuickAction';
import { useGroups } from '../../hooks/UseGroups';
import { usePhoneActions } from '../../hooks/UsePhoneActions';
import { useI18n } from '../../i18n';
import { ContactEditor } from '../../native/ContactEditor';
import { useContacts } from '../../store/contacts';
import { useTheme } from '../../theme';

/** Bir grubun kişileri. */
export function GroupScreen({ navigation, route }: GroupProps) {
  const { title } = route.params;
  const { colors } = useTheme();
  const { t } = useI18n();
  const { contacts, phones } = useContacts();
  const { groups, update } = useGroups();
  const { message } = usePhoneActions();
  // null: yeniden adlandırılmıyor.
  const [name, setName] = useState<string | null>(null);
  const ids = new Set(groups?.find(g => g.title === title)?.members);
  const members = contacts.filter(c => ids.has(c.id));
  // Kişi başına bir mesaj: ilk numara.
  const numbers = members.flatMap(c => phones.find(p => p.contactId === c.id)?.number ?? []);

  const rename = async () => {
    const next = (name ?? '').trim();
    if (next === title || (await update(() => ContactEditor.renameGroup(title, next)))) {
      setName(null);
      navigation.setParams({ title: next });
    }
  };
  const askDelete = () =>
    Alert.alert(t('groups.deleteAsk', { title }), t('groups.deleteDetail'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('records.delete'),
        style: 'destructive',
        onPress: async () => {
          if (await update(() => ContactEditor.deleteGroup(title))) {
            navigation.goBack();
          }
        },
      },
    ]);

  return (
    <FlatList
      {...LIST_TUNING}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.list}
      keyboardShouldPersistTaps="handled"
      data={members}
      keyExtractor={item => String(item.id)}
      ListHeaderComponent={
        <>
          <View style={styles.actions}>
            <QuickAction
              icon="ic_person_add"
              label={t('groups.addMember')}
              onPress={() => navigation.navigate('GroupPick', { title })}
            />
            {numbers.length > 0 && (
              <QuickAction
                icon="ic_message"
                label={t('groups.message')}
                kind="message"
                onPress={() => message(...numbers)}
              />
            )}
            <QuickAction
              icon="ic_edit"
              label={t('groups.rename')}
              onPress={() => setName(previous => (previous === null ? title : null))}
            />
            <QuickAction icon="ic_delete" label={t('groups.delete')} onPress={askDelete} />
          </View>
          {name !== null && (
            <View style={styles.rename}>
              <AddField
                value={name}
                onChange={setName}
                placeholder={t('groups.new')}
                action={t('common.save')}
                maxLength={40}
                autoFocus
                onSubmit={rename}
              />
            </View>
          )}
        </>
      }
      renderItem={({ item, index }) => (
        <CardItem first={index === 0} last={index === members.length - 1}>
          <View style={styles.row}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() => navigation.navigate('ContactDetail', { id: item.id })}
              style={({ pressed }) => [styles.person, pressed && styles.pressed]}
            >
              <Avatar name={item.name} photo={item.photo} size={44} />
              <Text style={[styles.name, { color: colors.textPrimary }]} numberOfLines={1}>
                {item.name}
              </Text>
            </Pressable>
            <IconButton
              icon="ic_close"
              label={`${t('groups.removeMember')}, ${item.name}`}
              color={colors.textSecondary}
              onPress={() => update(() => ContactEditor.setGroupMember(title, [item.id], false))}
            />
          </View>
        </CardItem>
      )}
      ListEmptyComponent={groups === null ? undefined : <Notice text={t('groups.noMembers')} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { flexGrow: 1, paddingTop: 8, paddingBottom: 24 },
  actions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 18 },
  rename: { paddingBottom: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 6 },
  person: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 66, paddingLeft: 16 },
  name: { flex: 1, fontSize: 17 },
  pressed: { opacity: 0.6 },
});
