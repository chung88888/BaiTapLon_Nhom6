const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendError } = require("../middleware/auth");

const router = express.Router();

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isPhone(value) {
  return /^[0-9+\-\s()]{9,20}$/.test(value);
}

function publicUser(user) {
  return user.toJSON();
}

function signToken(user) {
  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/register", async (req, res, next) => {
  try {
    const fullName = String(req.body.fullName || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const phone = String(req.body.phone || "").trim();
    const password = String(req.body.password || "");

    if (!fullName || !email || !phone || !password) {
      return sendError(res, 400, "VALIDATION_ERROR", "Vui lòng nhập đầy đủ họ tên, email, số điện thoại và mật khẩu.");
    }
    if (!isEmail(email)) {
      return sendError(res, 400, "VALIDATION_ERROR", "Email không đúng định dạng.");
    }
    if (!isPhone(phone)) {
      return sendError(res, 400, "VALIDATION_ERROR", "Số điện thoại không đúng định dạng.");
    }
    if (password.length < 6) {
      return sendError(res, 400, "VALIDATION_ERROR", "Mật khẩu phải có ít nhất 6 ký tự.");
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return sendError(res, 409, "EMAIL_EXISTS", "Email này đã được đăng ký.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      fullName,
      email,
      phone,
      password: hashedPassword,
      role: "customer"
    });

    return res.status(201).json({
      message: "Tạo tài khoản thành công.",
      user: publicUser(user)
    });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");

    if (!email || !password) {
      return sendError(res, 400, "VALIDATION_ERROR", "Vui lòng nhập email và mật khẩu.");
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return sendError(res, 401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.");
    }

    const passwordMatches = await bcrypt.compare(password, user.password);
    if (!passwordMatches) {
      return sendError(res, 401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.");
    }

    return res.json({
      message: "Đăng nhập thành công.",
      token: signToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
