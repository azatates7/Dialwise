import type { useI18n } from '../i18n';
import type { ContactAccount } from '../native/ContactEditor';
import { pickOption } from './SimPicker';

type Translate = ReturnType<typeof useI18n>['t'];

/** "ad@gmail.com"; telefonun kendi belleği için "Telefon". */
export const accountLabel = (account: ContactAccount, t: Translate) => account.name || t('contacts.device');

/** Kişinin kaydedileceği yer. Vazgeçilirse null. */
export async function pickAccount(accounts: readonly ContactAccount[], t: Translate): Promise<ContactAccount | null> {
  const chosen = await pickOption(
    'contacts.saveTo',
    accounts.map((account, i) => ({ id: String(i), label: accountLabel(account, t) })),
  );
  return chosen === null ? null : accounts[Number(chosen)];
}
