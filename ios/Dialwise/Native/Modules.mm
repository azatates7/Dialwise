// JavaScript modülleri. Burada iş yapılmaz: çağrılar Swift'teki karşılıklarına (DWServices.h) aktarılır.
// Sınıf adları package.json'daki codegenConfig.ios.modulesProvider ile aynı olmalı.
#import <DialwiseSpecs/DialwiseSpecs.h>
#import <UIKit/UIKit.h>

#import "DWServices.h"

static DWReply replyTo(RCTPromiseResolveBlock resolve, RCTPromiseRejectBlock reject)
{
  return ^(id result, NSError *error) {
    if (error) {
      reject(@"E_DIALWISE", error.localizedDescription, error);
    } else {
      resolve(result);
    }
  };
}

static void unsupported(RCTPromiseRejectBlock reject)
{
  reject(@"E_UNSUPPORTED", @"Not available on iPhone", nil);
}

// Swift sınıfları adlarıyla bulunur; üretilen "Dialwise-Swift.h" Objective-C++'ta sorun çıkarabildiği için kullanılmaz.
static id service(NSString *name)
{
  Class type = NSClassFromString(name);
  NSCAssert(type != nil, @"%@ is missing from the app target", name);
  return [type new];
}

#pragma mark - AppSettings

@interface DWAppSettingsModule : NSObject <NativeAppSettingsSpec>
@end

@implementation DWAppSettingsModule

+ (NSString *)moduleName
{
  return @"AppSettings";
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeAppSettingsSpecJSI>(params);
}

- (NSString *_Nullable)getString:(NSString *)key
{
  return [NSUserDefaults.standardUserDefaults stringForKey:key];
}

- (void)setString:(NSString *)key value:(NSString *)value
{
  [NSUserDefaults.standardUserDefaults setObject:value forKey:key];
}

- (NSString *)getVersion
{
  return [NSBundle.mainBundle objectForInfoDictionaryKey:@"CFBundleShortVersionString"] ?: @"";
}

- (void)tick
{
  dispatch_async(dispatch_get_main_queue(), ^{
    [[UISelectionFeedbackGenerator new] selectionChanged];
  });
}

@end

#pragma mark - Contacts

@interface DWContactsModule : NativeContactsSpecBase <NativeContactsSpec>
@end

@implementation DWContactsModule {
  id<DWContacts> _contacts;
}

+ (NSString *)moduleName
{
  return @"Contacts";
}

- (instancetype)init
{
  if (self = [super init]) {
    _contacts = service(@"DWContactsService");
  }
  return self;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeContactsSpecJSI>(params);
}

- (void)setEventEmitterCallback:(EventEmitterCallbackWrapper *)eventEmitterCallbackWrapper
{
  [super setEventEmitterCallback:eventEmitterCallbackWrapper];
  __weak __typeof(self) weakSelf = self;
  _contacts.onChange = ^{
    [weakSelf emitOnContactsChanged];
  };
}

- (void)list:(JS::NativeContacts::Page &)page
     resolve:(RCTPromiseResolveBlock)resolve
      reject:(RCTPromiseRejectBlock)reject
{
  [_contacts list:(NSInteger)page.limit() offset:(NSInteger)page.offset() reply:replyTo(resolve, reject)];
}

- (void)listPhones:(JS::NativeContacts::Page &)page
           resolve:(RCTPromiseResolveBlock)resolve
            reject:(RCTPromiseRejectBlock)reject
{
  [_contacts listPhones:(NSInteger)page.limit() offset:(NSInteger)page.offset() reply:replyTo(resolve, reject)];
}

- (void)getById:(double)id resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_contacts contact:(NSInteger)id reply:replyTo(resolve, reject)];
}

- (void)findByNumber:(NSString *)number resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_contacts findNumber:number reply:replyTo(resolve, reject)];
}

// Ana ekran kısayolu yalnızca Android'de var.
- (void)idOfKey:(NSString *)key resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  resolve(@0);
}

- (void)setStarred:(double)id
           starred:(BOOL)starred
           resolve:(RCTPromiseResolveBlock)resolve
            reject:(RCTPromiseRejectBlock)reject
{
  [_contacts star:(NSInteger)id starred:starred reply:replyTo(resolve, reject)];
}

@end

#pragma mark - ContactEditor

static NSArray<NSNumber *> *numbers(facebook::react::LazyVector<double> values)
{
  NSMutableArray<NSNumber *> *list = [NSMutableArray new];
  for (double value : values) {
    [list addObject:@(value)];
  }
  return list;
}

static NSArray<NSDictionary *> *fields(facebook::react::LazyVector<JS::NativeContactEditor::ContactField> values)
{
  NSMutableArray<NSDictionary *> *list = [NSMutableArray new];
  for (JS::NativeContactEditor::ContactField field : values) {
    [list addObject:@{
      @"ids" : numbers(field.ids()),
      @"value" : field.value() ?: @"",
      @"type" : @(field.type()),
      @"label" : field.label() ?: @"",
    }];
  }
  return list;
}

@interface DWContactEditorModule : NSObject <NativeContactEditorSpec>
@end

@implementation DWContactEditorModule {
  id<DWContactEditor> _editor;
}

+ (NSString *)moduleName
{
  return @"ContactEditor";
}

- (instancetype)init
{
  if (self = [super init]) {
    _editor = service(@"DWContactEditorService");
  }
  return self;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeContactEditorSpecJSI>(params);
}

- (void)getCard:(double)id resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_editor card:(NSInteger)id reply:replyTo(resolve, reject)];
}

- (NSArray<NSDictionary *> *)fieldTypes:(NSString *)kind
{
  return [_editor fieldTypes:kind];
}

// iPhone yeni kişiyi Ayarlar'da seçilen varsayılan hesaba kaydeder; uygulama ayrıca sormaz.
- (void)accounts:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  resolve(@[ @{@"type" : @"", @"name" : @""} ]);
}

- (void)save:(JS::NativeContactEditor::ContactForm &)form
     resolve:(RCTPromiseResolveBlock)resolve
      reject:(RCTPromiseRejectBlock)reject
{
  NSDictionary *values = @{
    @"id" : @(form.id_()),
    @"name" : form.name() ?: @"",
    @"phones" : fields(form.phones()),
    @"emails" : fields(form.emails()),
    @"addresses" : fields(form.addresses()),
    @"websites" : fields(form.websites()),
    @"removed" : numbers(form.removed()),
    @"company" : form.company() ?: @"",
    @"title" : form.title() ?: @"",
    @"birthday" : form.birthday() ?: @"",
    @"photo" : form.photo() ?: @"",
  };
  [_editor save:values reply:replyTo(resolve, reject)];
}

- (void)remove:(NSArray *)ids resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_editor removeContacts:ids reply:replyTo(resolve, reject)];
}

- (void)pickPhoto:(BOOL)camera resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_editor pickPhotoFromCamera:camera reply:replyTo(resolve, reject)];
}

- (void)updateBirthdayAlarm
{
  [_editor updateBirthdays];
}

// Aşağıdakiler ilk iPhone sürümünde yok (src/app/features.ios.ts); ekranlar bunları çağırmaz.

- (void)merge:(NSArray *)ids resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)pickRingtone:(double)id resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)addShortcut:(double)id resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)openLink:(double)id resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)groups:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  resolve(@[]);
}

- (void)createGroup:(NSString *)title resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)renameGroup:(NSString *)title
               next:(NSString *)next
            resolve:(RCTPromiseResolveBlock)resolve
             reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)deleteGroup:(NSString *)title resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)setGroupMember:(NSString *)title
                   ids:(NSArray *)ids
                member:(BOOL)member
               resolve:(RCTPromiseResolveBlock)resolve
                reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)finishPick:(double)id number:(NSString *)number
{
}

@end

#pragma mark - FollowUps

@interface DWFollowUpsModule : NSObject <NativeFollowUpsSpec>
@end

@implementation DWFollowUpsModule {
  id<DWFollowUps> _followUps;
}

+ (NSString *)moduleName
{
  return @"FollowUps";
}

- (instancetype)init
{
  if (self = [super init]) {
    _followUps = service(@"DWFollowUpsService");
  }
  return self;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeFollowUpsSpecJSI>(params);
}

- (void)save:(NSString *)number
        note:(NSString *)note
    remindAt:(double)remindAt
     resolve:(RCTPromiseResolveBlock)resolve
      reject:(RCTPromiseRejectBlock)reject
{
  [_followUps save:number note:note remindAt:remindAt reply:replyTo(resolve, reject)];
}

- (void)listNotes:(NSArray *)numbers resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_followUps notes:numbers reply:replyTo(resolve, reject)];
}

- (void)listAllNotes:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_followUps allNotes:replyTo(resolve, reject)];
}

- (void)deleteNote:(double)id resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_followUps deleteNote:(NSInteger)id reply:replyTo(resolve, reject)];
}

- (void)listReminders:(NSArray *)numbers resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_followUps reminders:numbers reply:replyTo(resolve, reject)];
}

- (void)cancelReminder:(double)id resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_followUps cancelReminder:(NSInteger)id reply:replyTo(resolve, reject)];
}

- (void)pickTime:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_followUps pickTime:replyTo(resolve, reject)];
}

@end

#pragma mark - Transfer

@interface DWTransferModule : NSObject <NativeTransferSpec>
@end

@implementation DWTransferModule {
  id<DWTransfer> _transfer;
}

+ (NSString *)moduleName
{
  return @"Transfer";
}

- (instancetype)init
{
  if (self = [super init]) {
    _transfer = service(@"DWTransferService");
  }
  return self;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeTransferSpecJSI>(params);
}

- (void)exportNotes:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_transfer exportNotes:replyTo(resolve, reject)];
}

- (void)importNotes:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_transfer importNotes:replyTo(resolve, reject)];
}

- (void)exportContacts:(NSString *)format resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_transfer exportContacts:format reply:replyTo(resolve, reject)];
}

- (void)findInFile:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_transfer findInFile:replyTo(resolve, reject)];
}

// "Rehberim ile aç" ve SIM'den aktarma yalnızca Android'de var.
- (void)findInPending:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)findInSim:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  unsupported(reject);
}

- (void)importFound:(NSString *)type
               name:(NSString *)name
            resolve:(RCTPromiseResolveBlock)resolve
             reject:(RCTPromiseRejectBlock)reject
{
  [_transfer importFound:replyTo(resolve, reject)];
}

- (void)shareCards:(NSArray *)ids resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_transfer shareCards:ids reply:replyTo(resolve, reject)];
}

@end

#pragma mark - Device

@interface DWDeviceModule : NativeDeviceSpecBase <NativeDeviceSpec>
@end

@implementation DWDeviceModule {
  id<DWDevice> _device;
}

+ (NSString *)moduleName
{
  return @"Device";
}

- (instancetype)init
{
  if (self = [super init]) {
    _device = service(@"DWDeviceService");
  }
  return self;
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeDeviceSpecJSI>(params);
}

- (void)setEventEmitterCallback:(EventEmitterCallbackWrapper *)eventEmitterCallbackWrapper
{
  [super setEventEmitterCallback:eventEmitterCallbackWrapper];
  __weak __typeof(self) weakSelf = self;
  _device.onLink = ^{
    [weakSelf emitOnLink];
  };
}

- (NSString *)contactsPermission
{
  return [_device contactsPermission];
}

- (void)requestContacts:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_device requestContacts:replyTo(resolve, reject)];
}

- (void)showToast:(NSString *)text seconds:(double)seconds
{
  [_device showToast:text seconds:seconds];
}

- (void)playKeyTone:(NSString *)key
{
  [_device playKeyTone:key];
}

- (void)composeMessage:(NSArray *)numbers resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject
{
  [_device composeMessage:numbers reply:replyTo(resolve, reject)];
}

- (NSString *)takeLink
{
  return [_device takeLink];
}

@end
