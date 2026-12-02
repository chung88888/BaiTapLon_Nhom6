const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class LocalStorageMock {
  constructor() {
    this.store = new Map();
  }

  getItem(key) {
    return this.store.has(key) ? this.store.get(key) : null;
  }

  setItem(key, value) {
    this.store.set(key, String(value));
  }

  removeItem(key) {
    this.store.delete(key);
  }
}

function createDocumentMock() {
  return {
    body: {
      appendChild() {}
    },
    addEventListener(type, callback) {
      if (type === "DOMContentLoaded") callback();
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    createElement() {
      return {
        className: "",
        textContent: "",
        setAttribute() {},
        appendChild() {},
        remove() {}
      };
    }
  };
}

function runScript(context, relativePath) {
  const file = path.join(__dirname, "..", relativePath);
  const source = fs.readFileSync(file, "utf8");
  vm.runInContext(source, context, { filename: relativePath });
}

const context = vm.createContext({
  window: {},
  document: createDocumentMock(),
  localStorage: new LocalStorageMock(),
  console,
  setTimeout() {},
  URL,
  URLSearchParams,
  Math,
  Date,
  JSON,
  Number,
  String
});

runScript(context, "js/address.js");
runScript(context, "js/data.js");
context.Store = context.window.Store;
runScript(context, "js/api.js");
context.Api = context.window.Api;
assert.equal(context.Api.API_BASE_URL, "http://127.0.0.1:5001", "frontend API base URL points to the running backend port");
assert.equal(context.Api.ENDPOINTS.login, "http://127.0.0.1:5001/api/auth/login", "admin and customer login use the correct backend login URL");
context.App = {
  messages: [],
  escapeHtml: (value) => String(value),
  showToast(message, type) {
    this.messages.push({ message, type });
  },
  updateCartCount() {
    this.cartUpdated = true;
  }
};

runScript(context, "js/cart.js");
context.Cart = context.window.Cart;

assert.equal(context.window.AddressData.length >= 4, true, "loads sample Vietnam address data");
assert.equal(
  JSON.stringify(context.window.AddressData.map((province) => province.name)),
  JSON.stringify(["Hà Nội", "TP. Hồ Chí Minh", "Hải Dương", "Đà Nẵng"]),
  "includes all required sample provinces and cities"
);
assert.equal(context.Store.getProducts().length, 12, "seeds the default fashion product catalog");
assert.equal(
  JSON.stringify(context.Store.getCategories()),
  JSON.stringify([
    "Thời trang nam",
    "Thời trang nữ",
    "Áo thun",
    "Áo sơ mi",
    "Áo hoodie",
    "Áo khoác",
    "Quần jeans",
    "Quần dài",
    "Đầm",
    "Chân váy",
    "Đồ thể thao",
    "Phụ kiện"
  ]),
  "seeds all required fashion categories in Vietnamese"
);
assert.equal(context.Store.getUsers().length, 0, "does not seed customer accounts in frontend localStorage");
assert.equal(context.localStorage.getItem(context.Store.KEYS.users), null, "does not store users in localStorage");
assert.equal(context.localStorage.getItem(context.Store.KEYS.orders), null, "does not store orders in localStorage");
assert.equal("password" in context.Store.adminCredentials, false, "does not store admin passwords in frontend code");
context.Api.setSession("test-token", {
  id: "u-api",
  fullName: "Khách API",
  email: "api@lumiwear.com",
  phone: "0900000001",
  role: "customer"
});
assert.equal(context.localStorage.getItem(context.Store.KEYS.authToken), "test-token", "stores the JWT token after login");
assert.equal(context.Store.getCurrentUser().id, "u-api", "stores the current user after login");
context.Api.logout();
assert.equal(context.localStorage.getItem(context.Store.KEYS.authToken), null, "removes the JWT token on logout");
assert.equal(context.Store.getCurrentUser(), null, "removes the current user on logout");
const firstProduct = context.Store.findProduct("p1001");
["sizes", "colors", "material", "brand", "washingInstructions", "fitType", "specs"].forEach((field) => {
  assert.ok(firstProduct[field], `fashion product records include ${field}`);
});

assert.equal(context.Cart.addToCart("p1001", 2), false, "requires a size and color before adding clothing to cart");
assert.deepEqual(context.Store.getCart(), [], "keeps cart empty when clothing options are missing");
assert.equal(context.Cart.addToCart("p1001", 2, { size: "M", color: "Trắng" }), true, "adds a clothing product variant to cart");
assert.deepEqual(context.Store.getCart(), [{ productId: "p1001", quantity: 2, size: "M", color: "Trắng" }], "stores selected size and color with cart quantities");
assert.equal(context.Store.getCartItems()[0].size, "M", "cart items expose selected size");
assert.equal(context.Store.getCartItems()[0].color, "Trắng", "cart items expose selected color");
assert.equal(context.Store.getCartTotal(), 48, "calculates cart totals from fashion product prices");
assert.equal(context.App.cartUpdated, true, "notifies the header cart count after cart changes");

assert.equal(context.Cart.addToCart("p1001", 999, { size: "M", color: "Trắng" }), false, "rejects quantities above stock");
assert.equal(context.Store.getCart()[0].quantity, 2, "keeps cart unchanged after stock rejection");

context.Cart.setQuantity("p1001", 1, { size: "M", color: "Trắng" });
assert.equal(context.Store.getCart()[0].quantity, 1, "updates cart quantity");

context.Cart.removeFromCart("p1001", { size: "M", color: "Trắng" });
assert.deepEqual(context.Store.getCart(), [], "removes cart items");

const completedOrder = {
  id: "ORD-completed",
  userId: "u-demo",
  date: "2026-06-21T08:00:00.000Z",
  customer: {
    fullName: "Khách Hàng Demo",
    phone: "0901234567",
    email: "demo@lumiwear.com",
    note: "Giao trong giờ hành chính"
  },
  shippingAddress: {
    province: "TP. Hồ Chí Minh",
    district: "Quận 1",
    ward: "Phường Bến Nghé",
    detail: "123 Nguyễn Huệ",
    fullAddress: "123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh",
    latitude: 10.7758,
    longitude: 106.701,
    mapLink: "https://www.openstreetmap.org/?mlat=10.775800&mlon=106.701000#map=17/10.775800/106.701000"
  },
  latitude: 10.7758,
  longitude: 106.701,
  mapLink: "https://www.openstreetmap.org/?mlat=10.775800&mlon=106.701000#map=17/10.775800/106.701000",
  shippingLocation: {
    latitude: 10.7758,
    longitude: 106.701,
    mapLink: "https://www.openstreetmap.org/?mlat=10.775800&mlon=106.701000#map=17/10.775800/106.701000"
  },
  items: [
    {
      productId: "p1001",
      name: "Áo thun form rộng cơ bản",
      image: "images/ps5-console.svg",
      price: 24,
      quantity: 2,
      size: "M",
      color: "Trắng",
      lineTotal: 48
    }
  ],
  subtotal: 48,
  shipping: 0,
  total: 48,
  paymentMethod: "Thanh toán khi nhận hàng COD",
  status: "Delivered successfully",
  currentLocation: {
    latitude: 10.7758,
    longitude: 106.701,
    label: "Delivered location"
  },
  statusHistory: [
    {
      status: "Order placed",
      note: "Order was placed.",
      location: { latitude: 21.027763, longitude: 105.83416, label: "Warehouse" },
      createdAt: "2026-06-21T08:00:00.000Z"
    },
    {
      status: "Delivered successfully",
      note: "Delivered to customer.",
      location: { latitude: 10.7758, longitude: 106.701, label: "Customer address" },
      createdAt: "2026-06-22T08:00:00.000Z"
    }
  ]
};
const pendingOrder = {
  ...completedOrder,
  id: "ORD-pending",
  status: "Order placed",
  total: 89,
  items: [
    {
      productId: "p1002",
      name: "Áo khoác denim nam",
      image: "images/spiderman-game.svg",
      price: 89,
      quantity: 1,
      size: "L",
      color: "Xanh denim",
      lineTotal: 89
    }
  ]
};

const unsafeMapOrder = {
  ...completedOrder,
  id: "ORD-unsafe-map",
  mapLink: "javascript:alert(1)",
  shippingAddress: {
    ...completedOrder.shippingAddress,
    mapLink: "javascript:alert(1)"
  },
  shippingLocation: {
    ...completedOrder.shippingLocation,
    mapLink: "javascript:alert(1)"
  }
};

context.Store.setOrders([unsafeMapOrder]);
const sanitizedMapOrder = context.Store.getOrderById("ORD-unsafe-map");
assert.equal(sanitizedMapOrder.mapLink, "", "removes unsafe delivery map links from orders");
assert.equal(sanitizedMapOrder.shippingAddress.mapLink, "", "removes unsafe delivery map links from shipping addresses");
assert.equal(sanitizedMapOrder.shippingLocation.mapLink, "", "removes unsafe delivery map links from shipping locations");

context.Store.setOrders([completedOrder, pendingOrder]);
const savedOrder = context.Store.getOrderById("ORD-completed");
assert.equal(savedOrder.customerId, "u-demo", "orders include explicit customer ID");
assert.equal(savedOrder.customerName, "Khách Hàng Demo", "orders include explicit customer name");
assert.equal(savedOrder.phone, "0901234567", "orders include explicit customer phone");
assert.equal(savedOrder.email, "demo@lumiwear.com", "orders include explicit customer email");
assert.equal(savedOrder.note, "Giao trong giờ hành chính", "orders include explicit order note");
assert.equal(savedOrder.shippingAddressText, "123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh", "orders include explicit shipping address");
assert.equal(savedOrder.totalPrice, 48, "orders include explicit total price");
assert.equal(savedOrder.orderDate, "2026-06-21T08:00:00.000Z", "orders include explicit order date");
assert.equal(savedOrder.productList.length, 1, "orders include explicit product list");
assert.equal(savedOrder.productList[0].size, "M", "orders include selected size");
assert.equal(savedOrder.productList[0].color, "Trắng", "orders include selected color");
assert.equal(savedOrder.latitude, 10.7758, "orders include selected delivery latitude");
assert.equal(savedOrder.longitude, 106.701, "orders include selected delivery longitude");
assert.equal(savedOrder.mapLink.includes("openstreetmap.org"), true, "orders include an OpenStreetMap delivery link");
assert.equal(savedOrder.shippingAddress.mapLink, savedOrder.mapLink, "shipping address stores the delivery map link");
assert.equal(context.Store.orderStatuses.includes("Delivered successfully"), true, "uses canonical tracking order statuses");
assert.equal(context.Store.getFullAddress(completedOrder), "123 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh", "formats detailed shipping address");
assert.equal(context.Store.getReviewEligibility("u-demo", "p1001").canReview, true, "allows review after a completed purchase");
assert.equal(context.Store.getReviewEligibility("u-demo", "p1002").canReview, false, "blocks review before the purchased order is completed");

const reviewResult = context.Store.addProductReview({
  userId: "u-demo",
  userName: "Khách Hàng Demo",
  productId: "p1001",
  rating: 5,
  comment: "Chất vải đẹp và form mặc thoải mái."
});
assert.equal(reviewResult.ok, true, "saves eligible product reviews");
assert.equal(context.Store.getProductReviews("p1001").length, 1, "stores reviews in localStorage");
const ratingSummary = context.Store.getProductRatingSummary("p1001");
assert.equal(ratingSummary.average, 5, "calculates average product rating");
assert.equal(ratingSummary.count, 1, "counts product reviews");
assert.equal(context.Store.getReviewEligibility("u-demo", "p1001").alreadyReviewed, true, "detects duplicate user reviews");

const cancelResult = context.Store.cancelOrder("ORD-pending", "u-demo");
assert.equal(cancelResult.ok, true, "allows users to cancel pending orders");
assert.equal(context.Store.getOrderById("ORD-pending").status, "Cancelled", "persists cancelled order status");
assert.equal(context.Store.cancelOrder("ORD-completed", "u-demo").ok, false, "blocks cancelling completed orders");

const stats = context.Store.getDashboardStats();
assert.equal(stats.completedRevenue, 48, "counts revenue from completed orders only");
assert.equal(stats.cancelledOrders, 1, "counts cancelled orders");
assert.equal(stats.reviewCount, 1, "counts product reviews");
assert.equal(stats.topRatedProduct.productId, "p1001", "finds the highest rated product");
assert.equal(stats.totalOrders, 2, "counts all orders");
assert.equal(stats.totalCustomers, 0, "customer count comes from backend-loaded users");
assert.equal(stats.totalProducts, 12, "counts all products");
assert.equal(stats.topCustomers[0].userId, "u-demo", "ranks customers by completed spending");
assert.equal(stats.revenueByDay[0].revenue, 48, "builds daily revenue rows");

const customerStats = context.Store.getCustomerStats("u-demo");
assert.equal(customerStats.totalOrders, 2, "customer stats count all customer orders");
assert.equal(customerStats.totalSpent, 48, "customer stats sum completed spending");

context.fetch = async () => {
  throw new TypeError("Load failed");
};

context.Api.request("/api/health")
  .then(() => {
    throw new Error("Expected backend connection failure to reject.");
  })
  .catch((error) => {
    assert.equal(error.message, "Cannot connect to backend server", "shows a clear backend connection error");
  })
  .then(() => {
    console.log("Smoke tests passed");
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
