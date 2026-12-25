import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import en from './en.json';
import tr from './tr.json';
import { FEATURES } from '../app/features';
import { useSettings } from '../store/settings';
import { dayHeader, formatTime, Lang, langFromLocale, resetDateFormats } from './format';

export * from './format';

type Dict = typeof en;
export type TKey = keyof Dict;

// tr.json'da en.json'daki bir anahtar eksikse burada derleme hatası alınır.
const dicts: Record<Lang, Dict> = { en, tr };

/** Sistem dilini okur. Okunamazsa İngilizce. */
export function detectLang(): Lang {
  try {
    return langFromLocale(Intl.DateTimeFormat().resolvedOptions().locale);
  } catch {
    return 'en';
  }
}

export function translate(lang: Lang, key: TKey, params?: Record<string, string | number>): string {
  const own = `${key}${FEATURES.textVariant}` as TKey;
  let text: string = dicts[lang][own] ?? dicts[lang][key] ?? dicts.en[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.split(`{${k}}`).join(String(v));
    }
  }
  return text;
}

const LangContext = createContext<Lang>('en');

/** Ayarlar'da seçilen dili, seçilmediyse sistem dilini sağlar. Sistem dili uygulama öne gelince yeniden okunur. */
export function I18nProvider({ children }: { children: React.ReactNode }) {
  const { language } = useSettings();
  const [systemLang, setSystemLang] = useState<Lang>(detectLang);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        resetDateFormats();
        setSystemLang(detectLang());
      }
    });
    return () => sub.remove();
  }, []);

  return <LangContext.Provider value={language === 'system' ? systemLang : language}>{children}</LangContext.Provider>;
}

export function useI18n() {
  const lang = useContext(LangContext);
  return useMemo(
    () => ({
      lang,
      t: (key: TKey, params?: Record<string, string | number>) => translate(lang, key, params),
    }),
    [lang],
  );
}

/** "Bugün, 13:41" */
export function useWhen(): (ms: number) => string {
  const { t, lang } = useI18n();
  return useCallback(
    ms => {
      const date = new Date(ms);
      const labels = { today: t('common.today'), yesterday: t('common.yesterday') };
      return `${dayHeader(date, new Date(), lang, labels)}, ${formatTime(date, lang)}`;
    },
    [t, lang],
  );
}
