package com.ritual.db

import org.jetbrains.exposed.sql.Table
import org.jetbrains.exposed.sql.javatime.datetime

/**
 * Таблица сессий работы.
 * startedAt — момент, когда пользователь реально начал работать (после ритуала + таймера запуска).
 * endedAt — момент завершения сессии (null, если сессия ещё активна).
 * durationSeconds — посчитанная длительность в секундах, заполняется при завершении.
 * note — необязательное поле "что сделал за сессию".
 */
object Sessions : Table("sessions") {
    val id = integer("id").autoIncrement()
    val startedAt = datetime("started_at")
    val endedAt = datetime("ended_at").nullable()
    val durationSeconds = long("duration_seconds").nullable()
    val note = text("note").nullable()

    override val primaryKey = PrimaryKey(id)
}
