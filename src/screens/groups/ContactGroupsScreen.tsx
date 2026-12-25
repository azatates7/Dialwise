import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ContactGroupsProps } from '../../app/navigation';
import { AddField } from '../../components/AddField';
import { Notice } from '../../components/Notice';
import { useGroups } from '../../hooks/UseGroups';
import { useI18n } from '../../i18n';
import { ContactEditor } from '../../native/ContactEditor';
import { useTheme } from '../../theme';
import { settingStyles, Toggle } from '../settings/SettingRows';

/** Seçilen kişilerin grupları. Birden çok kişide anahtar, hepsi gruptaysa açıktır. */
export function ContactGroupsScreen({ route }: ContactGroupsProps) {
  const { ids } = route.params;
  const { colors } = useTheme();
  const { t } = useI18n();
  const { groups, update } = useGroups();
  const [title, setTitle] = useState('');
  const create = async () => {
    const name = title.trim();
    const done = await update(async () => {
      await ContactEditor.createGroup(name);
      await ContactEditor.setGroupMember(name, ids, true);
    });
    if (done) {
      setTitle('');
    }
  };
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AddField
        value={title}
        onChange={setTitle}
        placeholder={t('groups.new')}
        action={t('groups.create')}
        maxLength={40}
        onSubmit={create}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {groups?.length === 0 && <Notice text={t('groups.empty')} />}
        {groups && groups.length > 0 && (
          <View style={[settingStyles.card, { backgroundColor: colors.surface }]}>
            {groups.map(group => (
              <Toggle
                key={group.title}
                title={group.title}
                detail={t('groups.count', { count: group.members.length })}
                value={ids.every(id => group.members.includes(id))}
                onChange={member => {
                  update(() => ContactEditor.setGroupMember(group.title, ids, member));
                }}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 8 },
  content: { flexGrow: 1, paddingHorizontal: 12, paddingTop: 14, paddingBottom: 24 },
});
