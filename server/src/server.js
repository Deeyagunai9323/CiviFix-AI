require("dotenv").config();

const app = require("./app");
const db = require("./config/db");

const PORT = process.env.PORT || 5000;

async function startServer() {
    try {
        if (
            !process.env.JWT_SECRET ||
            process.env.JWT_SECRET.length < 32
        ) {
            throw new Error("Configure a strong JWT_SECRET");
        }

        await db.query("SELECT 1");

        console.log("MySQL connected successfully");

        app.listen(PORT, () => {
            console.log(
                `CiviFix AI running on http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error(
            "Server startup failed:",
            error.code || error.message
        );

        process.exit(1);
    }
}

startServer();