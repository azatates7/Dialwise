import React from 'react';
import { Image } from 'react-native';

/** android/app/src/main/res/drawable altındaki vektör ikonlar. */
export type IconName =
  | 'ic_call'
  | 'ic_call_end'
  | 'ic_speaker'
  | 'ic_mic'
  | 'ic_mic_off'
  | 'ic_record'
  | 'ic_dialpad'
  | 'ic_pause'
  | 'ic_bluetooth'
  | 'ic_call_made'
  | 'ic_call_received'
  | 'ic_call_missed'
  | 'ic_block'
  | 'ic_message'
  | 'ic_info'
  | 'ic_search'
  | 'ic_more'
  | 'ic_backspace'
  | 'ic_person_add'
  | 'ic_person'
  | 'ic_add'
  | 'ic_merge'
  | 'ic_close'
  | 'ic_play'
  | 'ic_delete'
  | 'ic_check'
  | 'ic_alarm'
  | 'ic_clock'
  | 'ic_edit'
  | 'ic_share'
  | 'ic_chevron'
  | 'ic_shield'
  | 'ic_globe'
  | 'ic_save'
  | 'ic_bell'
  | 'ic_star'
  | 'ic_star_outline'
  | 'ic_email'
  | 'ic_place'
  | 'ic_cake'
  | 'ic_work'
  | 'ic_group'
  | 'ic_camera'
  | 'ic_theme'
  | 'ic_voicemail';

export function Icon({ name, color, size = 26 }: { name: IconName; color: string; size?: number }) {
  return <Image source={{ uri: name }} style={{ width: size, height: size, tintColor: color }} fadeDuration={0} />;
}
