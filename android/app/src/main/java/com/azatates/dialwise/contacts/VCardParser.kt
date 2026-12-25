package com.azatates.dialwise.contacts

import java.nio.charset.Charset
import java.util.Base64

/** vCard 2.1, 3.0 ve 4.0 okur. Android bağımlılığı yok: birim testte doğrudan çalışır. */
object VCardParser {

    // ContactsContract.CommonDataKinds değerleri.
    private const val PHONE_HOME = 1
    private const val PHONE_MOBILE = 2
    private const val PHONE_WORK = 3
    private const val PHONE_FAX_WORK = 4
    private const val PHONE_FAX_HOME = 5
    private const val PHONE_OTHER = 7
    private const val HOME = 1
    private const val WORK = 2
    private const val OTHER = 3
    private const val CUSTOM = 0

    private class Line(val group: String, val name: String, val params: List<Pair<String, String>>, val raw: String) {
        fun param(key: String) = params.firstOrNull { it.first == key }?.second
        val types: Set<String> = params.filter { it.first == "TYPE" }
            .flatMap { it.second.split(',') }.map { it.trim('"', ' ').uppercase() }.toSet()
        private val encoding = param("ENCODING")?.uppercase()
        val base64 = encoding == "B" || encoding == "BASE64"

        /** Karakter kümesi ve QUOTED-PRINTABLE çözülmüş değer. */
        val value: String by lazy {
            val bytes = if (encoding == "QUOTED-PRINTABLE") unquote(raw) else raw.toByteArray(Charsets.ISO_8859_1)
            val charset = param("CHARSET")?.let { runCatching { Charset.forName(it) }.getOrNull() } ?: Charsets.UTF_8
            bytes.toString(charset)
        }
        val text get() = unescape(value).trim()
    }

    fun parse(content: ByteArray): List<ContactRecord> {
        val cards = ArrayList<ContactRecord>()
        var current: ArrayList<Line>? = null
        var depth = 0
        for (line in unfold(content.toString(Charsets.ISO_8859_1).removePrefix("\u00EF\u00BB\u00BF"))) {
            val parsed = parseLine(line) ?: continue
            when {
                parsed.name == "BEGIN" && parsed.raw.trim().equals("VCARD", true) ->
                    if (depth++ == 0) current = ArrayList()
                parsed.name == "END" && parsed.raw.trim().equals("VCARD", true) -> if (depth > 0 && --depth == 0) {
                    current?.let { toRecord(it) }?.takeUnless { it.isEmpty }?.let(cards::add)
                    current = null
                }
                // İç içe kart (AGENT) kişinin kendi bilgisi değildir.
                depth == 1 -> current?.add(parsed)
            }
        }
        return cards
    }

    /** Uzun satırlar alt satıra bölünür: boşlukla başlayan satır ve QUOTED-PRINTABLE'da "=" ile biten satır. */
    private fun unfold(text: String): List<String> {
        val lines = ArrayList<StringBuilder>()
        var quoted = false
        for (line in text.split("\r\n", "\n", "\r")) {
            val last = lines.lastOrNull()
            when {
                quoted && last != null -> last.setLength(last.length - 1)
                last != null && line.isNotEmpty() && (line[0] == ' ' || line[0] == '\t') -> {
                    last.append(line, 1, line.length)
                    continue
                }
                else -> lines.add(StringBuilder())
            }
            lines.last().append(line)
            val current = lines.last()
            quoted = current.endsWith("=") && isQuotedPrintable(current)
        }
        return lines.map { it.toString() }
    }

    private fun isQuotedPrintable(line: CharSequence): Boolean {
        val colon = line.indexOf(':')
        return colon > 0 && line.substring(0, colon).contains("QUOTED-PRINTABLE", ignoreCase = true)
    }

    private fun parseLine(line: String): Line? {
        var quoted = false
        val colon = line.indices.firstOrNull { i ->
            if (line[i] == '"') quoted = !quoted
            line[i] == ':' && !quoted
        } ?: return null
        val parts = line.substring(0, colon).split(';')
        // "item1.TEL": grup, X-ABLabel satırını aynı gruptaki numaraya bağlar.
        val group = parts[0].substringBeforeLast('.', "")
        val params = parts.drop(1).map { p ->
            val key = p.substringBefore('=', "").trim().uppercase()
            val value = p.substringAfter('=').trim()
            when {
                key.isNotEmpty() -> key to value
                value.uppercase() in ENCODINGS -> "ENCODING" to value
                else -> "TYPE" to value // 2.1: "TEL;CELL;PREF"
            }
        }
        return Line(group, parts[0].substringAfterLast('.').trim().uppercase(), params, line.substring(colon + 1))
    }

    private fun toRecord(lines: List<Line>): ContactRecord {
        val labels = lines.filter { it.name == "X-ABLABEL" && it.group.isNotEmpty() }
            .associate { it.group to it.text.removePrefix("_$!<").removeSuffix(">!$" + "_") }
        fun all(name: String) = lines.filter { it.name == name && it.value.isNotBlank() }
        fun first(name: String) = all(name).firstOrNull()
        fun entries(name: String, value: (Line) -> String, type: (Set<String>) -> Int) = all(name).mapNotNull { line ->
            val text = value(line).ifBlank { return@mapNotNull null }
            val label = labels[line.group].orEmpty()
            val known = type(line.types)
            val named = label.isNotEmpty() && line.types.none { it in KNOWN_TYPES }
            if (named) ContactEntry(text, CUSTOM, label) else ContactEntry(text, known)
        }.distinctBy { it.value }

        val phones = entries("TEL", { it.text.removePrefix("tel:") }, ::phoneType)
        val company = first("ORG")?.let { components(it.value).filter(String::isNotBlank).joinToString(", ") }.orEmpty()
        val emails = entries("EMAIL", { it.text }, ::placeType)
        return ContactRecord(
            name = nameOf(first("FN")?.text.orEmpty(), first("N")?.value.orEmpty()),
            phones = phones,
            emails = emails,
            addresses = entries("ADR", { l -> components(l.value).filter(String::isNotBlank).joinToString(", ") }, ::placeType),
            websites = entries("URL", { it.text }) { OTHER },
            company = company,
            title = first("TITLE")?.text.orEmpty(),
            birthday = first("BDAY")?.let { birthday(it.text) }.orEmpty(),
            note = all("NOTE").joinToString("\n") { it.text },
            photo = first("PHOTO")?.let(::photo),
        )
    }

    /** N sırası: soyad; ad; ikinci ad; ön ek; son ek. */
    private fun nameOf(full: String, structured: String): String {
        if (full.isNotBlank()) return full
        val n = components(structured) + List(5) { "" }
        return listOf(n[3], n[1], n[2], n[0], n[4]).filter(String::isNotBlank).joinToString(" ")
    }

    private fun phoneType(types: Set<String>): Int {
        val work = "WORK" in types
        return when {
            "FAX" in types -> if (work) PHONE_FAX_WORK else PHONE_FAX_HOME
            "CELL" in types || "IPHONE" in types || "MOBILE" in types -> PHONE_MOBILE
            work -> PHONE_WORK
            "HOME" in types -> PHONE_HOME
            types.isEmpty() -> PHONE_MOBILE
            else -> PHONE_OTHER
        }
    }

    private fun placeType(types: Set<String>) = when {
        "WORK" in types -> WORK
        "HOME" in types -> HOME
        else -> OTHER
    }

    private val BIRTHDAY = Regex("^(\\d{4}|--)-?(\\d{2})-?(\\d{2})(?:[T ].*)?$")

    /** "19900512", "1990-05-12T00:00", "--0512" → "1990-05-12" / "--05-12". */
    fun birthday(text: String): String {
        val (year, month, day) = BIRTHDAY.find(text.trim())?.destructured ?: return ""
        if (month.toInt() !in 1..12 || day.toInt() !in 1..31) return ""
        return if (year == "--") "--$month-$day" else "$year-$month-$day"
    }

    private fun photo(line: Line): ByteArray? {
        val data = when {
            line.raw.startsWith("data:", ignoreCase = true) -> line.raw.substringAfter("base64,", "")
            line.base64 -> line.raw
            else -> "" // Adres olarak verilen fotoğraf indirilmez.
        }
        return if (data.isBlank()) null else runCatching { Base64.getMimeDecoder().decode(data) }.getOrNull()
    }

    /** Kaçışsız ";" ile ayrılmış parçalar. */
    private fun components(value: String): List<String> {
        val parts = ArrayList<String>()
        val part = StringBuilder()
        var i = 0
        while (i < value.length) {
            val c = value[i]
            if (c == '\\' && i + 1 < value.length) {
                part.append(c).append(value[++i])
            } else if (c == ';') {
                parts.add(unescape(part.toString()).trim())
                part.setLength(0)
            } else {
                part.append(c)
            }
            i++
        }
        return parts + unescape(part.toString()).trim()
    }

    private fun unescape(s: String): String {
        if ('\\' !in s) return s
        val out = StringBuilder()
        var i = 0
        while (i < s.length) {
            val c = s[i++]
            if (c != '\\' || i == s.length) {
                out.append(c)
                continue
            }
            when (val next = s[i++]) {
                'n', 'N' -> out.append('\n')
                '\\', ',', ';', ':' -> out.append(next)
                else -> out.append(c).append(next)
            }
        }
        return out.toString()
    }

    private fun unquote(s: String): ByteArray {
        val out = java.io.ByteArrayOutputStream()
        var i = 0
        while (i < s.length) {
            val code = if (s[i] == '=' && i + 2 < s.length) s.substring(i + 1, i + 3).toIntOrNull(16) else null
            if (code != null) {
                out.write(code)
                i += 3
            } else {
                out.write(s[i].code)
                i++
            }
        }
        return out.toByteArray()
    }

    private val ENCODINGS = setOf("QUOTED-PRINTABLE", "BASE64", "8BIT", "7BIT", "B")
    private val KNOWN_TYPES = setOf("CELL", "HOME", "WORK", "FAX", "IPHONE", "MOBILE")
}
