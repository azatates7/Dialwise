import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { BottomTabBar, BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { RootStackParamList, TabParamList } from './src/app/navigation';
import { ReturnToCall } from './src/components/ReturnToCall';
import { SimPickerHost } from './src/components/SimPicker';
import { TabSwipe } from './src/components/TabSwipe';
import { useDefaultDialer } from './src/hooks/UseDefaultDialer';
import { I18nProvider, useI18n } from './src/i18n';
import { requestCallPermissions } from './src/native/Permissions';
import { CallDetailScreen } from './src/screens/callDetail/CallDetailScreen';
import { ContactDetailScreen } from './src/screens/contactDetail/ContactDetailScreen';
import { ContactsScreen } from './src/screens/contacts/ContactsScreen';
import { KeypadScreen } from './src/screens/keypad/KeypadScreen';
import { OnboardingScreen } from './src/screens/onboarding/OnboardingScreen';
import { PrivacyScreen } from './src/screens/privacy/PrivacyScreen';
import { RecentsScreen } from './src/screens/recents/RecentsScreen';
import { RecordsScreen } from './src/screens/records/RecordsScreen';
import { AutoRecordContactsScreen } from './src/screens/settings/AutoRecordContactsScreen';
import { BlockedNumbersScreen } from './src/screens/settings/BlockedNumbersScreen';
import { RejectMessagesScreen } from './src/screens/settings/RejectMessagesScreen';
import { SettingsScreen } from './src/screens/settings/SettingsScreen';
import { SpeedDialPickScreen } from './src/screens/settings/SpeedDialPickScreen';
import { SpeedDialScreen } from './src/screens/settings/SpeedDialScreen';
import { navigationTheme, useTheme } from './src/theme';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

type TabNavigation = {
  getState: () => { index: number; routes: readonly { name: string }[] };
  navigate: (name: never) => void;
};

/** Komşu sekmeye geçer; ilk ve son sekmede bir şey yapmaz. */
function switchTab(navigation: TabNavigation, step: 1 | -1) {
  const { index, routes } = navigation.getState();
  const next = routes[index + step];
  if (next) {
    navigation.navigate(next.name as never);
  }
}

const renderTabBar = (props: BottomTabBarProps) => (
  <TabSwipe onSwipe={step => switchTab(props.navigation, step)}>
    <ReturnToCall />
    <BottomTabBar {...props} />
  </TabSwipe>
);

const renderTabScreen = ({ children, navigation }: { children: React.ReactElement; navigation: TabNavigation }) => (
  <TabSwipe style={styles.fill} onSwipe={step => switchTab(navigation, step)}>
    {children}
  </TabSwipe>
);

function Tabs() {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <Tab.Navigator
      tabBar={renderTabBar}
      screenLayout={renderTabScreen}
      screenOptions={{
        headerShown: false,
        animation: 'shift',
        // Kişilerde arama yaparken sekmeler klavyenin üstüne çıkmasın.
        tabBarHideOnKeyboard: true,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 14 },
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tab.Screen name="Keypad" component={KeypadScreen} options={{ title: t('tabs.keypad') }} />
      <Tab.Screen name="Recents" component={RecentsScreen} options={{ title: t('tabs.recents') }} />
      <Tab.Screen name="Contacts" component={ContactsScreen} options={{ title: t('tabs.contacts') }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { dark, colors } = useTheme();
  const { t } = useI18n();
  const { isDefault, request } = useDefaultDialer();
  // "Şimdi değil" yalnızca bu oturum için geçerli; uygulama yeniden açılınca onboarding tekrar gösterilir.
  const [skipped, setSkipped] = useState(false);

  // Varsayılan telefon uygulaması olunca arama ve bildirim izinleri istenir.
  // Rol bazı izinleri otomatik verir; verilmiş izinler için sistem pencere göstermez.
  useEffect(() => {
    if (isDefault) {
      requestCallPermissions().catch(() => undefined);
    }
  }, [isDefault]);

  const statusBar = <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />;

  if (!isDefault && !skipped) {
    return (
      <>
        {statusBar}
        <OnboardingScreen onRequest={request} onSkip={() => setSkipped(true)} />
      </>
    );
  }

  return (
    <NavigationContainer theme={navigationTheme(dark, colors)}>
      {statusBar}
      <Stack.Navigator screenOptions={{ headerShadowVisible: false }}>
        <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
        <Stack.Screen name="CallDetail" component={CallDetailScreen} options={{ title: t('call.details') }} />
        <Stack.Screen name="ContactDetail" component={ContactDetailScreen} options={{ title: '' }} />
        <Stack.Screen
          name="Records"
          component={RecordsScreen}
          options={({ route }) => ({ title: route.params?.title ?? t('menu.records') })}
        />
        <Stack.Screen
          name="AutoRecordContacts"
          component={AutoRecordContactsScreen}
          options={{ title: t('settings.recordContacts') }}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: t('menu.settings') }} />
        <Stack.Screen name="BlockedNumbers" component={BlockedNumbersScreen} options={{ title: t('blocked.title') }} />
        <Stack.Screen name="RejectMessages" component={RejectMessagesScreen} options={{ title: t('reject.title') }} />
        <Stack.Screen name="SpeedDial" component={SpeedDialScreen} options={{ title: t('speed.title') }} />
        <Stack.Screen
          name="SpeedDialPick"
          component={SpeedDialPickScreen}
          options={({ route }) => ({ title: t('speed.pickFor', { digit: route.params.digit }) })}
        />
        <Stack.Screen name="Privacy" component={PrivacyScreen} options={{ title: t('privacy.title') }} />
      </Stack.Navigator>
      <SimPickerHost />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <I18nProvider>
        <Root />
      </I18nProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
