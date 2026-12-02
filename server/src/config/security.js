const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const hashPassword = (password) => {
    return bcrypt.hash(password, 12);
};

const comparePassword = (password, hash) => {
    return bcrypt.compare(password, hash);
};

const generateToken = (user, sessionId) => {
    return jwt.sign(
        {
            id: user.id,
            role: user.role,
            sid: sessionId
        },
        process.env.JWT_SECRET,
        {
            algorithm: "HS256",
            expiresIn: "24h"
        }
    );
};

module.exports = {
    hashPassword,
    comparePassword,
    generateToken
};