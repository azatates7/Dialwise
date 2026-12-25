import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import type { RootStackParamList } from '../../app/navigation';
import { AddField } from '../../components/AddField';
import { CardItem } from '../../components/CardItem';
import { Notice } from '../../components/Notice';
import { useGroups } from '../../hooks/UseGroups';
import { useI18n } from '../../i18n';
import { ContactEditor } from '../../native/ContactEditor';
import { useTheme } from '../../theme';
import { LinkRow } from '../settings/SettingRows';

/** Kişi grupları: Aile, İş… Telefonun rehberindeki gruplarla aynıdır. */
export function GroupsScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const { groups, update } = useGroups();
  const [title, setTitle] = useState('');
  const create = async () => {
    if (await update(() => ContactEditor.createGroup(title.trim()))) {
      setTitle('');
    }
  };
  const rows = groups ?? [];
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
      <FlatList
        data={rows}
        keyExtractor={group => group.title}
        renderItem={({ item, index }) => (
          <CardItem first={index === 0} last={index === rows.length - 1}>
            <LinkRow
              title={item.title}
              detail={t('groups.count', { count: item.members.length })}
              onPress={() => navigation.navigate('Group', { title: item.title })}
            />
          </CardItem>
        )}
        ListEmptyComponent={groups === null ? undefined : <Notice text={t('groups.empty')} />}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingTop: 8 },
  list: { flexGrow: 1, paddingTop: 14, paddingBottom: 24 },
});
