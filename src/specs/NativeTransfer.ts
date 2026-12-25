import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

/**
 * Not yedeği ve rehber aktarımı. Dosyanın yeri her seferinde sistemin dosya ekranında seçilir (telefon klasörü,
 * Drive…); uygulama internete çıkmaz. Sayı dönen metotlarda -1: vazgeçildi.
 */
export interface Spec extends TurboModule {
  /** Yazılan not sayısı. Hiç not yoksa dosya ekranı açılmaz, 0 döner. */
  exportNotes(): Promise<number>;
  /** Eklenen not sayısı; telefonda zaten olanlar sayılmaz. */
  importNotes(): Promise<number>;
  /** 'vcf': tüm kişi bilgileri | 'txt': yalnızca numaralar. Yazılan kişi veya numara sayısı. */
  exportContacts(format: string): Promise<number>;
  /** Seçilen .vcf dosyasındaki, rehberde henüz bulunmayan kişi sayısı. importFound çağrılana kadar eklenmezler. */
  findInFile(): Promise<number>;
  /** Başka uygulamadan açılan .vcf dosyası için aynısı. */
  findInPending(): Promise<number>;
  /** SIM karttaki kişiler için aynısı. */
  findInSim(): Promise<number>;
  /** Bulunan kişileri verilen hesaba ekler (type boş: varsayılan yer). Eklenen kişi sayısı. */
  importFound(type: string, name: string): Promise<number>;
  /** Kişi kartlarını sistemin paylaşma ekranında açar. */
  shareCards(ids: ReadonlyArray<number>): Promise<void>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('Transfer');
