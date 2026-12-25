package com.azatates.dialwise

import com.azatates.dialwise.telecom.IncomingAlert.needsBanner
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class IncomingAlertTest {
    @Test
    fun `arama ekrani gorunurken ustten bildirim cikmaz`() {
        assertFalse(needsBanner(visible = true, locked = false, screenFailed = false))
        assertFalse(needsBanner(visible = true, locked = true, screenFailed = false))
        assertFalse(needsBanner(visible = true, locked = true, screenFailed = true))
    }

    @Test
    fun `kilitliyken yalnizca arama ekrani acilamazsa cikar`() {
        assertFalse(needsBanner(visible = false, locked = true, screenFailed = false))
        assertTrue(needsBanner(visible = false, locked = true, screenFailed = true))
    }

    @Test
    fun `telefon kullanilirken cikar`() = assertTrue(needsBanner(visible = false, locked = false, screenFailed = false))
}
