package com.azatates.dialwise.contacts

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

class VCardParserTest {

    private fun parse(vararg lines: String) = VCardParser.parse(lines.joinToString("\r\n").toByteArray())

    @Test
    fun `Android 2_1 karti, Turkce adla`() {
        val card = parse(
            "BEGIN:VCARD", "VERSION:2.1",
            "N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=C3=96zt=C3=BCrk;=C3=87a=C4=9Fr=C4=B1;;;",
            "FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=C3=87a=C4=9Fr=C4=B1 =\r\n=C3=96zt=C3=BCrk",
            "TEL;CELL;PREF:+905550000001", "TEL;WORK:0212 000 00 01", "TEL;WORK;FAX:02120000002",
            "EMAIL;HOME:cagri@example.com", "ORG:Firma;Satış", "TITLE:Müdür", "BDAY:1990-05-12",
            "PHOTO;ENCODING=BASE64;JPEG:AQID\r\n BAU=", "", "END:VCARD",
        ).single()
        assertEquals("Çağrı Öztürk", card.name)
        assertEquals(
            listOf(ContactEntry("+905550000001", 2), ContactEntry("0212 000 00 01", 3), ContactEntry("02120000002", 4)),
            card.phones,
        )
        assertEquals(listOf(ContactEntry("cagri@example.com", 1)), card.emails)
        assertEquals("Firma, Satış", card.company)
        assertEquals("Müdür", card.title)
        assertEquals("1990-05-12", card.birthday)
        assertArrayEquals(byteArrayOf(1, 2, 3, 4, 5), card.photo)
    }

    @Test
    fun `iPhone 3_0 karti, ozel etiket ve bolunmus satir`() {
        val card = parse(
            "BEGIN:VCARD", "VERSION:3.0", "N:Kaya;Ali;;Dr.;", "item1.TEL;type=pref:+90 555 000 00 02",
            "item1.X-ABLabel:Yazlık", "item2.ADR;type=HOME:;;Gül Sok. 5\\, D:3;İzmir;;35000;Türkiye",
            "NOTE:İlk satır\\nikinci;", " satır", "BDAY:--0229", "END:VCARD",
        ).single()
        assertEquals("Dr. Ali Kaya", card.name)
        assertEquals(listOf(ContactEntry("+90 555 000 00 02", 0, "Yazlık")), card.phones)
        assertEquals("Gül Sok. 5, D:3, İzmir, 35000, Türkiye", card.addresses.single().value)
        assertEquals("İlk satır\nikinci;satır", card.note)
        assertEquals("--02-29", card.birthday)
    }

    @Test
    fun `4_0 karti, tel adresi ve gomulu fotograf`() {
        val card = parse(
            "BEGIN:VCARD", "VERSION:4.0", "FN:Ayşe", "TEL;VALUE=uri;TYPE=\"voice,home\":tel:+90-555-000-00-03",
            "PHOTO:data:image/jpeg;base64,AQID", "END:VCARD",
        ).single()
        assertEquals(listOf(ContactEntry("+90-555-000-00-03", 1)), card.phones)
        assertArrayEquals(byteArrayOf(1, 2, 3), card.photo)
    }

    @Test
    fun `bos ve bozuk kartlar atlanir, digerleri okunur`() {
        val cards = parse(
            "BEGIN:VCARD", "VERSION:3.0", "END:VCARD",
            "BEGIN:VCARD", "saçma satır", "FN:Bir", "BDAY:yarın", "PHOTO:http://example.com/a.jpg", "END:VCARD",
            "BEGIN:VCARD", "FN:Yarım",
        )
        assertEquals(listOf("Bir"), cards.map { it.name })
        assertEquals("", cards[0].birthday)
        assertEquals(null, cards[0].photo)
    }
}
