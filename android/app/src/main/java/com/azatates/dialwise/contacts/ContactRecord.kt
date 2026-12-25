package com.azatates.dialwise.contacts

/** Tek bir numara, e-posta, adres veya web sitesi. type: ContactsContract türü; label yalnızca özel türde. */
data class ContactEntry(val value: String, val type: Int, val label: String = "")

/** Rehbere eklenecek bir kişi. birthday: "1990-05-12" veya yılı yoksa "--05-12". */
data class ContactRecord(
    val name: String,
    val phones: List<ContactEntry> = emptyList(),
    val emails: List<ContactEntry> = emptyList(),
    val addresses: List<ContactEntry> = emptyList(),
    val websites: List<ContactEntry> = emptyList(),
    val company: String = "",
    val title: String = "",
    val birthday: String = "",
    val note: String = "",
    val photo: ByteArray? = null,
) {
    val isEmpty: Boolean get() = name.isBlank() && phones.isEmpty() && emails.isEmpty() && company.isBlank()
}
