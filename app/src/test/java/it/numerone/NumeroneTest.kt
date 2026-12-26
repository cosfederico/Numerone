package it.numerone

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.random.Random

class NumeroneTest {
    @Test
    fun generatedNumbersHaveUniquePairs() {
        val random = Random(42)
        repeat(1000) {
            val n = generateNumerone(random)
            assertEquals(LENGTH, n.length)
            assertTrue(n.all(Char::isDigit))
            assertEquals(LENGTH / 2, n.chunked(2).toSet().size)
        }
    }

    @Test
    fun errorsAreCountedPerDigit() {
        val n = "12345678901234567890"
        assertTrue(Run(0, 0, n, n).correct)
        val wrong = Run(0, 0, n, "12345678901234567809")
        assertEquals(2, wrong.errors)
        assertFalse(wrong.ok(18))
        assertEquals(20, Run(0, 0, n, "").errors)
    }

    @Test
    fun goalIsReachedOnlyByCorrectFasterRun() {
        val n = "12345678901234567890"
        val goals = Goals(target = 20_000)
        assertEquals(goals, goals.after(Run(1, 19_000, n, ""))) // wrong digits
        assertEquals(goals, goals.after(Run(1, 20_000, n, n))) // not below target
        assertEquals(Goals(null, listOf(Reached(20_000, 1, 19_000))), goals.after(Run(1, 19_000, n, n)))
        assertEquals(Goals(), Goals().after(Run(1, 1, n, n))) // no target set
    }

    @Test
    fun namesAreSanitized() {
        assertEquals("Nicolò", validName("  Nicolò  "))
        assertEquals("D'Angelo-Rossi", validName("D'Angelo-Rossi"))
        assertEquals("scriptalertscript", validName("<script>alert(1)</script>"))
        assertEquals("Robert DROP TABLE--", validName("Robert\"); DROP TABLE;--"))
        assertEquals(null, validName("123 !!"))
        assertEquals(null, validName("  -- "))
        assertEquals(MAX_NAME, cleanName("a".repeat(100)).length)
        assertEquals("Ann ", cleanName("Ann\u0000\u202E  "))
    }

    @Test
    fun exportRoundTripsAndMergesWithoutLosingAnything() {
        val n = "12345678901234567890"
        val old = Data(listOf(Run(1, 10, n, n), Run(3, 30, n, "")), Goals(5, listOf(Reached(40, 3, 30))))
        val imported = parseExport(old.export())
        assertEquals(old, imported)
        val merged = Data(listOf(Run(2, 20, n, n)), Goals()).merge(imported)
        assertEquals(listOf(1L, 2L, 3L), merged.runs.map { it.time })
        assertEquals(old.goals, merged.goals)
        assertEquals(merged, merged.merge(imported)) // importing twice adds nothing
        assertEquals(9L, Data(emptyList(), Goals(9)).merge(imported).goals.target)
    }

    @Test
    fun importsWebExportsAndRejectsAnythingElse() {
        fun file(runs: String, goals: String = """{"target":null,"reached":[]}""") = """{"app":"numerone","runs":$runs,"goals":$goals}"""
        val run = """{"time":1,"millis":10,"number":"12345678901234567890","input":"12"}"""
        assertEquals(Data(listOf(Run(1, 10, "12345678901234567890", "12")), Goals()), parseExport(file("[$run]"))) // as web/core.js writes it
        listOf(
            "x", "{}", "[]", file("[null]"), file("[${run.replace("1234567890\"", "<b>\"")}]"), file("[${run.replace(":10", ":-1")}]"),
            file("[]", "null"), file("[]", """{"reached":[{}]}"""), file("[]").replace("numerone", "other"),
        ).forEach { assertThrows(it, Exception::class.java) { parseExport(it) } }
    }

    @Test
    fun formatsTime() {
        assertEquals("01:02.34", formatTime(62_345))
        assertEquals("−1.5s", formatDelta(-1_500))
    }
}
