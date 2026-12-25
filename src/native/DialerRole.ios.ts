import type { DialerRole as Shared } from './DialerRole';

/** iPhone'da böyle bir rol istenmez; "varsayılan yap" ekranı hiç açılmaz. */
export const DialerRole: typeof Shared = { isDefault: () => true, request: async () => true };
