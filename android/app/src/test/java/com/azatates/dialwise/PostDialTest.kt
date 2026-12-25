package com.azatates.dialwise

import com.azatates.dialwise.telecom.CallerIcon
import com.azatates.dialwise.telecom.PostDial
import org.junit.Assert.assertEquals
import org.junit.Test

class PostDialTest {
    @Test
    fun `dahili numara asil numaradan ayrilir`() {
        assertEquals("08500000000", PostDial.main("08500000000;204"))
        assertEquals(";204", PostDial.rest("08500000000;204"))
        assertEquals(",,1;2", PostDial.rest("0850,,1;2"))
        assertEquals("0850", PostDial.main("0850"))
        assertEquals("", PostDial.rest("0850"))
    }

    @Test
    fun `renk sirasi uygulamadakiyle ayni`() = assertEquals(EXPECTED_TONE, CallerIcon.toneOf("Ayşe Yılmaz"))

    private companion object {
        // Avatar.tsx, toneOf("Ayşe Yılmaz", 7)
        const val EXPECTED_TONE = 2
    }
}
