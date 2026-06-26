package com.ritual.routes

import com.ritual.model.ActiveSessionDto
import com.ritual.model.EndSessionRequest
import com.ritual.model.StartSessionResponse
import com.ritual.repository.SessionRepository
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.call
import io.ktor.server.request.receiveNullable
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.route
import java.time.Duration
import java.time.LocalDateTime

fun Route.sessionRoutes(repository: SessionRepository) {
    route("/api/sessions") {

        // Начать новую сессию. Если активная уже есть — возвращаем её, чтобы не плодить дубликаты.
        post("/start") {
            val active = repository.findActiveSession()
            val (id, startedAt) = active ?: repository.startSession()
            call.respond(
                HttpStatusCode.OK,
                StartSessionResponse(sessionId = id, startedAt = startedAt.toString())
            )
        }

        // Узнать, есть ли незавершённая сессия — используется при загрузке страницы,
        // чтобы счётчик продолжил идти, а не сбросился при перезагрузке.
        get("/active") {
            val active = repository.findActiveSession()
            if (active == null) {
                call.respond(HttpStatusCode.NoContent)
            } else {
                val (id, startedAt) = active
                val elapsed = Duration.between(startedAt, LocalDateTime.now()).seconds
                call.respond(
                    HttpStatusCode.OK,
                    ActiveSessionDto(sessionId = id, startedAt = startedAt.toString(), elapsedSeconds = elapsed)
                )
            }
        }

        // Завершить сессию, заметка необязательна.
        post("/{id}/end") {
            val id = call.parameters["id"]?.toIntOrNull()
            if (id == null) {
                call.respond(HttpStatusCode.BadRequest, "Некорректный id сессии")
                return@post
            }
            val body = call.receiveNullable<EndSessionRequest>()
            val result = repository.endSession(id, body?.note)
            if (result == null) {
                call.respond(HttpStatusCode.NotFound, "Сессия не найдена")
            } else {
                call.respond(HttpStatusCode.OK, result)
            }
        }

        // Полная история завершённых сессий.
        get("/history") {
            call.respond(HttpStatusCode.OK, repository.listAll())
        }

        // Топ-3 самых длинных сессий.
        get("/top") {
            call.respond(HttpStatusCode.OK, repository.topThreeByDuration())
        }
    }
}
