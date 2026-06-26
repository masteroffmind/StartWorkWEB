package com.ritual

import com.ritual.db.configureDatabase
import com.ritual.repository.SessionRepository
import com.ritual.routes.sessionRoutes
import io.ktor.serialization.kotlinx.json.json
import io.ktor.server.application.Application
import io.ktor.server.application.install
import io.ktor.server.engine.embeddedServer
import io.ktor.server.http.content.staticResources
import io.ktor.server.netty.Netty
import io.ktor.server.plugins.contentnegotiation.ContentNegotiation
import io.ktor.server.plugins.cors.routing.CORS
import io.ktor.server.plugins.statuspages.StatusPages
import io.ktor.server.response.respondText
import io.ktor.server.routing.routing
import io.ktor.http.HttpStatusCode
import kotlinx.serialization.json.Json

fun main() {
    embeddedServer(Netty, port = 8080, host = "0.0.0.0", module = Application::module)
        .start(wait = true)
}

fun Application.module() {
    install(ContentNegotiation) {
        json(Json { prettyPrint = true; ignoreUnknownKeys = true })
    }

    install(CORS) {
        anyHost()
    }

    install(StatusPages) {
        exception<Throwable> { call, cause ->
            call.respondText(
                text = "Внутренняя ошибка: ${cause.message}",
                status = HttpStatusCode.InternalServerError
            )
        }
    }

    configureDatabase()
    val sessionRepository = SessionRepository()

    routing {
        sessionRoutes(sessionRepository)
        staticResources("/", "static") {
            default("index.html")
        }
    }
}
