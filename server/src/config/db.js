const mysql = require("mysql2/promise");
require("dotenv").config();

const host = process.env.DB_HOST || "127.0.0.1";

const pool = mysql.createPool({
    host,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    timezone: "Z",

    allowPublicKeyRetrieval:
        process.env.NODE_ENV === "development" &&
        ["localhost", "127.0.0.1", "::1"].includes(host)
});

// Set UTC timezone for every new MySQL connection
pool.on("connection", (connection) => {
    connection.query(
        "SET SESSION time_zone = '+00:00'",
        (error) => {
            if (error) {
                console.error(
                    "UTC configuration failed:",
                    error.message
                );
                connection.destroy();
            }
        }
    );
});

module.exports = pool;