const mongoose = require("mongoose");

const orderStatuses = [
  "Order placed",
  "Confirmed",
  "Preparing order",
  "Handed to delivery service",
  "In transit",
  "Out for delivery",
  "Delivered successfully",
  "Cancelled"
];

const legacyStatusMap = {
  "Chờ xác nhận": "Order placed",
  "Đã xác nhận": "Confirmed",
  "Đang chuẩn bị hàng": "Preparing order",
  "Đang giao hàng": "In transit",
  "Giao hàng thành công": "Out for delivery",
  "Hoàn thành": "Delivered successfully",
  "Đã hủy": "Cancelled",
  Pending: "Order placed",
  Shipping: "In transit",
  Completed: "Delivered successfully",
  Cancelled: "Cancelled"
};

const warehouseLocation = {
  latitude: 21.027763,
  longitude: 105.83416,
  label: "LumiWear Warehouse - Hà Nội"
};

function normalizeStatus(status) {
  const value = String(status || "").trim();
  if (legacyStatusMap[value]) return legacyStatusMap[value];
  return orderStatuses.includes(value) ? value : "Order placed";
}

const orderItemSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  name: { type: String, required: true, trim: true },
  category: { type: String, default: "" },
  image: { type: String, default: "" },
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  size: { type: String, default: "" },
  color: { type: String, default: "" },
  lineTotal: { type: Number, required: true, min: 0 }
}, { _id: false });

const shippingAddressSchema = new mongoose.Schema({
  province: { type: String, default: "" },
  district: { type: String, default: "" },
  ward: { type: String, default: "" },
  detail: { type: String, default: "" },
  fullAddress: { type: String, default: "" },
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  mapLink: { type: String, default: "" }
}, { _id: false });

const locationSchema = new mongoose.Schema({
  latitude: { type: Number, default: null },
  longitude: { type: Number, default: null },
  label: { type: String, default: "" },
  mapLink: { type: String, default: "" }
}, { _id: false });

const statusHistorySchema = new mongoose.Schema({
  status: {
    type: String,
    enum: orderStatuses,
    required: true
  },
  note: {
    type: String,
    default: ""
  },
  location: {
    type: locationSchema,
    default: () => ({})
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { _id: true });

const orderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  customerName: {
    type: String,
    required: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    default: "",
    trim: true,
    lowercase: true
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  shippingAddress: {
    type: shippingAddressSchema,
    default: () => ({})
  },
  products: {
    type: [orderItemSchema],
    required: true,
    validate: {
      validator(items) {
        return Array.isArray(items) && items.length > 0;
      },
      message: "Order must contain at least one product."
    }
  },
  subtotal: {
    type: Number,
    default: 0,
    min: 0
  },
  shipping: {
    type: Number,
    default: 0,
    min: 0
  },
  totalPrice: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    default: ""
  },
  note: {
    type: String,
    default: ""
  },
  latitude: {
    type: Number,
    default: null
  },
  longitude: {
    type: Number,
    default: null
  },
  mapLink: {
    type: String,
    default: ""
  },
  currentLocation: {
    type: locationSchema,
    default: () => ({
      ...warehouseLocation,
      mapLink: `https://www.openstreetmap.org/?mlat=${warehouseLocation.latitude}&mlon=${warehouseLocation.longitude}#map=15/${warehouseLocation.latitude}/${warehouseLocation.longitude}`
    })
  },
  status: {
    type: String,
    enum: orderStatuses,
    default: "Order placed",
    set: normalizeStatus
  },
  statusHistory: {
    type: [statusHistorySchema],
    default: () => ([])
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

const orderStatusHistorySchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: orderStatuses,
    required: true
  },
  note: {
    type: String,
    default: ""
  },
  location: {
    type: locationSchema,
    default: () => ({})
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, { collection: "order_status_history" });

orderSchema.pre("save", function updateTimestamp(next) {
  this.updatedAt = new Date();
  this.status = normalizeStatus(this.status);
  next();
});

orderSchema.set("toJSON", {
  transform(_doc, ret) {
    ret.id = ret._id.toString();
    ret.userId = ret.userId.toString();
    ret.status = normalizeStatus(ret.status);
    ret.items = ret.products;
    ret.productList = ret.products;
    ret.total = ret.totalPrice;
    ret.date = ret.createdAt;
    ret.orderDate = ret.createdAt;
    ret.updatedAt = ret.updatedAt;
    ret.customer = {
      fullName: ret.customerName,
      phone: ret.phone,
      email: ret.email,
      note: ret.note
    };
    ret.shippingAddressText = ret.address;
    ret.shippingLocation = {
      latitude: ret.latitude,
      longitude: ret.longitude,
      mapLink: ret.mapLink
    };
    ret.currentLocation = ret.currentLocation || {};
    ret.statusHistory = (ret.statusHistory || []).map((item) => ({
      id: item._id?.toString?.() || item.id,
      status: item.status,
      note: item.note,
      location: item.location || {},
      createdAt: item.createdAt
    }));
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

module.exports = {
  Order: mongoose.model("Order", orderSchema),
  OrderStatusHistory: mongoose.model("OrderStatusHistory", orderStatusHistorySchema),
  orderStatuses,
  warehouseLocation,
  normalizeStatus
};
