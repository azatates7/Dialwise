import React, { useMemo } from 'react';
import type { GroupPickProps } from '../../app/navigation';
import { ContactPicker } from '../../components/ContactPicker';
import { useGroups } from '../../hooks/UseGroups';
import { ContactEditor } from '../../native/ContactEditor';

/** Gruba eklenecek kişiler. Eklenen listeden düşer; sayfa açık kalır, arka arkaya eklenebilir. */
export function GroupPickScreen({ route }: GroupPickProps) {
  const { title } = route.params;
  const { groups, update } = useGroups();
  const members = useMemo(() => new Set(groups?.find(g => g.title === title)?.members), [groups, title]);
  return (
    <ContactPicker
      hidden={members}
      onPick={({ id }) => {
        update(() => ContactEditor.setGroupMember(title, [id], true));
      }}
    />
  );
}
