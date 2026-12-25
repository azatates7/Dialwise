import { Linking } from 'react-native';

/** Uygulamayı açan adresler: tel: ve dialwise:// */
export const Links = {
  getInitial: async (): Promise<string | null> => (await Linking.getInitialURL()) ?? null,
  onUrl: (handler: (url: string) => void): { remove: () => void } =>
    Linking.addEventListener('url', event => handler(event.url)),
};
