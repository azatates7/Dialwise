package com.azatates.dialwise.transfer

import android.content.Context
import android.net.Uri
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.InputStream

/** İçe aktarılacak veya paylaşılacak .vcf dosyasının önbellekteki kopyası; bir sonraki kullanımda silinir. */
object ImportFile {

    private const val MAX_BYTES = 50 * 1024 * 1024

    /** İçe aktarma onayını bekleyen dosya. Paylaşılan klasörde değildir. */
    fun pending(context: Context) = File(context.cacheDir, "pending.vcf")

    /** FileProvider yalnızca bu klasörü açabilir. */
    fun shared(context: Context) = File(context.cacheDir, "import/contacts.vcf").apply { parentFile?.mkdirs() }

    fun copy(context: Context, uri: Uri) = pending(context).writeBytes(read(context, uri))

    fun read(context: Context, uri: Uri): ByteArray =
        checkNotNull(context.contentResolver.openInputStream(uri)) { "Could not open the file" }.use { it.readLimited() }

    /** Yanlışlıkla seçilen büyük bir dosya belleği doldurmasın. */
    private fun InputStream.readLimited(): ByteArray {
        val out = ByteArrayOutputStream()
        val buffer = ByteArray(64 * 1024)
        while (true) {
            val n = read(buffer)
            if (n < 0) return out.toByteArray()
            out.write(buffer, 0, n)
            require(out.size() <= MAX_BYTES) { "The file is too large" }
        }
    }
}
