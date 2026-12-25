// Swift'in yazdığı, Modules.mm'nin JavaScript'e açtığı işler. İki taraf da bu dosyaya karşı derlenir.
#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

typedef void (^DWReply)(id _Nullable result, NSError *_Nullable error);

@protocol DWContacts <NSObject>
@property (nonatomic, copy, nullable) void (^onChange)(void);
- (void)list:(NSInteger)limit offset:(NSInteger)offset reply:(DWReply)reply NS_SWIFT_NAME(list(limit:offset:reply:));
- (void)listPhones:(NSInteger)limit offset:(NSInteger)offset reply:(DWReply)reply NS_SWIFT_NAME(listPhones(limit:offset:reply:));
- (void)contact:(NSInteger)contactId reply:(DWReply)reply NS_SWIFT_NAME(contact(id:reply:));
- (void)findNumber:(NSString *)number reply:(DWReply)reply NS_SWIFT_NAME(find(number:reply:));
- (void)star:(NSInteger)contactId starred:(BOOL)starred reply:(DWReply)reply NS_SWIFT_NAME(star(id:starred:reply:));
@end

@protocol DWContactEditor <NSObject>
- (void)card:(NSInteger)contactId reply:(DWReply)reply NS_SWIFT_NAME(card(id:reply:));
- (NSArray<NSDictionary<NSString *, id> *> *)fieldTypes:(NSString *)kind NS_SWIFT_NAME(fieldTypes(kind:));
- (void)save:(NSDictionary<NSString *, id> *)form reply:(DWReply)reply NS_SWIFT_NAME(save(form:reply:));
- (void)removeContacts:(NSArray<NSNumber *> *)ids reply:(DWReply)reply NS_SWIFT_NAME(remove(ids:reply:));
- (void)pickPhotoFromCamera:(BOOL)camera reply:(DWReply)reply NS_SWIFT_NAME(pickPhoto(camera:reply:));
- (void)updateBirthdays NS_SWIFT_NAME(updateBirthdays());
@end

@protocol DWFollowUps <NSObject>
- (void)save:(NSString *)number note:(NSString *)note remindAt:(double)remindAt reply:(DWReply)reply NS_SWIFT_NAME(save(number:note:remindAt:reply:));
- (void)notes:(NSArray<NSString *> *)numbers reply:(DWReply)reply NS_SWIFT_NAME(notes(numbers:reply:));
- (void)allNotes:(DWReply)reply NS_SWIFT_NAME(allNotes(reply:));
- (void)deleteNote:(NSInteger)noteId reply:(DWReply)reply NS_SWIFT_NAME(deleteNote(id:reply:));
- (void)reminders:(NSArray<NSString *> *)numbers reply:(DWReply)reply NS_SWIFT_NAME(reminders(numbers:reply:));
- (void)cancelReminder:(NSInteger)reminderId reply:(DWReply)reply NS_SWIFT_NAME(cancelReminder(id:reply:));
- (void)pickTime:(DWReply)reply NS_SWIFT_NAME(pickTime(reply:));
@end

@protocol DWTransfer <NSObject>
- (void)exportNotes:(DWReply)reply NS_SWIFT_NAME(exportNotes(reply:));
- (void)importNotes:(DWReply)reply NS_SWIFT_NAME(importNotes(reply:));
- (void)exportContacts:(NSString *)format reply:(DWReply)reply NS_SWIFT_NAME(exportContacts(format:reply:));
- (void)findInFile:(DWReply)reply NS_SWIFT_NAME(findInFile(reply:));
- (void)importFound:(DWReply)reply NS_SWIFT_NAME(importFound(reply:));
- (void)shareCards:(NSArray<NSNumber *> *)ids reply:(DWReply)reply NS_SWIFT_NAME(shareCards(ids:reply:));
@end

@protocol DWDevice <NSObject>
@property (nonatomic, copy, nullable) void (^onLink)(void);
- (NSString *)contactsPermission NS_SWIFT_NAME(contactsPermission());
- (void)requestContacts:(DWReply)reply NS_SWIFT_NAME(requestContacts(reply:));
- (void)showToast:(NSString *)text seconds:(double)seconds NS_SWIFT_NAME(showToast(text:seconds:));
- (void)playKeyTone:(NSString *)key NS_SWIFT_NAME(playKeyTone(key:));
- (void)composeMessage:(NSArray<NSString *> *)numbers reply:(DWReply)reply NS_SWIFT_NAME(composeMessage(numbers:reply:));
- (NSString *)takeLink NS_SWIFT_NAME(takeLink());
@end

NS_ASSUME_NONNULL_END
