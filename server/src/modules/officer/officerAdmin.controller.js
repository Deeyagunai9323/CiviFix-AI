const db = require("../../config/db");
const { randomUUID } = require("crypto");
const { isEmail } = require("validator");

const {
    hashPassword
} = require("../../config/security");


// CREATE CENTRAL ADMIN
const createAdmin = async (req, res, next) => {
    let connection;

    try {
        const {
            fullName,
            email,
            password,
            confirmPassword
        } = req.body;

        // Validate Admin details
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

        // Prevent multiple active Central Admin accounts
        const [activeAdmins] = await connection.execute(`
            SELECT u.id
            FROM users u
            JOIN roles r ON r.id = u.role_id
            WHERE r.role_name = 'admin'
            AND u.active = 1
            LIMIT 1
        `);

        if (activeAdmins.length) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: "A Central Admin account already exists."
            });
        }

        // Create Admin account
        await connection.execute(
            `INSERT INTO users
             (
                id,
                role_id,
                full_name,
                email,
                password_hash,
                created_by,
                must_change_password
             )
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

        // Record audit log
        await connection.execute(
            `INSERT INTO audit_logs
             (actor_id, action, target_type, target_id)
             VALUES (?, 'ADMIN_CREATED', 'USER', ?)`,
            [req.user.id, id]
        );

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: "Central Admin created successfully",
            userId: id
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        if (error.code === "ER_DUP_ENTRY") {

            if (
                String(error.message)
                    .includes("uq_single_active_admin")
            ) {
                return res.status(409).json({
                    success: false,
                    message: "A Central Admin account already exists."
                });
            }

            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }

        next(error);

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// GET ALL ADMIN ACCOUNTS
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

        return res.json({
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


// ACTIVATE OR DEACTIVATE ADMIN
const updateAdminStatus = async (req, res, next) => {
    let connection;

    try {
        const { id } = req.params;
        const { active } = req.body;

        // Validate status
        if (typeof active !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Active must be true or false"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Find and lock Admin account
        const [rows] = await connection.execute(
            `SELECT u.id
             FROM users u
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

        // Prevent activating a second Central Admin
        if (active === true) {

            const [activeAdmins] = await connection.execute(
                `SELECT u.id
                 FROM users u
                 JOIN roles r ON r.id = u.role_id
                 WHERE r.role_name = 'admin'
                 AND u.active = 1
                 AND u.id <> ?
                 LIMIT 1`,
                [id]
            );

            if (activeAdmins.length) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message:
                        "Another Central Admin account is already active."
                });
            }
        }

        // Prevent deactivation while operational work
        // is still assigned to this Admin
        if (active === false) {

            const [pendingComplaints] = await connection.execute(
                `SELECT id
                 FROM complaints
                 WHERE admin_id = ?
                 AND status NOT IN (
                    'Resolved',
                    'Closed',
                    'Rejected'
                 )
                 LIMIT 1`,
                [id]
            );

            const [activeAssignments] = await connection.execute(
                `SELECT id
                 FROM assignments
                 WHERE admin_id = ?
                 AND status IN ('Assigned', 'In progress')
                 LIMIT 1`,
                [id]
            );

            const [pendingReviews] = await connection.execute(
                `SELECT id
                 FROM reviews
                 WHERE requested_by = ?
                 AND decision = 'Pending'
                 LIMIT 1`,
                [id]
            );

            if (
                pendingComplaints.length ||
                activeAssignments.length ||
                pendingReviews.length
            ) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message:
                        "Cannot deactivate Admin with outstanding complaints, assignments or reviews."
                });
            }
        }

        // Update Admin account status
        await connection.execute(
            "UPDATE users SET active = ? WHERE id = ?",
            [active, id]
        );

        // Revoke sessions when Admin is deactivated
        if (!active) {
            await connection.execute(
                `UPDATE auth_sessions
                 SET revoked_at = UTC_TIMESTAMP()
                 WHERE user_id = ?
                 AND revoked_at IS NULL`,
                [id]
            );
        }

        // Record audit log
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

        return res.json({
            success: true,
            message: active
                ? "Central Admin reactivated"
                : "Central Admin deactivated"
        });

    } catch (error) {
        if (connection) {
            await connection.rollback();
        }

        if (
            error.code === "ER_DUP_ENTRY" &&
            String(error.message)
                .includes("uq_single_active_admin")
        ) {
            return res.status(409).json({
                success: false,
                message:
                    "Another Central Admin account is already active."
            });
        }

        next(error);

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


module.exports = {
    createAdmin,
    getAdmins,
    updateAdminStatus
};