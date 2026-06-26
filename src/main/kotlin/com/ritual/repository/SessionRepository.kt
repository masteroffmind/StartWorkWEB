package com.ritual.repository

import com.ritual.db.Sessions
import com.ritual.model.SessionDto
import org.jetbrains.exposed.sql.ResultRow
import org.jetbrains.exposed.sql.SortOrder
import org.jetbrains.exposed.sql.and
import org.jetbrains.exposed.sql.insert
import org.jetbrains.exposed.sql.selectAll
import org.jetbrains.exposed.sql.transactions.transaction
import org.jetbrains.exposed.sql.update
import java.time.Duration
import java.time.LocalDateTime

class SessionRepository {

    /** Создаёт новую сессию с моментом старта = сейчас (на сервере, не на клиенте). */
    fun startSession(): Pair<Int, LocalDateTime> = transaction {
        val now = LocalDateTime.now()
        val id = Sessions.insert {
            it[startedAt] = now
        } get Sessions.id
        id to now
    }

    /** Возвращает активную (не завершённую) сессию, если она есть — нужно для восстановления счётчика после перезагрузки страницы. */
    fun findActiveSession(): Pair<Int, LocalDateTime>? = transaction {
        Sessions.selectAll()
            .where { Sessions.endedAt.isNull() }
            .orderBy(Sessions.startedAt, SortOrder.DESC)
            .limit(1)
            .firstOrNull()
            ?.let { it[Sessions.id] to it[Sessions.startedAt] }
    }

    /** Завершает сессию: фиксирует время окончания, считает длительность, сохраняет заметку. */
    fun endSession(sessionId: Int, note: String?): SessionDto? = transaction {
        val row = Sessions.selectAll().where { Sessions.id eq sessionId }.firstOrNull() ?: return@transaction null
        val startedAt = row[Sessions.startedAt]
        val now = LocalDateTime.now()
        val durationSeconds = Duration.between(startedAt, now).seconds

        Sessions.update({ Sessions.id eq sessionId }) {
            it[endedAt] = now
            it[Sessions.durationSeconds] = durationSeconds
            it[Sessions.note] = note?.takeIf { n -> n.isNotBlank() }
        }

        SessionDto(
            id = sessionId,
            startedAt = startedAt.toString(),
            endedAt = now.toString(),
            durationSeconds = durationSeconds,
            note = note
        )
    }

    /** Полная история сессий, самые новые сверху. */
    fun listAll(): List<SessionDto> = transaction {
        Sessions.selectAll()
            .where { Sessions.endedAt.isNotNull() }
            .orderBy(Sessions.startedAt, SortOrder.DESC)
            .map { it.toDto() }
    }

    /** Топ-3 самых длинных завершённых сессий — для "рекордов вовлечённости". */
    fun topThreeByDuration(): List<SessionDto> = transaction {
        Sessions.selectAll()
            .where { Sessions.endedAt.isNotNull() and Sessions.durationSeconds.isNotNull() }
            .orderBy(Sessions.durationSeconds, SortOrder.DESC)
            .limit(3)
            .map { it.toDto() }
    }
}

private fun ResultRow.toDto() = SessionDto(
    id = this[Sessions.id],
    startedAt = this[Sessions.startedAt].toString(),
    endedAt = this[Sessions.endedAt]?.toString(),
    durationSeconds = this[Sessions.durationSeconds],
    note = this[Sessions.note]
)
