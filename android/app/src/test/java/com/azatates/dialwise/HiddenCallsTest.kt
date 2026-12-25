package com.azatates.dialwise

import android.telecom.TelecomManager
import com.azatates.dialwise.telecom.HiddenCalls.decide
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class HiddenCallsTest {
    private val hidden = TelecomManager.PRESENTATION_RESTRICTED
    private val hour = 3_600_000L
    private val never = System.currentTimeMillis()

    @Test
    fun `yalnizca ayar acikken ve numara gizliyken engellenir`() {
        assertTrue(decide(true, hidden, false, never))
        assertFalse(decide(false, hidden, false, never))
        assertFalse(decide(true, TelecomManager.PRESENTATION_ALLOWED, false, never))
        assertFalse(decide(true, TelecomManager.PRESENTATION_UNKNOWN, false, never))
    }

    @Test
    fun `acil cagri sirasinda ve sonraki 48 saatte engellenmez`() {
        assertFalse(decide(true, hidden, true, never))
        assertFalse(decide(true, hidden, false, hour))
        assertFalse(decide(true, hidden, false, 47 * hour))
        assertTrue(decide(true, hidden, false, 49 * hour))
    }
}
