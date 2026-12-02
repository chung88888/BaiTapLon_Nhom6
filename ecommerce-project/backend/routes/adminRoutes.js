const express = require("express");
const mongoose = require("mongoose");
const User = require("../models/User");
const {
  Order,
  OrderStatusHistory,
  orderStatuses,
  warehouseLocation,
  normalizeStatus
} = require("../models/Order");
const { protect, requireAdmin, sendError } = require("../middleware/auth");

const router = express.Router();

function createMapLink(latitude, longitude) {
  if (latitude === null || longitude === null || latitude === undefined || longitude === undefined) return "";
  const lat = Number(latitude).toFixed(6);
  const lng = Number(longitude).toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
}

function normalizeCoordinate(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? Number(number.toFixed(6)) : null;
}

function normalizeLocation(input = {}, fallback = {}) {
  const latitude = normalizeCoordinate(input.latitude ?? input.lat ?? fallback.latitude);
  const longitude = normalizeCoordinate(input.longitude ?? input.lng ?? fallback.longitude);
  return {
    latitude,
    longitude,
    label: String(input.label || fallback.label || ""),
    mapLink: String(input.mapLink || (latitude !== null && longitude !== null ? createMapLink(latitude, longitude) : ""))
  };
}

async function addStatusHistory(order, status, note = "", location = {}) {
  const nextStatus = normalizeStatus(status);
  const nextLocation = normalizeLocation(location, order.currentLocation || warehouseLocation);
  const entry = {
    status: nextStatus,
    note: String(note || ""),
    location: nextLocation,
    createdAt: new Date()
  };

  order.status = nextStatus;
  order.currentLocation = nextLocation;
  order.statusHistory.push(entry);
  await OrderStatusHistory.create({
    orderId: order._id,
    ...entry
  });
  await order.save();
  return entry;
}

function deliveredOrders(orders) {
  return orders.filter((order) => normalizeStatus(order.status) === "Delivered successfully");
}

function dateKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}

function monthKey(date) {
  return new Date(date).toISOString().slice(0, 7);
}

function getDateBounds(query) {
  const start = query.startDate ? new Date(query.startDate) : null;
  const end = query.endDate ? new Date(query.endDate) : null;
  return {
    start: start && !Number.isNaN(start.getTime()) ? start : null,
    end: end && !Number.isNaN(end.getTime()) ? end : null
  };
}

function filterOrdersByDate(orders, query) {
  const { start, end } = getDateBounds(query);
  return orders.filter((order) => {
    const createdAt = new Date(order.createdAt);
    if (start && createdAt < start) return false;
    if (end) {
      const inclusiveEnd = new Date(end);
      inclusiveEnd.setHours(23, 59, 59, 999);
      if (createdAt > inclusiveEnd) return false;
    }
    return true;
  });
}

function buildTopProducts(orders) {
  const sales = new Map();
  orders.forEach((order) => {
    order.products.forEach((item) => {
      const current = sales.get(item.productId) || {
        productId: item.productId,
        name: item.name,
        category: item.category || "Uncategorized",
        quantity: 0,
        revenue: 0
      };
      current.quantity += Number(item.quantity || 0);
      current.revenue += Number(item.lineTotal || item.price * item.quantity || 0);
      sales.set(item.productId, current);
    });
  });
  return [...sales.values()].sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue).slice(0, 5);
}

function buildRevenueByCategory(orders) {
  const categories = new Map();
  orders.forEach((order) => {
    order.products.forEach((item) => {
      const category = item.category || "Uncategorized";
      categories.set(category, (categories.get(category) || 0) + Number(item.lineTotal || item.price * item.quantity || 0));
    });
  });
  return [...categories.entries()]
    .map(([category, revenue]) => ({ category, revenue }))
    .sort((a, b) => b.revenue - a.revenue);
}

function buildRevenueRows(orders, keyFn, labelName) {
  const revenue = new Map();
  orders.forEach((order) => {
    const key = keyFn(order.createdAt);
    revenue.set(key, (revenue.get(key) || 0) + Number(order.totalPrice || 0));
  });
  return [...revenue.entries()]
    .map(([label, total]) => ({ [labelName]: label, revenue: total }))
    .sort((a, b) => String(a[labelName]).localeCompare(String(b[labelName])));
}

function buildStatusRows(orders) {
  return orderStatuses.map((status) => ({
    status,
    count: orders.filter((order) => normalizeStatus(order.status) === status).length
  }));
}

router.use(protect, requireAdmin);

router.get("/orders", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const status = req.query.status ? normalizeStatus(req.query.status) : "";
    const filter = {};

    if (status && orderStatuses.includes(status)) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { customerName: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } }
      ];
      if (mongoose.isValidObjectId(search)) {
        filter.$or.push({ _id: search });
      }
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    next(error);
  }
});

router.get("/orders/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return sendError(res, 400, "VALIDATION_ERROR", "ID đơn hàng không hợp lệ.");
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return sendError(res, 404, "NOT_FOUND", "Không tìm thấy đơn hàng.");
    }
    return res.json({ order });
  } catch (error) {
    next(error);
  }
});

router.put("/orders/:id/status", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return sendError(res, 400, "VALIDATION_ERROR", "ID đơn hàng không hợp lệ.");
    }
    const nextStatus = normalizeStatus(req.body.status);
    if (!orderStatuses.includes(nextStatus)) {
      return sendError(res, 400, "VALIDATION_ERROR", "Trạng thái đơn hàng không hợp lệ.");
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return sendError(res, 404, "NOT_FOUND", "Không tìm thấy đơn hàng.");
    }

    await addStatusHistory(order, nextStatus, req.body.note || "Quản trị viên đã cập nhật trạng thái đơn hàng.", req.body.location || order.currentLocation);
    return res.json({ message: "Đã cập nhật trạng thái đơn hàng.", order });
  } catch (error) {
    next(error);
  }
});

router.put("/orders/:id/location", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return sendError(res, 400, "VALIDATION_ERROR", "ID đơn hàng không hợp lệ.");
    }
    const order = await Order.findById(req.params.id);
    if (!order) {
      return sendError(res, 404, "NOT_FOUND", "Không tìm thấy đơn hàng.");
    }

    const nextLocation = normalizeLocation(req.body, order.currentLocation || warehouseLocation);
    if (nextLocation.latitude === null || nextLocation.longitude === null) {
      return sendError(res, 400, "VALIDATION_ERROR", "Vui lòng nhập tọa độ giao hàng hợp lệ.");
    }

    order.currentLocation = nextLocation;
    await addStatusHistory(order, order.status, req.body.note || "Quản trị viên đã cập nhật vị trí giao hàng.", nextLocation);
    return res.json({ message: "Đã cập nhật vị trí giao hàng.", order });
  } catch (error) {
    next(error);
  }
});

router.get("/statistics", async (req, res, next) => {
  try {
    const orders = filterOrdersByDate(await Order.find(), req.query);
    const users = await User.countDocuments();
    const successful = deliveredOrders(orders);
    const today = new Date().toISOString().slice(0, 10);
    const month = new Date().toISOString().slice(0, 7);
    const topProducts = buildTopProducts(successful);

    const statistics = {
      totalRevenue: successful.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
      totalOrders: orders.length,
      successfulOrders: successful.length,
      processingOrders: orders.filter((order) => !["Delivered successfully", "Cancelled"].includes(normalizeStatus(order.status))).length,
      cancelledOrders: orders.filter((order) => normalizeStatus(order.status) === "Cancelled").length,
      totalCustomers: users,
      bestSellingProduct: topProducts[0] || null,
      todayRevenue: successful.filter((order) => dateKey(order.createdAt) === today).reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
      monthRevenue: successful.filter((order) => monthKey(order.createdAt) === month).reduce((sum, order) => sum + Number(order.totalPrice || 0), 0),
      revenueDaily: buildRevenueRows(successful, dateKey, "date"),
      revenueMonthly: buildRevenueRows(successful, monthKey, "month"),
      orderStatus: buildStatusRows(orders),
      topProducts,
      revenueByCategory: buildRevenueByCategory(successful),
      latestOrders: orders.slice(0, 8)
    };

    return res.json({ statistics });
  } catch (error) {
    next(error);
  }
});

router.get("/statistics/revenue-daily", async (req, res, next) => {
  try {
    const orders = deliveredOrders(filterOrdersByDate(await Order.find(), req.query));
    return res.json({ revenueDaily: buildRevenueRows(orders, dateKey, "date") });
  } catch (error) {
    next(error);
  }
});

router.get("/statistics/revenue-monthly", async (req, res, next) => {
  try {
    const orders = deliveredOrders(filterOrdersByDate(await Order.find(), req.query));
    return res.json({ revenueMonthly: buildRevenueRows(orders, monthKey, "month") });
  } catch (error) {
    next(error);
  }
});

router.get("/statistics/top-products", async (req, res, next) => {
  try {
    const orders = deliveredOrders(filterOrdersByDate(await Order.find(), req.query));
    return res.json({ topProducts: buildTopProducts(orders) });
  } catch (error) {
    next(error);
  }
});

router.get("/statistics/order-status", async (req, res, next) => {
  try {
    const orders = filterOrdersByDate(await Order.find(), req.query);
    return res.json({ orderStatus: buildStatusRows(orders) });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
