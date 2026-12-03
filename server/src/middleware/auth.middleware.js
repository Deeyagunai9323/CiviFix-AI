const jwt = require("jsonwebtoken");
const { validClaims } = require("./security.middleware");
const db = require("../config/db");

const {
    publicUser
} = require("../services/auth.service");

async function authenticateToken(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({
            success: false,
            message: "Authentication required"
        });
    }

    const token = header.slice(7);
    let decoded;

    try {
        decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ["HS256"] }
        );
    } catch {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }

    if (!validClaims(decoded)) return res.status(401).json({ success: false, message: "Invalid or expired token" });

    try {
        const [rows] = await db.execute(
            `SELECT u.id,u.full_name,u.email,u.phone,u.address,u.avatar,u.active,u.must_change_password,r.role_name AS role
             FROM auth_sessions s
             JOIN users u ON s.user_id = u.id
             JOIN roles r ON u.role_id = r.id
             WHERE s.id = ?
             AND u.id = ?
             AND u.active = TRUE
             AND s.revoked_at IS NULL
             AND s.expires_at > UTC_TIMESTAMP()`,
            [decoded.sid, decoded.id]
        );

        if (!rows.length) {
            return res.status(401).json({
                success: false,
                message: "Session expired or account inactive"
            });
        }

        req.user = publicUser(rows[0]);
        req.sessionId = decoded.sid;

        next();

    } catch (error) {
        next(error);
    }
}

module.exports = { authenticateToken };