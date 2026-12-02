const db = require("../config/db");
const { randomUUID } = require("crypto");

const {
    hashPassword,
    comparePassword,
    generateToken
} = require("../config/security");

const findUserByEmail = async (email) => {
    const [rows] = await db.execute(
        `SELECT u.*, r.role_name AS role
         FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE u.email = ?`,
        [email]
    );

    return rows[0];
};

const publicUser = (user) => ({
    id: user.id,
    fullName: user.full_name,
    email: user.email,
    phone: user.phone,
    address: user.address,
    avatar: user.avatar,
    role: user.role,
    active: Boolean(user.active),
    mustChangePassword:
        Boolean(user.must_change_password)
});

const createCitizen = async (data) => {
    const id = randomUUID();
    const passwordHash = await hashPassword(data.password);

    await db.execute(
        `INSERT INTO users
        (id, role_id, full_name, email, phone,
         password_hash, address, avatar)
        SELECT ?, id, ?, ?, ?, ?, ?, ?
        FROM roles
        WHERE role_name = 'citizen'`,
        [
            id,
            data.fullName,
            data.email,
            data.phone || null,
            passwordHash,
            data.address || null,
            data.avatar || null
        ]
    );

    return id;
};

const loginUser = async (email, password) => {
    const user = await findUserByEmail(email);

    if (!user || !user.active) return null;

    const valid = await comparePassword(
        password,
        user.password_hash
    );

    if (!valid) return null;

    const sessionId = randomUUID();

    await db.execute(
        `INSERT INTO auth_sessions
         (id, user_id, expires_at)
         VALUES (?, ?, DATE_ADD(
             UTC_TIMESTAMP(), INTERVAL 24 HOUR
         ))`,
        [sessionId, user.id]
    );

    return {
        token: generateToken(user, sessionId),
        user: publicUser(user)
    };
};

module.exports = {
    findUserByEmail,
    createCitizen,
    loginUser,
    publicUser
};