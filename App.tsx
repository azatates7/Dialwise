import React, { useEffect, useState } from 'react';
import { Appearance, Platform, StatusBar, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FEATURES } from './src/app/features';
import type { RootStackParamList, TabParamList } from './src/app/navigation';
import { createPagerTabNavigator } from './src/app/pagerTabs';
import { ReturnToCall } from './src/components/ReturnToCall';
import { SimPickerHost } from './src/components/SimPicker';
import { TAB_ICON, TabIcon } from './src/components/TabIcon';
import { useContactLinks } from './src/hooks/UseContactLinks';
import { useDefaultDialer } from './src/hooks/UseDefaultDialer';
import { useMissedCount } from './src/hooks/UseMissedCount';
import { I18nProvider, useI18n } from './src/i18n';
import { requestCallPermissions } from './src/native/Permissions';
import { CallDetailScreen } from './src/screens/callDetail/CallDetailScreen';
import { ContactEditScreen } from './src/screens/contactEdit/ContactEditScreen';
import { ContactAttachScreen } from './src/screens/contactEdit/ContactAttachScreen';
import { ContactQrScreen } from './src/screens/contactDetail/ContactQrScreen';
import { GroupsScreen } from './src/screens/groups/GroupsScreen';
import { GroupScreen } from './src/screens/groups/GroupScreen';
import { GroupPickScreen } from './src/screens/groups/GroupPickScreen';
import { ContactGroupsScreen } from './src/screens/groups/ContactGroupsScreen';
import { DuplicatesScreen } from './src/screens/contacts/DuplicatesScreen';
import { ContactDetailScreen } from './src/screens/contactDetail/ContactDetailScreen';
import { ContactsScreen } from './src/screens/contacts/ContactsScreen';
import { FavoritePickScreen } from './src/screens/contacts/FavoritePickScreen';
import { KeypadScreen } from './src/screens/keypad/KeypadScreen';
import { NotePickScreen } from './src/screens/notes/NotePickScreen';
import { NotesScreen } from './src/screens/notes/NotesScreen';
import { OnboardingScreen } from './src/screens/onboarding/OnboardingScreen';
import { PrivacyScreen } from './src/screens/privacy/PrivacyScreen';
import { RecentsScreen } from './src/screens/recents/RecentsScreen';
import { RecordsScreen } from './src/screens/records/RecordsScreen';
import { AutoRecordContactsScreen } from './src/screens/settings/AutoRecordContactsScreen';
import { BlockedNumbersScreen } from './src/screens/settings/BlockedNumbersScreen';
import { RejectMessagesScreen } from './src/screens/settings/RejectMessagesScreen';
import { SECTION_TITLES } from './src/screens/settings/settingsIndex';
import { SettingsScreen } from './src/screens/settings/SettingsScreen';
import { SettingsSectionScreen } from './src/screens/settings/SettingsSectionScreen';
import { SpeedDialPickScreen } from './src/screens/settings/SpeedDialPickScreen';
import { SpeedDialScreen } from './src/screens/settings/SpeedDialScreen';
import { useSettings } from './src/store/settings';
import { navigationTheme, useTheme } from './src/theme';

const Tab = createPagerTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const TAB_BAR_HEIGHT = 68;
const keypadIcon = ({ focused }: { focused: boolean }) => <TabIcon icon="ic_dialpad" index={0} focused={focused} />;
const contactsIcon = ({ focused }: { focused: boolean }) => (
  <TabIcon icon="ic_person" index={FEATURES.calls ? 2 : 1} focused={focused} />
);

function Tabs() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const missed = useMissedCount();
  useContactLinks();
  return (
    <Tab.Navigator
      banner={FEATURES.calls && <ReturnToCall />}
      screenOptions={{
        headerShown: false,
        // Kişilerde arama yaparken sekmeler klavyenin üstüne çıkmasın.
        tabBarHideOnKeyboard: true,
        tabBarStyle: { height: TAB_BAR_HEIGHT + insets.bottom, backgroundColor: colors.tabBar, borderTopWidth: 0 },
        tabBarItemStyle: styles.tab,
        tabBarIconStyle: TAB_ICON,
        tabBarLabelStyle: styles.tabLabel,
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textSecondary,
      }}
    >
      <Tab.Screen
        name="Keypad"
        component={KeypadScreen}
        options={{ title: t('tabs.keypad'), tabBarIcon: keypadIcon }}
      />
      {FEATURES.calls && (
        <Tab.Screen
          name="Recents"
          component={RecentsScreen}
          options={{
            title: t('tabs.recents'),
            // eslint-disable-next-line react/no-unstable-nested-components -- bileşen değil, çizim fonksiyonu
            tabBarIcon: ({ focused }) => <TabIcon icon="ic_clock" index={1} focused={focused} count={missed} />,
            ...(missed > 0
              ? { tabBarAccessibilityLabel: `${t('tabs.recents')}, ${t('recents.missed')}: ${missed}` }
              : {}),
          }}
        />
      )}
      <Tab.Screen
        name="Contacts"
        component={ContactsScreen}
        options={{ title: t('tabs.contacts'), tabBarIcon: contactsIcon }}
      />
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

  // iPhone'da klavye ve sistem ekranları da seçilen temada açılsın.
  const { theme } = useSettings();
  useEffect(() => {
    if (Platform.OS === 'ios') {
      Appearance.setColorScheme(theme === 'system' ? 'unspecified' : theme);
    }
  }, [theme]);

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
          name="ContactEdit"
          component={ContactEditScreen}
          options={({ route }) => ({ title: t(route.params.id ? 'contacts.editTitle' : 'contacts.new') })}
        />
        <Stack.Screen name="ContactAttach" component={ContactAttachScreen} options={{ title: t('call.addContact') }} />
        <Stack.Screen name="ContactQr" component={ContactQrScreen} options={{ title: t('contacts.qr') }} />
        <Stack.Screen name="Notes" component={NotesScreen} options={{ title: t('menu.notes') }} />
        <Stack.Screen name="NotePick" component={NotePickScreen} options={{ title: t('notes.pick') }} />
        <Stack.Screen
          name="FavoritePick"
          component={FavoritePickScreen}
          options={{ title: t('contacts.addFavorite') }}
        />
        <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: t('menu.settings') }} />
        <Stack.Screen
          name="SettingsSection"
          component={SettingsSectionScreen}
          options={({ route }) => ({ title: t(SECTION_TITLES[route.params.section]) })}
        />
        <Stack.Screen name="SpeedDial" component={SpeedDialScreen} options={{ title: t('speed.title') }} />
        <Stack.Screen
          name="SpeedDialPick"
          component={SpeedDialPickScreen}
          options={({ route }) => ({ title: t('speed.pickFor', { digit: route.params.digit }) })}
        />
        <Stack.Screen name="Privacy" component={PrivacyScreen} options={{ title: t('privacy.title') }} />
        {FEATURES.calls && (
          <Stack.Group>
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
            <Stack.Screen
              name="BlockedNumbers"
              component={BlockedNumbersScreen}
              options={{ title: t('blocked.title') }}
            />
            <Stack.Screen
              name="RejectMessages"
              component={RejectMessagesScreen}
              options={{ title: t('reject.title') }}
            />
          </Stack.Group>
        )}
        {FEATURES.contactTools && (
          <Stack.Group>
            <Stack.Screen name="Groups" component={GroupsScreen} options={{ title: t('menu.groups') }} />
            <Stack.Screen
              name="Group"
              component={GroupScreen}
              options={({ route }) => ({ title: route.params.title })}
            />
            <Stack.Screen
              name="GroupPick"
              component={GroupPickScreen}
              options={({ route }) => ({ title: route.params.title })}
            />
            <Stack.Screen name="ContactGroups" component={ContactGroupsScreen} options={{ title: t('menu.groups') }} />
            <Stack.Screen name="Duplicates" component={DuplicatesScreen} options={{ title: t('menu.duplicates') }} />
          </Stack.Group>
        )}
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

const styles = StyleSheet.create({
  tab: { paddingTop: 8 },
  tabLabel: { fontSize: 13, marginTop: 4 },
});
