(function () {
  const API_BASE_URL = window.API_BASE_URL || "http://127.0.0.1:5001";
  const TOKEN_KEY = window.Store?.KEYS?.authToken || "gamehub_auth_token";
  const ENDPOINTS = {
    register: `${API_BASE_URL}/api/auth/register`,
    login: `${API_BASE_URL}/api/auth/login`,
    users: `${API_BASE_URL}/api/users`,
    orders: `${API_BASE_URL}/api/orders`,
    adminOrders: `${API_BASE_URL}/api/admin/orders`,
    adminStatistics: `${API_BASE_URL}/api/admin/statistics`
  };

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || "";
  }

  function setToken(token) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
      return;
    }
    localStorage.removeItem(TOKEN_KEY);
  }

  function setSession(token, user) {
    setToken(token);
    if (window.Store) {
      Store.setCurrentUser(user || null);
    }
  }

  function logout() {
    setToken("");
    if (window.Store) {
      Store.setCurrentUser(null);
      Store.setAdminLoggedIn(false);
      Store.setUsers([]);
      Store.setOrders([]);
    }
  }

  function authHeaders() {
    const token = getToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  function normalizeOrder(order) {
    const products = order.products || order.items || order.productList || [];
    const shippingAddress = order.shippingAddress || {};
    const address = order.address || shippingAddress.fullAddress || "";
    const createdAt = order.createdAt || order.date || order.orderDate || new Date().toISOString();
    const total = Number(order.totalPrice || order.total || 0);

    return {
      ...order,
      id: order.id || order._id,
      userId: String(order.userId || ""),
      date: createdAt,
      orderDate: createdAt,
      customerName: order.customerName || order.customer?.fullName || "",
      phone: order.phone || order.customer?.phone || "",
      email: order.email || order.customer?.email || "",
      note: order.note || order.customer?.note || "",
      customer: {
        fullName: order.customerName || order.customer?.fullName || "",
        phone: order.phone || order.customer?.phone || "",
        email: order.email || order.customer?.email || "",
        note: order.note || order.customer?.note || ""
      },
      shippingAddress: {
        province: shippingAddress.province || "",
        district: shippingAddress.district || "",
        ward: shippingAddress.ward || "",
        detail: shippingAddress.detail || "",
        fullAddress: address,
        latitude: order.latitude ?? shippingAddress.latitude ?? null,
        longitude: order.longitude ?? shippingAddress.longitude ?? null,
        mapLink: order.mapLink || shippingAddress.mapLink || ""
      },
      shippingAddressText: address,
      items: products,
      productList: products,
      subtotal: Number(order.subtotal || 0),
      shipping: Number(order.shipping || 0),
      total,
      totalPrice: total,
      paymentMethod: order.paymentMethod || "",
      latitude: order.latitude ?? shippingAddress.latitude ?? null,
      longitude: order.longitude ?? shippingAddress.longitude ?? null,
      mapLink: order.mapLink || shippingAddress.mapLink || "",
      shippingLocation: {
        latitude: order.latitude ?? shippingAddress.latitude ?? null,
        longitude: order.longitude ?? shippingAddress.longitude ?? null,
        mapLink: order.mapLink || shippingAddress.mapLink || ""
      },
      currentLocation: order.currentLocation || {},
      statusHistory: Array.isArray(order.statusHistory) ? order.statusHistory.map((entry) => ({
        id: entry.id || entry._id || "",
        status: entry.status || "",
        note: entry.note || "",
        location: entry.location || {},
        createdAt: entry.createdAt || entry.date || new Date().toISOString()
      })) : [],
      status: window.Store?.normalizeStatus ? Store.normalizeStatus(order.status) : (order.status || "Order placed")
    };
  }

  function normalizeUser(user) {
    return {
      id: user.id || user._id || "",
      fullName: user.fullName || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "customer",
      createdAt: user.createdAt || new Date().toISOString(),
      totalOrders: Number(user.totalOrders || 0),
      completedOrders: Number(user.completedOrders || 0),
      cancelledOrders: Number(user.cancelledOrders || 0),
      totalSpending: Number(user.totalSpending || 0)
    };
  }

  function apiUrl(pathOrUrl) {
    if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
    return `${API_BASE_URL}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
  }

  async function request(pathOrUrl, options = {}) {
    let response;

    try {
      response = await fetch(apiUrl(pathOrUrl), {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...authHeaders(),
          ...(options.headers || {})
        }
      });
    } catch (error) {
      throw new Error("Cannot connect to backend server");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message = data.error?.message || data.message || "Cannot connect to backend server";
      throw new Error(message);
    }

    return data;
  }

  async function register(payload) {
    const data = await request(ENDPOINTS.register, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    return {
      ...data,
      user: normalizeUser(data.user || {})
    };
  }

  async function login(payload) {
    const data = await request(ENDPOINTS.login, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    const user = normalizeUser(data.user || {});
    setSession(data.token, user);
    return {
      ...data,
      user
    };
  }

  async function listUsers() {
    const data = await request(ENDPOINTS.users);
    const users = (data.users || []).map(normalizeUser);
    if (window.Store) Store.setUsers(users);
    return users;
  }

  async function deleteUser(id) {
    return request(`${ENDPOINTS.users}/${encodeURIComponent(id)}`, {
      method: "DELETE"
    });
  }

  async function createOrder(payload) {
    const data = await request(ENDPOINTS.orders, {
      method: "POST",
      body: JSON.stringify(payload)
    });
    return {
      ...data,
      order: normalizeOrder(data.order || {})
    };
  }

  async function listOrders() {
    const data = await request(ENDPOINTS.orders);
    const orders = (data.orders || []).map(normalizeOrder);
    if (window.Store) Store.setOrders(orders);
    return orders;
  }

  async function listMyOrders() {
    const data = await request(`${ENDPOINTS.orders}/my-orders`);
    const orders = (data.orders || []).map(normalizeOrder);
    if (window.Store) Store.setOrders(orders);
    return orders;
  }

  async function getOrder(id) {
    const data = await request(`${ENDPOINTS.orders}/${encodeURIComponent(id)}`);
    return {
      ...data,
      order: normalizeOrder(data.order || {})
    };
  }

  async function getOrderTracking(id) {
    const data = await request(`${ENDPOINTS.orders}/${encodeURIComponent(id)}/tracking`);
    return {
      ...data,
      order: normalizeOrder(data.order || {})
    };
  }

  async function updateOrderStatus(id, status) {
    const data = await request(`${ENDPOINTS.orders}/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });
    return {
      ...data,
      order: normalizeOrder(data.order || {})
    };
  }

  async function listAdminOrders(params = {}) {
    const searchParams = new URLSearchParams();
    if (params.search) searchParams.set("search", params.search);
    if (params.status) searchParams.set("status", params.status);
    const suffix = searchParams.toString() ? `?${searchParams}` : "";
    const data = await request(`${ENDPOINTS.adminOrders}${suffix}`);
    const orders = (data.orders || []).map(normalizeOrder);
    if (window.Store) Store.setOrders(orders);
    return orders;
  }

  async function getAdminOrder(id) {
    const data = await request(`${ENDPOINTS.adminOrders}/${encodeURIComponent(id)}`);
    return {
      ...data,
      order: normalizeOrder(data.order || {})
    };
  }

  async function updateAdminOrderStatus(id, payload) {
    const data = await request(`${ENDPOINTS.adminOrders}/${encodeURIComponent(id)}/status`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    return {
      ...data,
      order: normalizeOrder(data.order || {})
    };
  }

  async function updateAdminOrderLocation(id, payload) {
    const data = await request(`${ENDPOINTS.adminOrders}/${encodeURIComponent(id)}/location`, {
      method: "PUT",
      body: JSON.stringify(payload)
    });
    return {
      ...data,
      order: normalizeOrder(data.order || {})
    };
  }

  function statisticsUrl(path, params = {}) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") searchParams.set(key, value);
    });
    return `${ENDPOINTS.adminStatistics}${path}${searchParams.toString() ? `?${searchParams}` : ""}`;
  }

  async function getStatistics(params = {}) {
    const data = await request(statisticsUrl("", params));
    return data.statistics || {};
  }

  async function getRevenueDaily(params = {}) {
    const data = await request(statisticsUrl("/revenue-daily", params));
    return data.revenueDaily || [];
  }

  async function getRevenueMonthly(params = {}) {
    const data = await request(statisticsUrl("/revenue-monthly", params));
    return data.revenueMonthly || [];
  }

  async function getTopProducts(params = {}) {
    const data = await request(statisticsUrl("/top-products", params));
    return data.topProducts || [];
  }

  async function getOrderStatusStats(params = {}) {
    const data = await request(statisticsUrl("/order-status", params));
    return data.orderStatus || [];
  }

  window.Api = {
    API_BASE_URL,
    ENDPOINTS,
    getToken,
    setToken,
    setSession,
    logout,
    normalizeOrder,
    normalizeUser,
    request,
    auth: {
      register,
      login
    },
    users: {
      list: listUsers,
      delete: deleteUser
    },
    orders: {
      create: createOrder,
      list: listOrders,
      listMine: listMyOrders,
      get: getOrder,
      tracking: getOrderTracking,
      updateStatus: updateOrderStatus
    },
    admin: {
      orders: {
        list: listAdminOrders,
        get: getAdminOrder,
        updateStatus: updateAdminOrderStatus,
        updateLocation: updateAdminOrderLocation
      },
      statistics: {
        summary: getStatistics,
        revenueDaily: getRevenueDaily,
        revenueMonthly: getRevenueMonthly,
        topProducts: getTopProducts,
        orderStatus: getOrderStatusStats
      }
    }
  };
})();
