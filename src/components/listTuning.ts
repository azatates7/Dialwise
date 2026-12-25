/** Uzun listelerin ortak ayarı: hızlı kaydırmada satırlar erken hazırlanır, uzaktakiler bellekte tutulmaz. */
export const LIST_TUNING = {
  initialNumToRender: 12,
  maxToRenderPerBatch: 12,
  updateCellsBatchingPeriod: 30,
  windowSize: 15,
} as const;
