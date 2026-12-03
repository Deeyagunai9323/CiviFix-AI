require("dotenv").config();

const db = require("../src/config/db");
const { randomUUID } = require("crypto");

const {
    hashPassword
} = require("../src/config/security");

async function seedOfficer() {
    try {
        const email =
            process.env.OFFICER_EMAIL?.trim().toLowerCase();

        const password = process.env.OFFICER_PASSWORD;

        if (
            !email ||
            !password ||
            password.length < 12 ||
            Buffer.byteLength(password) > 72
        ) {
            throw new Error(
                "Set valid officer credentials in .env"
            );
        }

        const [existing] = await db.execute(
            `SELECT u.id FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE r.role_name = 'officer'`
        );

        if (existing.length) {
            console.log("Officer already exists");
            return;
        }

        const passwordHash = await hashPassword(password);

        await db.execute(
            `INSERT INTO users
             (id, role_id, full_name, email, password_hash)
             SELECT ?, id, ?, ?, ?
             FROM roles
             WHERE role_name = 'officer'`,
            [
                randomUUID(),
                process.env.OFFICER_NAME || "CiviFix Officer",
                email,
                passwordHash
            ]
        );

        console.log("Officer created successfully");

    } catch (error) {
        console.error("Officer creation failed:", error.code || error.message);
        process.exitCode = 1;
    } finally {
        await db.end();
    }
}

seedOfficer();