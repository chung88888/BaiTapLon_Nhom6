(function () {
  const KEYS = {
    products: "gamehub_products",
    users: "gamehub_users",
    cart: "gamehub_cart",
    orders: "gamehub_orders",
    reviews: "gamehub_reviews",
    currentUser: "gamehub_current_user",
    authToken: "gamehub_auth_token",
    admin: "gamehub_admin_session",
    catalogVersion: "gamehub_catalog_version"
  };

  const fashionCatalogVersion = "fashion-v1";

  const adminCredentials = {
    email: ""
  };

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

  const statusLabels = {
    "Order placed": "Đã đặt hàng",
    Confirmed: "Đã xác nhận",
    "Preparing order": "Đang chuẩn bị hàng",
    "Handed to delivery service": "Đã bàn giao vận chuyển",
    "In transit": "Đang vận chuyển",
    "Out for delivery": "Đang giao tới bạn",
    "Delivered successfully": "Giao hàng thành công",
    Cancelled: "Đã hủy"
  };

  const cancelableStatuses = ["Order placed", "Confirmed"];
  const completedStatuses = ["Delivered successfully", "Hoàn thành"];
  const cancelledStatuses = ["Cancelled", "Đã hủy"];

  const paymentMethods = [
    "Thanh toán khi nhận hàng COD",
    "Chuyển khoản ngân hàng",
    "Ví điện tử"
  ];

  const fashionCategories = [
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

  const legacyPaymentMap = {
    COD: "Thanh toán khi nhận hàng COD",
    "Bank transfer": "Chuyển khoản ngân hàng",
    "E-wallet": "Ví điện tử"
  };

  const defaultProducts = [
    {
      id: "p1001",
      name: "Áo thun form rộng cơ bản",
      category: "Áo thun",
      price: 24,
      oldPrice: 32,
      discount: 25,
      rating: 4.8,
      stock: 80,
      image: "images/ps5-console.svg",
      badge: "Bán chạy",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Trắng", "Đen", "Be"],
      material: "Cotton compact 100%",
      brand: "LumiWear",
      washingInstructions: "Giặt máy chế độ nhẹ, lộn trái áo, không dùng thuốc tẩy.",
      fitType: "Form rộng",
      description: "Áo thun trơn form rộng, chất cotton dày vừa, dễ phối với jeans, chân váy hoặc quần short hằng ngày.",
      specs: ["Cổ tròn bo gân", "Vải cotton thoáng khí", "Đường vai rũ hiện đại", "May hai kim chắc chắn"],
      featured: true,
      bestSeller: true,
      newArrival: true
    },
    {
      id: "p1002",
      name: "Áo khoác denim nam",
      category: "Thời trang nam",
      price: 89,
      oldPrice: 119,
      discount: 25,
      rating: 4.7,
      stock: 38,
      image: "images/spiderman-game.svg",
      badge: "Đinh tán",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Xanh denim", "Đen wash", "Xanh nhạt"],
      material: "Denim cotton 12oz",
      brand: "Urban Thread",
      washingInstructions: "Giặt riêng lần đầu, phơi trong bóng râm để giữ màu denim.",
      fitType: "Vừa vặn",
      description: "Áo khoác denim nam có wash nhẹ, túi hộp tiện dụng và phom đứng phù hợp mặc layer quanh năm.",
      specs: ["Nút kim loại chống gỉ", "Hai túi ngực có nắp", "Cổ bẻ cổ điển", "Đường wash thủ công"],
      featured: true,
      bestSeller: true,
      newArrival: false
    },
    {
      id: "p1003",
      name: "Đầm mùa hè linen",
      category: "Đầm",
      price: 68,
      oldPrice: 86,
      discount: 21,
      rating: 4.9,
      stock: 44,
      image: "images/elden-ring-game.svg",
      badge: "Mùa hè",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Hoa nhí", "Kem", "Xanh olive"],
      material: "Linen pha rayon",
      brand: "Maison Flora",
      washingInstructions: "Giặt tay hoặc giặt túi lưới, ủi hơi ở nhiệt độ thấp.",
      fitType: "Dáng chữ A",
      description: "Đầm linen dáng chữ A nhẹ mát, eo nhấn tinh tế và tà váy bay mềm cho ngày hè thanh lịch.",
      specs: ["Có lớp lót mỏng", "Dây eo điều chỉnh", "Túi ẩn hai bên", "Chiều dài qua gối"],
      featured: true,
      bestSeller: true,
      newArrival: true
    },
    {
      id: "p1004",
      name: "Áo hoodie unisex",
      category: "Áo hoodie",
      price: 54,
      oldPrice: 72,
      discount: 25,
      rating: 4.7,
      stock: 65,
      image: "images/dualsense-controller.svg",
      badge: "Unisex",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Xám tro", "Đen", "Nâu mocha"],
      material: "Nỉ cotton fleece",
      brand: "Soft Avenue",
      washingInstructions: "Giặt lạnh, không sấy nhiệt cao để giữ độ mềm của nỉ.",
      fitType: "Rộng thoải mái",
      description: "Hoodie unisex mềm ấm với mũ hai lớp, túi kangaroo và phom thoải mái cho outfit đường phố.",
      specs: ["Mũ có dây rút", "Bo tay và bo lai đàn hồi", "Túi kangaroo lớn", "Mặt trong chải lông mềm"],
      featured: true,
      bestSeller: false,
      newArrival: true
    },
    {
      id: "p1005",
      name: "Quần jeans slim fit",
      category: "Quần jeans",
      price: 62,
      oldPrice: 79,
      discount: 22,
      rating: 4.6,
      stock: 52,
      image: "images/pulse-headset.svg",
      badge: "Co giãn",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Xanh đậm", "Đen", "Xanh nhạt"],
      material: "Denim cotton pha elastane",
      brand: "Denim Lab",
      washingInstructions: "Giặt mặt trái, hạn chế ngâm lâu để giữ phom và màu.",
      fitType: "Ôm gọn",
      description: "Quần jeans slim fit tôn dáng, co giãn nhẹ, cạp vừa và đường may tối giản dễ phối nhiều phong cách.",
      specs: ["Cạp mid-rise", "5 túi cơ bản", "Co giãn 2 chiều", "Ống đứng gọn"],
      featured: true,
      bestSeller: true,
      newArrival: false
    },
    {
      id: "p1006",
      name: "Áo sơ mi casual Oxford",
      category: "Áo sơ mi",
      price: 45,
      oldPrice: 58,
      discount: 22,
      rating: 4.5,
      stock: 70,
      image: "images/mech-keyboard.svg",
      badge: "Công sở",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Trắng", "Xanh navy", "Sọc xanh"],
      material: "Cotton Oxford",
      brand: "Atelier Mode",
      washingInstructions: "Giặt máy nhẹ, treo phơi bằng móc và ủi ở nhiệt độ vừa.",
      fitType: "Công sở thoải mái",
      description: "Áo sơ mi Oxford thường ngày có cổ button-down, chất vải đứng phom, phù hợp đi làm và dạo phố.",
      specs: ["Cổ button-down", "Túi ngực nhỏ", "Cổ tay cài nút", "Vạt cong dễ sơ vin"],
      featured: true,
      bestSeller: true,
      newArrival: false
    },
    {
      id: "p1007",
      name: "Quần jogger thể thao",
      category: "Đồ thể thao",
      price: 42,
      oldPrice: 55,
      discount: 24,
      rating: 4.4,
      stock: 58,
      image: "images/gaming-mouse.svg",
      badge: "Năng động",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Đen", "Xám", "Xanh rêu"],
      material: "Polyester co giãn nhanh khô",
      brand: "MoveFlex",
      washingInstructions: "Giặt lạnh, tránh nước xả vải để giữ khả năng thoát ẩm.",
      fitType: "Thể thao gọn",
      description: "Jogger thể thao nhẹ, co giãn tốt, lưng thun dây rút và ống bo gọn cho vận động hằng ngày.",
      specs: ["Vải nhanh khô", "Túi khóa kéo", "Lưng thun dây rút", "Bo ống chắc chắn"],
      featured: false,
      bestSeller: false,
      newArrival: true
    },
    {
      id: "p1008",
      name: "Chân váy xếp ly midi",
      category: "Chân váy",
      price: 49,
      oldPrice: 64,
      discount: 23,
      rating: 4.8,
      stock: 36,
      image: "images/gaming-laptop.svg",
      badge: "Mới",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Kem", "Đen", "Hồng phấn"],
      material: "Chiffon dập ly",
      brand: "Maison Flora",
      washingInstructions: "Giặt tay nhẹ, không vắt xoắn để giữ nếp ly.",
      fitType: "Midi bay nhẹ",
      description: "Chân váy midi xếp ly mềm mại, lưng thun sau thoải mái và nếp rũ đẹp khi di chuyển.",
      specs: ["Lưng thun sau", "Có lớp lót", "Dáng midi qua gối", "Nếp ly nhỏ đều"],
      featured: true,
      bestSeller: false,
      newArrival: true
    },
    {
      id: "p1009",
      name: "Áo khoác bomber satin",
      category: "Áo khoác",
      price: 76,
      oldPrice: 98,
      discount: 22,
      rating: 4.7,
      stock: 28,
      image: "images/oled-monitor.svg",
      badge: "Đường phố",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Đen", "Xanh rêu", "Bạc"],
      material: "Satin poly cao cấp",
      brand: "Urban Thread",
      washingInstructions: "Giặt tay hoặc giặt khô, không ủi trực tiếp trên bề mặt satin.",
      fitType: "Boxy hiện đại",
      description: "Bomber satin bóng nhẹ, bo gân dày và phom boxy hiện đại giúp outfit tối giản có điểm nhấn.",
      specs: ["Khóa kéo kim loại", "Lót trong mềm", "Bo cổ tay dệt gân", "Hai túi hông"],
      featured: false,
      bestSeller: false,
      newArrival: true
    },
    {
      id: "p1010",
      name: "Mũ lưỡi trai thời trang",
      category: "Phụ kiện",
      price: 19,
      oldPrice: 26,
      discount: 27,
      rating: 4.6,
      stock: 95,
      image: "images/switch-oled.svg",
      badge: "Phụ kiện",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Đen", "Be", "Xanh navy"],
      material: "Canvas cotton",
      brand: "Cap Studio",
      washingInstructions: "Lau bằng khăn ẩm, tránh giặt máy để giữ dáng nón.",
      fitType: "Điều chỉnh được",
      description: "Mũ lưỡi trai tối giản với khóa chỉnh sau, chất canvas dày và logo thêu nhỏ dễ phối mọi outfit.",
      specs: ["Khóa chỉnh kim loại", "Logo thêu", "Lưỡi cong vừa", "Lỗ thoáng khí"],
      featured: false,
      bestSeller: true,
      newArrival: false
    },
    {
      id: "p1011",
      name: "Quần tây ống suông",
      category: "Quần dài",
      price: 57,
      oldPrice: 74,
      discount: 23,
      rating: 4.6,
      stock: 48,
      image: "images/xbox-controller.svg",
      badge: "Công sở",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Đen", "Ghi", "Nâu"],
      material: "Twill pha rayon",
      brand: "Atelier Mode",
      washingInstructions: "Giặt nhẹ, treo phơi thẳng và ủi ly ở nhiệt độ thấp.",
      fitType: "Ống suông",
      description: "Quần tây ống suông có ly trước thanh lịch, cạp vừa và chất vải rũ nhẹ cho văn phòng hiện đại.",
      specs: ["Ly trước tinh gọn", "Cài móc ẩn", "Túi hông chéo", "Ống suông dễ phối"],
      featured: false,
      bestSeller: false,
      newArrival: true
    },
    {
      id: "p1012",
      name: "Set blazer nữ thanh lịch",
      category: "Thời trang nữ",
      price: 118,
      oldPrice: 148,
      discount: 20,
      rating: 4.5,
      stock: 22,
      image: "images/vr-headset.svg",
      badge: "Cao cấp",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Kem", "Đen", "Xám khói"],
      material: "Twill suit cao cấp",
      brand: "LumiWear Studio",
      washingInstructions: "Giặt khô để giữ cấu trúc vai và lớp lót.",
      fitType: "May đo gọn",
      description: "Set blazer nữ gồm áo blazer và quần đồng bộ, phom may sắc nét cho buổi họp, sự kiện hoặc hẹn tối.",
      specs: ["Đệm vai mỏng", "Lót trong toàn thân", "Quần đồng bộ cạp cao", "Túi giả tinh tế"],
      featured: true,
      bestSeller: false,
      newArrival: true
    }
  ];

  let runtimeUsers = [];
  let runtimeOrders = [];

  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function optionList(value, fallback = []) {
    if (Array.isArray(value)) {
      return value.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof value === "string") {
      return value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
    }
    return [...fallback];
  }

  function normalizeProduct(product) {
    const fallback = defaultProducts.find((item) => item.id === product.id) || {};
    const price = Number(product.price || fallback.price || 0);
    const oldPrice = Number(product.oldPrice || fallback.oldPrice || price);
    return {
      ...fallback,
      ...product,
      id: product.id || createId("p"),
      name: product.name || fallback.name || "Sản phẩm thời trang",
      category: product.category || fallback.category || "Áo thun",
      price,
      oldPrice,
      discount: Number.isFinite(Number(product.discount))
        ? Number(product.discount)
        : oldPrice ? Math.max(0, Math.round(((oldPrice - price) / oldPrice) * 100)) : 0,
      rating: Number(product.rating || fallback.rating || 4.5),
      stock: Number(product.stock ?? fallback.stock ?? 0),
      image: product.image || fallback.image || "images/product-placeholder.svg",
      badge: product.badge || fallback.badge || "Mới",
      sizes: optionList(product.sizes, fallback.sizes || ["S", "M", "L", "XL", "XXL"]),
      colors: optionList(product.colors, fallback.colors || ["Đen", "Trắng"]),
      material: product.material || fallback.material || "Cotton pha",
      brand: product.brand || fallback.brand || "LumiWear",
      washingInstructions: product.washingInstructions || fallback.washingInstructions || "Giặt nhẹ, phơi trong bóng râm.",
      fitType: product.fitType || fallback.fitType || "Vừa vặn",
      description: product.description || fallback.description || "",
      specs: optionList(product.specs, fallback.specs || ["Thiết kế dễ phối", "Chất liệu thoải mái"])
    };
  }

  function normalizeUser(user) {
    return {
      id: user.id || user._id || "",
      fullName: user.fullName || user.name || "Khách hàng",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "customer",
      createdAt: user.createdAt || new Date().toISOString(),
      totalOrders: Number(user.totalOrders || 0),
      completedOrders: Number(user.completedOrders || 0),
      cancelledOrders: Number(user.cancelledOrders || 0),
      totalSpending: Number(user.totalSpending || user.totalSpent || 0)
    };
  }

  function shouldUseFashionDefaults(products) {
    if (!Array.isArray(products) || !products.length) return true;
    if (read(KEYS.catalogVersion, "") === fashionCatalogVersion) return false;
    const legacyCategories = ["Máy chơi game", "Trò chơi", "Tay cầm", "Tai nghe", "Bàn phím", "Chuột", "Laptops", "Màn hình", "VR"];
    return products.some((product) => legacyCategories.includes(product.category))
      || products.some((product) => !product.sizes || !product.colors || !product.material || !product.brand);
  }

  function ensureData() {
    const storedProducts = read(KEYS.products, []);
    if (!localStorage.getItem(KEYS.products) || shouldUseFashionDefaults(storedProducts)) {
      write(KEYS.products, defaultProducts);
      write(KEYS.catalogVersion, fashionCatalogVersion);
      write(KEYS.cart, []);
    } else {
      const normalizedProducts = storedProducts.map(normalizeProduct);
      if (JSON.stringify(storedProducts) !== JSON.stringify(normalizedProducts)) {
        write(KEYS.products, normalizedProducts);
      }
      if (!localStorage.getItem(KEYS.catalogVersion)) {
        write(KEYS.catalogVersion, fashionCatalogVersion);
      }
    }
    localStorage.removeItem(KEYS.users);
    if (!localStorage.getItem(KEYS.cart)) {
      write(KEYS.cart, []);
    }
    localStorage.removeItem(KEYS.orders);
    localStorage.removeItem(KEYS.admin);
    if (!localStorage.getItem(KEYS.reviews)) {
      write(KEYS.reviews, []);
    }
  }

  function getProducts() {
    ensureData();
    return read(KEYS.products, defaultProducts).map(normalizeProduct);
  }

  function setProducts(products) {
    write(KEYS.products, products.map(normalizeProduct));
    write(KEYS.catalogVersion, fashionCatalogVersion);
  }

  function getUsers() {
    ensureData();
    return runtimeUsers.map(normalizeUser);
  }

  function setUsers(users) {
    runtimeUsers = Array.isArray(users) ? users.map(normalizeUser) : [];
  }

  function getCart() {
    ensureData();
    return read(KEYS.cart, []);
  }

  function setCart(cart) {
    write(KEYS.cart, cart);
  }

  function getOrders() {
    ensureData();
    return runtimeOrders.map(normalizeOrder);
  }

  function setOrders(orders) {
    runtimeOrders = Array.isArray(orders) ? orders.map(normalizeOrder) : [];
  }

  function getReviews() {
    ensureData();
    return read(KEYS.reviews, []);
  }

  function setReviews(reviews) {
    write(KEYS.reviews, reviews);
  }

  function getCurrentUser() {
    return read(KEYS.currentUser, null);
  }

  function setCurrentUser(user) {
    if (user) {
      write(KEYS.currentUser, user);
      return;
    }
    localStorage.removeItem(KEYS.currentUser);
  }

  function isAdminLoggedIn() {
    return read(KEYS.admin, null) === true;
  }

  function setAdminLoggedIn(value) {
    if (value) {
      write(KEYS.admin, true);
      return;
    }
    localStorage.removeItem(KEYS.admin);
  }

  function formatCurrency(value) {
    return Number(value || 0).toLocaleString("en-US", {
      style: "currency",
      currency: "USD"
    });
  }

  function formatDate(value) {
    return new Date(value).toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function formatDateTime(value) {
    return new Date(value).toLocaleString("vi-VN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function createId(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  function getCategories() {
    const categories = [...new Set(getProducts().map((product) => product.category))];
    const ordered = fashionCategories.filter((category) => categories.includes(category));
    const extras = categories.filter((category) => !fashionCategories.includes(category)).sort();
    return [...ordered, ...extras];
  }

  function findProduct(id) {
    return getProducts().find((product) => product.id === id);
  }

  function getCartItems() {
    return getCart()
      .map((item) => {
        const product = findProduct(item.productId);
        if (!product) return null;
        return {
          ...item,
          product,
          lineTotal: product.price * item.quantity
        };
      })
      .filter(Boolean);
  }

  function getCartTotal() {
    return getCartItems().reduce((sum, item) => sum + item.lineTotal, 0);
  }

  function getUserOrders(userId) {
    return getOrders()
      .filter((order) => order.userId === userId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function normalizeStatus(status) {
    if (legacyStatusMap[status]) return legacyStatusMap[status];
    return orderStatuses.includes(status) ? status : "Order placed";
  }

  function getStatusLabel(status) {
    const normalized = normalizeStatus(status);
    return statusLabels[normalized] || normalized;
  }

  function normalizePaymentMethod(method) {
    if (legacyPaymentMap[method]) return legacyPaymentMap[method];
    return paymentMethods.includes(method) ? method : "Thanh toán khi nhận hàng COD";
  }

  function firstPresent(...values) {
    return values.find((value) => value !== undefined && value !== null && value !== "");
  }

  function normalizeCoordinate(value) {
    if (value === undefined || value === null || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? Number(number.toFixed(6)) : null;
  }

  function normalizeMapLink(value) {
    const rawLink = String(value || "").trim();
    if (!rawLink) return "";

    try {
      const url = new URL(rawLink);
      const hostname = url.hostname.toLowerCase().replace(/^www\./, "");
      const isOpenStreetMap = hostname === "openstreetmap.org" || hostname.endsWith(".openstreetmap.org");
      const isGoogleMaps = hostname === "google.com"
        || hostname.endsWith(".google.com")
        || hostname === "google.com.vn"
        || hostname.endsWith(".google.com.vn")
        || hostname === "maps.app.goo.gl";

      return url.protocol === "https:" && (isOpenStreetMap || isGoogleMaps) ? url.href : "";
    } catch (error) {
      return "";
    }
  }

  function statusClass(status) {
    return normalizeStatus(status)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function normalizeOrder(order) {
    const customer = order.customer || {};
    const userId = order.userId || order.customerId || "";
    const customerName = customer.fullName || order.customerName || order.fullName || "";
    const phone = customer.phone || order.phone || "";
    const email = customer.email || order.email || "";
    const note = customer.note || order.note || "";
    const date = order.date || order.orderDate || new Date().toISOString();
    const rawItems = order.items || order.productList || [];
    const items = rawItems.map((item) => {
      const price = Number(item.price || 0);
      const quantity = Number(item.quantity || 1);
      return {
        productId: item.productId || item.id || "",
        name: item.name || item.productName || "",
        image: item.image || "",
        price,
        quantity,
        size: item.size || "",
        color: item.color || "",
        lineTotal: Number(item.lineTotal || item.total || price * quantity)
      };
    });
    const subtotal = Number(order.subtotal || items.reduce((sum, item) => sum + item.lineTotal, 0));
    const shipping = Number(order.shipping || 0);
    const total = Number(order.total || order.totalPrice || subtotal + shipping);
    const legacyAddress = customer.address || order.address || order.shippingAddressText || "";
    const shippingAddress = order.shippingAddress || {
      province: "",
      district: "",
      ward: "",
      detail: legacyAddress,
      fullAddress: legacyAddress
    };
    const shippingLocation = order.shippingLocation || order.location || {};
    const latitude = normalizeCoordinate(firstPresent(order.latitude, shippingLocation.latitude, shippingAddress.latitude));
    const longitude = normalizeCoordinate(firstPresent(order.longitude, shippingLocation.longitude, shippingAddress.longitude));
    const mapLink = normalizeMapLink(firstPresent(order.mapLink, shippingLocation.mapLink, shippingAddress.mapLink));
    const fullAddress = shippingAddress.fullAddress || [
      shippingAddress.detail,
      shippingAddress.ward,
      shippingAddress.district,
      shippingAddress.province
    ].filter(Boolean).join(", ");

    return {
      ...order,
      userId,
      customerId: userId,
      customerName,
      phone,
      email,
      note,
      date,
      orderDate: date,
      customer: {
        fullName: customerName,
        phone,
        email,
        note
      },
      shippingAddress: {
        province: shippingAddress.province || "",
        district: shippingAddress.district || "",
        ward: shippingAddress.ward || "",
        detail: shippingAddress.detail || legacyAddress,
        fullAddress,
        latitude,
        longitude,
        mapLink
      },
      shippingAddressText: fullAddress,
      latitude,
      longitude,
      mapLink,
      shippingLocation: {
        latitude,
        longitude,
        mapLink
      },
      currentLocation: order.currentLocation || {
        latitude,
        longitude,
        label: "Vị trí giao hàng hiện tại",
        mapLink
      },
      statusHistory: Array.isArray(order.statusHistory) ? order.statusHistory.map((entry) => ({
        id: entry.id || entry._id || createId("HIS"),
        status: normalizeStatus(entry.status),
        note: entry.note || "",
        location: entry.location || {},
        createdAt: entry.createdAt || entry.date || new Date().toISOString()
      })) : [],
      items,
      productList: items,
      subtotal,
      shipping,
      total,
      totalPrice: total,
      paymentMethod: normalizePaymentMethod(order.paymentMethod),
      status: normalizeStatus(order.status)
    };
  }

  function getOrderById(orderId) {
    return getOrders().find((order) => order.id === orderId) || null;
  }

  function getUserOrderById(orderId, userId) {
    const order = getOrderById(orderId);
    return order && order.userId === userId ? order : null;
  }

  function getFullAddress(order) {
    const normalized = normalizeOrder(order);
    return normalized.shippingAddress.fullAddress;
  }

  function canCancelOrder(order) {
    return Boolean(order && cancelableStatuses.includes(normalizeStatus(order.status)));
  }

  function cancelOrder(orderId, userId) {
    const orders = getOrders();
    const order = orders.find((item) => item.id === orderId);
    if (!order || order.userId !== userId) {
      return { ok: false, message: "Không tìm thấy đơn hàng của bạn." };
    }
    if (!canCancelOrder(order)) {
      return { ok: false, message: "Đơn hàng này không còn được phép hủy." };
    }

    order.status = "Cancelled";
    setOrders(orders);
    return { ok: true, order };
  }

  function updateOrderStatus(orderId, status) {
    const nextStatus = normalizeStatus(status);
    if (!orderStatuses.includes(nextStatus)) {
      return { ok: false, message: "Trạng thái đơn hàng không hợp lệ." };
    }

    const orders = getOrders();
    const order = orders.find((item) => item.id === orderId);
    if (!order) {
      return { ok: false, message: "Không tìm thấy đơn hàng." };
    }

    order.status = nextStatus;
    setOrders(orders);
    return { ok: true, order };
  }

  function getProductReviews(productId) {
    return getReviews()
      .filter((review) => review.productId === productId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }

  function getProductRatingSummary(productId) {
    const reviews = getProductReviews(productId);
    if (!reviews.length) {
      return { average: 0, count: 0 };
    }

    const total = reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0);
    return {
      average: Number((total / reviews.length).toFixed(1)),
      count: reviews.length
    };
  }

  function getReviewEligibility(userId, productId) {
    if (!userId) {
      return {
        canReview: false,
        hasCompletedPurchase: false,
        alreadyReviewed: false,
        message: "Vui lòng đăng nhập để đánh giá sản phẩm."
      };
    }

    const completedOrder = getOrders().find((order) => {
      return order.userId === userId
        && completedStatuses.includes(normalizeStatus(order.status))
        && order.items.some((item) => item.productId === productId);
    });
    const alreadyReviewed = getReviews().some((review) => {
      return review.userId === userId && review.productId === productId;
    });

    if (!completedOrder) {
      return {
        canReview: false,
        hasCompletedPurchase: false,
        alreadyReviewed,
        message: "Bạn chỉ có thể đánh giá sản phẩm đã mua trong đơn hàng hoàn thành."
      };
    }

    if (alreadyReviewed) {
      return {
        canReview: false,
        hasCompletedPurchase: true,
        alreadyReviewed: true,
        completedOrderId: completedOrder.id,
        message: "Bạn đã đánh giá sản phẩm này."
      };
    }

    return {
      canReview: true,
      hasCompletedPurchase: true,
      alreadyReviewed: false,
      completedOrderId: completedOrder.id,
      message: "Bạn có thể đánh giá sản phẩm này."
    };
  }

  function addProductReview(input) {
    const rating = Number(input.rating);
    const comment = String(input.comment || "").trim();
    const eligibility = getReviewEligibility(input.userId, input.productId);

    if (!eligibility.canReview) {
      return { ok: false, message: eligibility.message };
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return { ok: false, message: "Số sao đánh giá phải từ 1 đến 5." };
    }
    if (!comment) {
      return { ok: false, message: "Vui lòng nhập nội dung đánh giá." };
    }

    const review = {
      id: createId("REV"),
      userId: input.userId,
      userName: input.userName,
      productId: input.productId,
      rating,
      comment,
      date: new Date().toISOString()
    };
    const reviews = getReviews();
    reviews.unshift(review);
    setReviews(reviews);
    return { ok: true, review };
  }

  function getDashboardStats() {
    const orders = getOrders();
    const reviews = getReviews();
    const users = getUsers();
    const products = getProducts();
    const completedOrders = orders.filter((order) => completedStatuses.includes(normalizeStatus(order.status)));
    const completedRevenue = completedOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);
    const productSales = new Map();
    const customerSales = new Map();
    const revenueDays = new Map();

    completedOrders.forEach((order) => {
      const dateKey = new Date(order.date).toISOString().slice(0, 10);
      revenueDays.set(dateKey, (revenueDays.get(dateKey) || 0) + Number(order.total || 0));

      const user = users.find((item) => item.id === order.userId);
      const customer = customerSales.get(order.userId) || {
        userId: order.userId,
        name: order.customer.fullName || user?.fullName || "Khách",
        orders: 0,
        totalSpent: 0
      };
      customer.orders += 1;
      customer.totalSpent += Number(order.total || 0);
      customerSales.set(order.userId, customer);

      order.items.forEach((item) => {
        const current = productSales.get(item.productId) || {
          productId: item.productId,
          name: item.name,
          quantity: 0,
          revenue: 0
        };
        current.quantity += Number(item.quantity || 0);
        current.revenue += Number(item.lineTotal || 0);
        productSales.set(item.productId, current);
      });
    });

    const ratedProducts = getProducts()
      .map((product) => ({
        productId: product.id,
        name: product.name,
        ...getProductRatingSummary(product.id)
      }))
      .filter((product) => product.count > 0)
      .sort((a, b) => b.average - a.average || b.count - a.count);

    return {
      totalOrders: orders.length,
      totalCustomers: users.length,
      totalProducts: products.length,
      completedRevenue,
      pendingOrders: orders.filter((order) => normalizeStatus(order.status) === "Order placed").length,
      shippingOrders: orders.filter((order) => ["Handed to delivery service", "In transit", "Out for delivery"].includes(normalizeStatus(order.status))).length,
      completedOrders: completedOrders.length,
      cancelledOrders: orders.filter((order) => cancelledStatuses.includes(normalizeStatus(order.status))).length,
      topProducts: [...productSales.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5),
      topCustomers: [...customerSales.values()].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 5),
      revenueByDay: [...revenueDays.entries()]
        .map(([date, revenue]) => ({ date, revenue }))
        .sort((a, b) => a.date.localeCompare(b.date)),
      reviewCount: reviews.length,
      topRatedProduct: ratedProducts[0] || null
    };
  }

  function getCustomerStats(userId) {
    const orders = getUserOrders(userId);
    const completedOrders = orders.filter((order) => completedStatuses.includes(normalizeStatus(order.status)));
    const totalSpent = completedOrders.reduce((sum, order) => sum + Number(order.total || 0), 0);

    return {
      totalOrders: orders.length,
      completedOrders: completedOrders.length,
      pendingOrders: orders.filter((order) => normalizeStatus(order.status) === "Order placed").length,
      cancelledOrders: orders.filter((order) => cancelledStatuses.includes(normalizeStatus(order.status))).length,
      totalSpent
    };
  }

  window.Store = {
    KEYS,
    adminCredentials,
    orderStatuses,
    statusLabels,
    cancelableStatuses,
    completedStatuses,
    cancelledStatuses,
    paymentMethods,
    defaultProducts,
    ensureData,
    read,
    write,
    getProducts,
    setProducts,
    getUsers,
    setUsers,
    getCart,
    setCart,
    getOrders,
    setOrders,
    getReviews,
    setReviews,
    getCurrentUser,
    setCurrentUser,
    isAdminLoggedIn,
    setAdminLoggedIn,
    formatCurrency,
    formatDate,
    formatDateTime,
    createId,
    getCategories,
    findProduct,
    getCartItems,
    getCartTotal,
    getUserOrders,
    normalizeStatus,
    getStatusLabel,
    statusClass,
    getOrderById,
    getUserOrderById,
    getFullAddress,
    canCancelOrder,
    cancelOrder,
    updateOrderStatus,
    getProductReviews,
    getProductRatingSummary,
    getReviewEligibility,
    addProductReview,
    getDashboardStats,
    getCustomerStats
  };

  ensureData();
})();
