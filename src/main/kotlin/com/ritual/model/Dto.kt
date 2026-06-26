package com.ritual.model

import kotlinx.serialization.Serializable

/** Тело запроса на старт новой сессии. Момент старта фиксируется на сервере. */
@Serializable
data class StartSessionResponse(
    val sessionId: Int,
    val startedAt: String
)

/** Тело запроса на завершение сессии — заметка необязательна. */
@Serializable
data class EndSessionRequest(
    val note: String? = null
)

/** Представление одной сессии для фронтенда (история, топ-3). */
@Serializable
data class SessionDto(
    val id: Int,
    val startedAt: String,
    val endedAt: String?,
    val durationSeconds: Long?,
    val note: String?
)

/** Текущая активная сессия — для восстановления счётчика при перезагрузке страницы. */
@Serializable
data class ActiveSessionDto(
    val sessionId: Int,
    val startedAt: String,
    val elapsedSeconds: Long
)
