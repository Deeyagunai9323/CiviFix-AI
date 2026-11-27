const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const db = require("../config/database");

// ============================================
// REGISTER CITIZEN
// ============================================

const register = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      password,
      address,
    } = req.body;

    // Validation
    if (!fullName || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, phone and password are required",
      });
    }

    // Check existing phone
    const [existingUser] = await db.execute(
      "SELECT id FROM users WHERE phone = ?",
      [phone]
    );

    if (existingUser.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Phone number already registered",
      });
    }

    // Check email
    if (email) {
      const [existingEmail] = await db.execute(
        "SELECT id FROM users WHERE email = ?",
        [email]
      );

      if (existingEmail.length > 0) {
        return res.status(409).json({
          success: false,
          message: "Email already registered",
        });
      }
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert citizen
    const [result] = await db.execute(
      `INSERT INTO users
      (
        full_name,
        email,
        phone,
        password_hash,
        role_id,
        address
      )
      VALUES (?, ?, ?, ?, 1, ?)`,
      [
        fullName,
        email || null,
        phone,
        passwordHash,
        address || null,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Citizen registered successfully",
      userId: result.insertId,
    });
  } catch (error) {
    console.error("Register error:", error);

    return res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
};

// ============================================
// LOGIN CITIZEN
// ============================================

const login = async (req, res) => {
  try {
    const {
      phone,
      password,
    } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Phone and password are required",
      });
    }

    const [users] = await db.execute(
      `SELECT
        u.id,
        u.full_name,
        u.email,
        u.phone,
        u.password_hash,
        u.address,
        r.role_name
      FROM users u
      JOIN roles r
        ON u.role_id = r.id
      WHERE u.phone = ?`,
      [phone]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid phone number or password",
      });
    }

    const user = users[0];

    const passwordMatch = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!passwordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid phone number or password",
      });
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role_name,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      }
    );

    return res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role_name,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
};

module.exports = {
  register,
  login,
};