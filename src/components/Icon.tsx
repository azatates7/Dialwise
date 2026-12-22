import React from 'react';
import { Image } from 'react-native';

/** android/app/src/main/res/drawable altındaki vektör ikonlar. */
export type IconName =
  | 'ic_call'
  | 'ic_call_end'
  | 'ic_speaker'
  | 'ic_mic_off'
  | 'ic_dialpad'
  | 'ic_pause'
  | 'ic_bluetooth';

export function Icon({ name, color, size = 26 }: { name: IconName; color: string; size?: number }) {
  return <Image source={{ uri: name }} style={{ width: size, height: size, tintColor: color }} fadeDuration={0} />;
}
