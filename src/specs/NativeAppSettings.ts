import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/** Uygulama ayarları için küçük bir anahtar-değer deposu (SharedPreferences). */
export interface Spec extends TurboModule {
  getString(key: string): string | null;
  setString(key: string, value: string): void;
  /** Uygulama sürümü (android/app/build.gradle, versionName). */
  getVersion(): string;
  /** Çok kısa bir titreşim. Telefonun dokunma titreşimi kapalıysa bir şey yapmaz. */
  tick(): void;
}

export default TurboModuleRegistry.getEnforcing<Spec>('AppSettings');
