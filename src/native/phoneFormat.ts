// iPhone'da numara biçimlendirme. iOS hazır bir biçimlendirici sunmuyor. React bağımlılığı yok: Jest'te doğrudan test edilir.

/** Numaranın sonundaki dahili (virgül veya noktalı virgülden sonrası) ayrı tutulur. */
const PARTS = /^([^,;]*)(.*)$/s;

/** Türkiye numaraları "0555 000 00 00" / "+90 555 000 00 00" olur; diğerleri rehberde yazıldığı gibi kalır. */
export function formatNumber(number: string): string {
  const [, main, rest] = PARTS.exec(number) as RegExpExecArray;
  const match = /^(\+90|0090|0)?([2-5]\d{2})(\d{3})(\d{2})(\d{2})$/.exec(main.replace(/[\s()-]/g, ''));
  if (!match || !match[1]) {
    return number;
  }
  const [, prefix, area, a, b, c] = match;
  return `${prefix === '0' ? `0${area}` : `+90 ${area}`} ${a} ${b} ${c}${rest}`;
}
