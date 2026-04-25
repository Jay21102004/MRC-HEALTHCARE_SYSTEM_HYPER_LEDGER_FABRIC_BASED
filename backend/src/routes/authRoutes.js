const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { authRequired } = require("../middleware/auth");
const { authRateLimiter } = require("../config/security");
const { ROLE_MSP_MAP } = require("../utils/roleMap");

const router = express.Router();

router.post("/register", authRateLimiter, async (req, res) => {
  try {
    const { name, email, password, role, fabricEnrollmentId, mfaEnabled } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: "Email already exists" });
    }

    if (!ROLE_MSP_MAP[role]) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
      fabricEnrollmentId: fabricEnrollmentId || "appUser",
      fabricMspId: ROLE_MSP_MAP[role],
      mfaEnabled: !!mfaEnabled
    });

    return res.status(201).json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      fabricEnrollmentId: user.fabricEnrollmentId,
      fabricMspId: user.fabricMspId
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.post("/login", authRateLimiter, async (req, res) => {
  try {
    const { email, password, otp } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.mfaEnabled && otp !== "123456") {
      return res.status(401).json({ message: "MFA code required" });
    }

    const accessToken = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name,
        fabricEnrollmentId: user.fabricEnrollmentId,
        fabricMspId: user.fabricMspId
      },
      process.env.JWT_SECRET,
      { expiresIn: "20m" }
    );

    const refreshToken = jwt.sign(
      {
        id: user._id,
        role: user.role
      },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.json({ accessToken, refreshToken });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.post("/refresh", async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ message: "Missing refresh token" });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "User not found" });
    }

    const accessToken = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name,
        fabricEnrollmentId: user.fabricEnrollmentId,
        fabricMspId: user.fabricMspId
      },
      process.env.JWT_SECRET,
      { expiresIn: "20m" }
    );

    return res.json({ accessToken });
  } catch (_error) {
    return res.status(401).json({ message: "Invalid refresh token" });
  }
});

router.get("/users", authRequired, async (_req, res) => {
  const users = await User.find({}, "name email role").sort({ createdAt: -1 });
  return res.json(users);
});

module.exports = router;
