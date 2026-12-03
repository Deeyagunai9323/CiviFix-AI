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

// One dummy bcrypt comparison for nonexistent accounts, too. No real credential.
let dummyHash;
const loginUser = async (email, password) => {
    const user = await findUserByEmail(email);
    if (!user) {
        dummyHash ||= hashPassword(randomUUID());
        await comparePassword(password, await dummyHash);
        return null;
    }
    const valid = await comparePassword(password, user.password_hash);
    if (!valid || !user.active) return null;
    const c = await db.getConnection();
    try {
        await c.beginTransaction();
        const [locked] = await c.execute(`SELECT u.*, r.role_name AS role
            FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=? FOR UPDATE`, [user.id]);
        const current = locked[0];
        if (!current || !current.active || current.password_hash !== user.password_hash) {
            await c.rollback(); return null;
        }
        const sessionId = randomUUID();
        const token = generateToken(current, sessionId);
        await c.execute(`INSERT INTO auth_sessions (id,user_id,expires_at)
            VALUES (?,?,DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR))`, [sessionId,current.id]);
        await c.commit();
        return { token, user: publicUser(current) };
    } catch (e) { await c.rollback().catch(()=>{}); throw e; }
    finally { c.release(); }
};

module.exports = {
    findUserByEmail,
    createCitizen,
    loginUser,
    publicUser
};