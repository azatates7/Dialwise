package com.azatates.dialwise.telecom

/** "0850 000 00 00;204": asıl numara ve sonrasında gönderilecek rakamlar. ',' kısa bekleme, ';' onay demektir. */
object PostDial {

    fun main(number: String): String = number.substring(0, cut(number)).trimEnd()

    fun rest(number: String): String = number.substring(cut(number))

    private fun cut(number: String): Int = number.indexOfAny(charArrayOf(',', ';')).takeIf { it >= 0 } ?: number.length
}
