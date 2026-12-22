import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/** Uygulama ayarları için küçük bir anahtar-değer deposu (SharedPreferences). */
export interface Spec extends TurboModule {
  getString(key: string): string | null;
  setString(key: string, value: string): void;
}

export default TurboModuleRegistry.getEnforcing<Spec>('AppSettings');
