package it.numerone

import org.json.JSONArray
import org.json.JSONObject

data class Data(val runs: List<Run>, val goals: Goals) {
    /** Adds [imported] to this data; on the same timestamp this one wins, so nothing is lost. */
    fun merge(imported: Data) = Data(
        (imported.runs + runs).associateBy { it.time }.values.sortedBy { it.time },
        Goals(
            goals.target ?: imported.goals.target,
            (imported.goals.reached + goals.reached).associateBy { it.time }.values.sortedBy { it.time },
        ),
    )
}

fun List<Run>.toJson() = JSONArray(map {
    JSONObject().put("time", it.time).put("millis", it.millis).put("number", it.number).put("input", it.input)
})

fun JSONArray.toRuns() = objects().map { Run(it.getLong("time"), it.getLong("millis"), it.getString("number"), it.getString("input")) }

fun Goals.toJson(): JSONObject = JSONObject().put("target", target).put("reached", JSONArray(reached.map {
    JSONObject().put("target", it.target).put("time", it.time).put("millis", it.millis)
}))

fun JSONObject.toGoals() = Goals(
    if (isNull("target")) null else getLong("target"),
    getJSONArray("reached").objects().map { Reached(it.getLong("target"), it.getLong("time"), it.getLong("millis")) },
)

private fun JSONArray.objects() = List(length()) { getJSONObject(it) }

/** The export file, in the same format as the web app's (web/core.js). */
fun Data.export() = JSONObject().put("app", "numerone").put("runs", runs.toJson()).put("goals", goals.toJson()).toString()

/** Parses an exported file; throws when anything in it is not what an export contains. */
fun parseExport(text: String): Data {
    val json = JSONObject(text)
    require(json.getString("app") == "numerone")
    val data = Data(json.getJSONArray("runs").toRuns(), json.getJSONObject("goals").toGoals())
    val numbers = data.runs.flatMap { listOf(it.time, it.millis) } +
        data.goals.reached.flatMap { listOf(it.target, it.time, it.millis) } + listOfNotNull(data.goals.target)
    require(numbers.all { it in 0..8_640_000_000_000_000 }) // the web app's date range
    require(data.runs.all { it.number.matches(Regex("[0-9]{$LENGTH}")) && it.input.matches(Regex("[0-9]{0,$LENGTH}")) })
    return data
}
