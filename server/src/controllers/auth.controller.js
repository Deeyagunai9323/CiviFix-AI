const db = require("../config/db");
const auth = require("../services/auth.service");

const {
    hashPassword,
    comparePassword
} = require("../config/security");

const { isEmail } = require("validator");

const register = async (req, res, next) => {
    try {
        const {
            fullName,
            email,
            phone,
            password,
            confirmPassword,
            address,
            avatar
        } = req.body || {};

        if (
            typeof fullName !== "string" ||
            !fullName.trim() ||
            fullName.length > 80 ||
            typeof email !== "string" ||
            email.length > 254 ||
            !isEmail(email) ||
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password) > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter valid registration details"
            });
        }

        if ((phone != null && (typeof phone !== "string" || (phone.trim() && !/^\+?[0-9 ()-]{7,20}$/.test(phone.trim())))) ||
            (address != null && (typeof address !== "string" || address.length > 500)) ||
            (avatar != null && avatar !== "")) {
            return res.status(400).json({ success: false, message: "Invalid profile details; upload avatar after registration" });
        }

        if (password !== confirmPassword) {
            return res.status(400).json({
                success: false,
                message: "Passwords do not match"
            });
        }

        const normalizedEmail =
            email.trim().toLowerCase();

        const existing =
            await auth.findUserByEmail(normalizedEmail);

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const userId = await auth.createCitizen({
            fullName: fullName.trim(),
            email: normalizedEmail,
            phone,
            password,
            address,
            avatar: null
        });

        return res.status(201).json({
            success: true,
            message: "Citizen registered successfully",
            userId
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        return next(error);
    }
};

const login = async (req, res, next) => {
    try {
        const { email, password } = req.body || {};

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            email.length > 254 ||
            !email.trim() ||
            !password ||
            Buffer.byteLength(password) > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const result = await auth.loginUser(
            email.trim().toLowerCase(),
            password
        );

        if (!result) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials or inactive account"
            });
        }

        return res.json({
            success: true,
            message: "Login successful",
            ...result
        });

    } catch (error) {
        return next(error);
    }
};

const me = (req, res) => {
    return res.json({
        success: true,
        user: req.user
    });
};

const logout = async (req, res, next) => {
    try {
        await db.execute(
            `UPDATE auth_sessions
             SET revoked_at = UTC_TIMESTAMP()
             WHERE id = ? AND user_id = ?`,
            [req.sessionId, req.user.id]
        );

        res.json({
            success: true,
            message: "Logged out successfully"
        });
    } catch (error) {
        next(error);
    }
};

const changePassword = async (req, res, next) => {
    let connection;

    try {
        const {
            currentPassword,
            newPassword
        } = req.body || {};

        if (
            typeof currentPassword !== "string" ||
            typeof newPassword !== "string" ||
            newPassword.length < 8 ||
            Buffer.byteLength(newPassword) > 72 ||
            Buffer.byteLength(currentPassword) > 72 ||
            currentPassword === newPassword
        ) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid new password"
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [rows] = await connection.execute(
            `SELECT password_hash FROM users
             WHERE id = ? AND active = TRUE
             FOR UPDATE`,
            [req.user.id]
        );

        if (!rows.length || !(await comparePassword(
            currentPassword,
            rows[0].password_hash
        ))) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: "Incorrect current password"
            });
        }

        const hash = await hashPassword(newPassword);

        await connection.execute(
            `UPDATE users
             SET password_hash = ?,
                 must_change_password = FALSE
             WHERE id = ?`,
            [hash, req.user.id]
        );

        await connection.execute(
            `UPDATE auth_sessions
             SET revoked_at = UTC_TIMESTAMP()
             WHERE user_id = ?
             AND revoked_at IS NULL`,
            [req.user.id]
        );

        await connection.commit();

        res.json({
            success: true,
            message: "Password changed. Please login again."
        });

    } catch (error) {
        if (connection) await connection.rollback();
        next(error);
    } finally {
        if (connection) connection.release();
    }
};

module.exports = {
    register,
    login,
    me,
    logout,
    changePassword
};