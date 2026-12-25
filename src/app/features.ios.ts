import type { Features } from './features';

/**
 * Apple, arama geçmişini, gelen arama ekranını ve kaydı üçüncü taraf uygulamalara açmıyor.
 * Kişi notu Apple'dan ayrı izin ister, gruplar ve birleştirme ilk sürümün dışında.
 */
export const FEATURES: Features = { calls: false, contactTools: false, textVariant: '.ios' };
