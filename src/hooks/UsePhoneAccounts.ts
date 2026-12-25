import { useEffect, useState } from 'react';
import { CallControl, PhoneAccount } from '../native/CallControl';

/** Telefondaki SIM'ler; okunana kadar boş. */
export function usePhoneAccounts(): PhoneAccount[] {
  const [accounts, setAccounts] = useState<PhoneAccount[]>([]);
  useEffect(() => {
    CallControl.getPhoneAccounts()
      .then(setAccounts)
      .catch(() => undefined);
  }, []);
  return accounts;
}
