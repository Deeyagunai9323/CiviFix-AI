const db = require("../../config/db");
const { randomUUID } = require("crypto");
const { isEmail } = require("validator");

const {
    hashPassword
} = require("../../config/security");

const createAdmin = async (req, res, next) => {
    let connection;

    try {
        const {
            fullName,
            email,
            password,
            confirmPassword
        } = req.body;

        if (
            typeof fullName !== "string" ||
            !fullName.trim() ||
            fullName.length > 80 ||
            typeof email !== "string" ||
            email.length > 254 ||
            !isEmail(email) ||
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password) > 72 ||
            password !== confirmPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid admin details"
            });
        }

        const id = randomUUID();
        const hash = await hashPassword(password);

        connection = await db.getConnection();
        await connection.beginTransaction();

        await connection.execute(
            `INSERT INTO users
             (id, role_id, full_name, email,
              password_hash, created_by,
              must_change_password)
             SELECT ?, id, ?, ?, ?, ?, TRUE
             FROM roles
             WHERE role_name = 'admin'`,
            [
                id,
                fullName.trim(),
                email.trim().toLowerCase(),
                hash,
                req.user.id
            ]
        );

        await connection.execute(
            `INSERT INTO audit_logs
             (actor_id, action, target_type, target_id)
             VALUES (?, 'ADMIN_CREATED', 'USER', ?)`,
            [req.user.id, id]
        );

        await connection.commit();

        res.status(201).json({
            success: true,
            message: "Admin created successfully",
            userId: id
        });

    } catch (error) {
        if (connection) await connection.rollback();

        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }

        next(error);

    } finally {
        if (connection) connection.release();
    }
};

const getAdmins = async (req, res, next) => {
    try {
        const [admins] = await db.execute(
            `SELECT
                u.id,
                u.full_name AS fullName,
                u.email,
                u.phone,
                u.active,
                u.created_at AS createdAt,
                r.role_name AS role
             FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE r.role_name = 'admin'
             ORDER BY u.created_at DESC`
        );

        res.json({
            success: true,
            data: admins.map(admin => ({
                ...admin,
                active: Boolean(admin.active)
            }))
        });

    } catch (error) {
        next(error);
    }
};

const updateAdminStatus = async (req, res, next) => {
    let connection;

    try {
        const { id } = req.params;
        const { active } = req.body;

        if (typeof active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Active must be true or false"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT u.id FROM users u
             JOIN roles r ON u.role_id = r.id
             WHERE u.id = ?
             AND r.role_name = 'admin'
             FOR UPDATE`,
            [id]
        );

        if (!rows.length) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: "Admin not found"
            });
        }

        await connection.execute(
            "UPDATE users SET active = ? WHERE id = ?",
            [active, id]
        );

        if (!active) {
            await connection.execute(
                `UPDATE auth_sessions
                 SET revoked_at = UTC_TIMESTAMP()
                 WHERE user_id = ?
                 AND revoked_at IS NULL`,
                [id]
            );
        }

        await connection.execute(
            `INSERT INTO audit_logs
             (actor_id, action, target_type, target_id)
             VALUES (?, ?, 'USER', ?)`,
            [
                req.user.id,
                active
                    ? "ADMIN_REACTIVATED"
                    : "ADMIN_DEACTIVATED",
                id
            ]
        );

        await connection.commit();

        res.json({
            success: true,
            message: active
                ? "Admin reactivated"
                : "Admin deactivated"
        });

    } catch (error) {
        if (connection) await connection.rollback();
        next(error);

    } finally {
        if (connection) connection.release();
    }
};

module.exports = {
    createAdmin,
    getAdmins,
    updateAdminStatus
};