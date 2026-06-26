package com.ritual.db

import com.zaxxer.hikari.HikariConfig
import com.zaxxer.hikari.HikariDataSource
import io.ktor.server.application.Application
import io.ktor.server.config.tryGetString
import org.jetbrains.exposed.sql.Database
import org.jetbrains.exposed.sql.SchemaUtils
import org.jetbrains.exposed.sql.transactions.transaction

/**
 * Поднимает пул соединений к Postgres и накатывает схему (создаёт таблицу sessions, если её нет).
 * Параметры берутся из application.conf (секция database { ... }).
 */
fun Application.configureDatabase(): Database {
    val config = environment.config

    val jdbcUrl = config.tryGetString("database.jdbcUrl") ?: "jdbc:postgresql://localhost:5432/ritual"
    val user = config.tryGetString("database.user") ?: "ritual_user"
    val password = config.tryGetString("database.password") ?: "ritual_pass"
    val driver = config.tryGetString("database.driver") ?: "org.postgresql.Driver"

    val hikariConfig = HikariConfig().apply {
        this.jdbcUrl = jdbcUrl
        this.username = user
        this.password = password
        this.driverClassName = driver
        this.maximumPoolSize = 10
        this.isAutoCommit = false
        this.transactionIsolation = "TRANSACTION_READ_COMMITTED"
    }

    val dataSource = HikariDataSource(hikariConfig)
    val database = Database.connect(dataSource)

    transaction(database) {
        SchemaUtils.create(Sessions)
    }

    return database
}
