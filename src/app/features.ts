/**
 * Telefona göre değişen bölümler. iPhone'daki karşılığı features.ios.ts.
 * Kapalı bir bölüm hiçbir ekranda, menüde veya ayar aramasında görünmez.
 */
export type Features = {
  /** Aramaları uygulama yönetir: son aramalar, görüşme ekranı, kayıt, engelleme, ret mesajları, yeniden arama, SIM. */
  calls: boolean;
  /** Gruplar, birleştirme, kişiye özel zil sesi, ana ekran kısayolu ve rehberdeki kişi notu. */
  contactTools: boolean;
  /** Çeviride önce bu ekle biten anahtara bakılır: "privacy.access" yerine "privacy.access.ios". */
  textVariant: '' | '.ios';
};

export const FEATURES: Features = { calls: true, contactTools: true, textVariant: '' };
