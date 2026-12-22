import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { I18nProvider } from '../i18n';
import { InCallScreen } from '../screens/incall/InCallScreen';
import { useTheme } from '../theme';

/** InCallActivity'nin kök bileşeni ("InCall"). */
export function InCallRoot() {
  const { dark } = useTheme();
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
        <InCallScreen />
      </I18nProvider>
    </SafeAreaProvider>
  );
}
