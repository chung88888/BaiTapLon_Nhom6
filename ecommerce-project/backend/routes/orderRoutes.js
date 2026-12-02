const express = require("express");
const mongoose = require("mongoose");
const {
  Order,
  OrderStatusHistory,
  orderStatuses,
  warehouseLocation,
  normalizeStatus
} = require("../models/Order");
const { protect, sendError } = require("../middleware/auth");

const router = express.Router();
const cancelableStatuses = ["Order placed", "Confirmed"];

function createMapLink(latitude, longitude) {
  if (latitude === null || longitude === null || latitude === undefined || longitude === undefined) return "";
  const lat = Number(latitude).toFixed(6);
  const lng = Number(longitude).toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
}

function normalizeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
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

function normalizeProducts(products) {
  if (!Array.isArray(products)) return [];

  return products.map((item) => {
    const price = normalizeNumber(item.price);
    const quantity = Math.max(1, Math.floor(normalizeNumber(item.quantity, 1)));
    return {
      productId: String(item.productId || item.id || "").trim(),
      name: String(item.name || item.productName || "").trim(),
      category: String(item.category || ""),
      image: String(item.image || ""),
      price,
      quantity,
      size: String(item.size || ""),
      color: String(item.color || ""),
      lineTotal: normalizeNumber(item.lineTotal || item.total, price * quantity)
    };
  }).filter((item) => item.productId && item.name && item.price >= 0 && item.quantity > 0);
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
  return entry;
}

async function findAuthorizedOrder(orderId, user) {
  if (!mongoose.isValidObjectId(orderId)) return null;
  const order = await Order.findById(orderId);
  if (!order) return null;
  const isOwner = order.userId.toString() === user.id;
  return user.role === "admin" || isOwner ? order : null;
}

router.post("/", protect, async (req, res, next) => {
  try {
    const customerName = String(req.body.customerName || req.body.fullName || "").trim();
    const phone = String(req.body.phone || "").trim();
    const email = String(req.body.email || req.user.email || "").trim().toLowerCase();
    const shippingAddress = req.body.shippingAddress || {};
    const address = String(
      req.body.address
      || shippingAddress.fullAddress
      || [shippingAddress.detail, shippingAddress.ward, shippingAddress.district, shippingAddress.province].filter(Boolean).join(", ")
    ).trim();
    const products = normalizeProducts(req.body.products || req.body.items || req.body.productList);
    const totalPrice = normalizeNumber(req.body.totalPrice || req.body.total);

    if (!customerName || !phone || !address || !products.length || totalPrice <= 0) {
      return sendError(res, 400, "VALIDATION_ERROR", "Thông tin đơn hàng chưa đầy đủ.");
    }

    const customerLocation = normalizeLocation({
      latitude: req.body.latitude ?? shippingAddress.latitude,
      longitude: req.body.longitude ?? shippingAddress.longitude,
      label: "Customer delivery address",
      mapLink: req.body.mapLink || shippingAddress.mapLink
    });
    const startLocation = normalizeLocation(req.body.currentLocation, warehouseLocation);

    const order = new Order({
      userId: req.user._id,
      customerName,
      phone,
      email,
      address,
      shippingAddress: {
        province: String(shippingAddress.province || ""),
        district: String(shippingAddress.district || ""),
        ward: String(shippingAddress.ward || ""),
        detail: String(shippingAddress.detail || ""),
        fullAddress: address,
        latitude: customerLocation.latitude,
        longitude: customerLocation.longitude,
        mapLink: customerLocation.mapLink
      },
      products,
      subtotal: normalizeNumber(req.body.subtotal),
      shipping: normalizeNumber(req.body.shipping),
      totalPrice,
      paymentMethod: String(req.body.paymentMethod || ""),
      note: String(req.body.note || ""),
      latitude: customerLocation.latitude,
      longitude: customerLocation.longitude,
      mapLink: customerLocation.mapLink,
      currentLocation: startLocation,
      status: "Order placed"
    });
    await addStatusHistory(order, "Order placed", "Đơn hàng đã được tạo thành công.", startLocation);
    await order.save();

    return res.status(201).json({
      message: "Đặt hàng thành công.",
      order
    });
  } catch (error) {
    next(error);
  }
});

router.get("/my-orders", protect, async (req, res, next) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    next(error);
  }
});

router.get("/", protect, async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { userId: req.user._id };
    const orders = await Order.find(filter).sort({ createdAt: -1 });
    return res.json({ orders });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", protect, async (req, res, next) => {
  try {
    const order = await findAuthorizedOrder(req.params.id, req.user);
    if (!order) {
      return sendError(res, 404, "NOT_FOUND", "Không tìm thấy đơn hàng.");
    }
    return res.json({ order });
  } catch (error) {
    next(error);
  }
});

router.get("/:id/tracking", protect, async (req, res, next) => {
  try {
    const order = await findAuthorizedOrder(req.params.id, req.user);
    if (!order) {
      return sendError(res, 404, "NOT_FOUND", "Không tìm thấy thông tin theo dõi đơn hàng.");
    }
    const history = await OrderStatusHistory.find({ orderId: order._id }).sort({ createdAt: 1 });
    if (history.length && history.length !== order.statusHistory.length) {
      order.statusHistory = history.map((entry) => ({
        status: entry.status,
        note: entry.note,
        location: entry.location,
        createdAt: entry.createdAt
      }));
      await order.save();
    }
    return res.json({
      order,
      statusHistory: order.statusHistory,
      warehouseLocation
    });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", protect, async (req, res, next) => {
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

    const isOwner = order.userId.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";
    if (!isAdmin && !isOwner) {
      return sendError(res, 403, "FORBIDDEN", "Bạn không có quyền cập nhật đơn hàng này.");
    }
    if (!isAdmin && nextStatus !== "Cancelled") {
      return sendError(res, 403, "FORBIDDEN", "Khách hàng chỉ có thể hủy đơn hàng.");
    }
    if (!isAdmin && !cancelableStatuses.includes(normalizeStatus(order.status))) {
      return sendError(res, 400, "CANNOT_CANCEL", "Đơn hàng này không còn được phép hủy.");
    }

    await addStatusHistory(
      order,
      nextStatus,
      req.body.note || (nextStatus === "Cancelled" ? "Đơn hàng đã được hủy." : "Trạng thái đơn hàng đã được cập nhật."),
      req.body.location || order.currentLocation
    );
    await order.save();

    return res.json({
      message: "Đã cập nhật trạng thái đơn hàng.",
      order
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
