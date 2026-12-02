const jwt = require("jsonwebtoken");
const User = require("../models/User");

function sendError(res, status, code, message) {
  return res.status(status).json({
    error: {
      code,
      message
    }
  });
}

async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const [scheme, token] = header.split(" ");

    if (scheme !== "Bearer" || !token) {
      return sendError(res, 401, "UNAUTHENTICATED", "Vui lòng đăng nhập để tiếp tục.");
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.id);

    if (!user) {
      return sendError(res, 401, "UNAUTHENTICATED", "Phiên đăng nhập không còn hợp lệ.");
    }

    req.user = user;
    next();
  } catch (error) {
    return sendError(res, 401, "UNAUTHENTICATED", "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return sendError(res, 403, "FORBIDDEN", "Bạn không có quyền quản trị.");
  }
  next();
}

module.exports = {
  protect,
  requireAdmin,
  sendError
};
