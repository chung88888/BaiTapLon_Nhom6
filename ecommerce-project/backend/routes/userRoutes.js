const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const { Order } = require("../models/Order");
const { protect, requireAdmin, sendError } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, requireAdmin, async (_req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    const completedOrders = await Order.find({ status: "Hoàn thành" });
    const allOrders = await Order.find();

    const usersWithStats = users.map((user) => {
      const userJson = user.toJSON();
      const userOrders = allOrders.filter((order) => order.userId.toString() === user.id);
      const userCompletedOrders = completedOrders.filter((order) => order.userId.toString() === user.id);
      return {
        ...userJson,
        totalOrders: userOrders.length,
        completedOrders: userCompletedOrders.length,
        cancelledOrders: userOrders.filter((order) => order.status === "Đã hủy").length,
        totalSpending: userCompletedOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0)
      };
    });

    return res.json({ users: usersWithStats });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", protect, requireAdmin, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return sendError(res, 400, "VALIDATION_ERROR", "ID khách hàng không hợp lệ.");
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return sendError(res, 404, "NOT_FOUND", "Không tìm thấy khách hàng.");
    }
    if (user.role === "admin") {
      return sendError(res, 400, "ADMIN_DELETE_BLOCKED", "Không thể xóa tài khoản quản trị.");
    }

    await user.deleteOne();
    return res.json({ message: "Đã xóa khách hàng." });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
