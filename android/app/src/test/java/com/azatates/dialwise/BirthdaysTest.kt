package com.azatates.dialwise

import com.azatates.dialwise.followup.Birthdays
import java.time.LocalDate
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class BirthdaysTest {
    @Test
    fun `yil bakilmaz, 29 Subat artik olmayan yilda 28 Subat olur`() {
        assertTrue(Birthdays.isToday("1990-05-12", LocalDate.of(2026, 5, 12)))
        assertTrue(Birthdays.isToday("--05-12", LocalDate.of(2026, 5, 12)))
        assertFalse(Birthdays.isToday("1990-05-12", LocalDate.of(2026, 5, 13)))
        assertTrue(Birthdays.isToday("2000-02-29", LocalDate.of(2026, 2, 28)))
        assertFalse(Birthdays.isToday("2000-02-29", LocalDate.of(2028, 2, 28)))
        assertTrue(Birthdays.isToday("2000-02-29", LocalDate.of(2028, 2, 29)))
        assertFalse(Birthdays.isToday("", LocalDate.of(2026, 5, 12)))
    }
}
