(function () {
  function setMessage(form, message, type = "error") {
    const messageBox = form.querySelector("[data-form-message]");
    if (!messageBox) return;
    messageBox.textContent = message;
    messageBox.className = `form-message ${type}`;
  }

  function isEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function isPhone(value) {
    return /^(0|\+84)[0-9\s.-]{8,14}$/.test(value);
  }

  function escape(value) {
    return App.escapeHtml(value);
  }

  const fallbackAddressData = [
    {
      name: "Hà Nội",
      districts: [
        { name: "Quận Ba Đình", wards: ["Phường Phúc Xá", "Phường Trúc Bạch", "Phường Điện Biên"] },
        { name: "Quận Hoàn Kiếm", wards: ["Phường Hàng Bạc", "Phường Hàng Bài", "Phường Tràng Tiền"] }
      ]
    },
    {
      name: "TP. Hồ Chí Minh",
      districts: [
        { name: "Quận 1", wards: ["Phường Bến Nghé", "Phường Bến Thành", "Phường Đa Kao"] },
        { name: "Quận 3", wards: ["Phường Võ Thị Sáu", "Phường 9", "Phường 10"] }
      ]
    },
    {
      name: "Hải Dương",
      districts: [
        { name: "Thành phố Hải Dương", wards: ["Phường Trần Phú", "Phường Nguyễn Trãi", "Phường Hải Tân"] },
        { name: "Thành phố Chí Linh", wards: ["Phường Sao Đỏ", "Phường Cộng Hòa", "Phường Hoàng Tân"] }
      ]
    },
    {
      name: "Đà Nẵng",
      districts: [
        { name: "Quận Hải Châu", wards: ["Phường Hải Châu I", "Phường Hải Châu II", "Phường Thạch Thang"] },
        { name: "Quận Sơn Trà", wards: ["Phường An Hải Bắc", "Phường An Hải Đông", "Phường Mân Thái"] }
      ]
    }
  ];

  const defaultMapCenter = [16.047079, 108.20623];
  let checkoutMap = null;
  let checkoutMarker = null;

  function getAddressData() {
    return Array.isArray(window.AddressData) && window.AddressData.length ? window.AddressData : fallbackAddressData;
  }

  function populateSelect(select, options, placeholder, disabled = false) {
    if (!select) return;
    select.innerHTML = [
      `<option value="">${escape(placeholder)}</option>`,
      ...options.map((option) => `<option value="${escape(option)}">${escape(option)}</option>`)
    ].join("");
    select.disabled = disabled;
  }

  function findAddressItem(items, name) {
    return items.find((item) => item.name === name) || null;
  }

  function initAddressSelectors() {
    const provinceSelect = document.querySelector("#province");
    const districtSelect = document.querySelector("#district");
    const wardSelect = document.querySelector("#ward");
    if (!provinceSelect || !districtSelect || !wardSelect || provinceSelect.tagName !== "SELECT") return;

    const addressData = getAddressData();
    populateSelect(provinceSelect, addressData.map((province) => province.name), "Chọn Tỉnh / Thành phố");
    populateSelect(districtSelect, [], "Chọn Quận / Huyện", true);
    populateSelect(wardSelect, [], "Chọn Xã / Phường", true);

    provinceSelect.addEventListener("change", () => {
      const province = findAddressItem(addressData, provinceSelect.value);
      const districts = province ? province.districts : [];
      populateSelect(districtSelect, districts.map((district) => district.name), "Chọn Quận / Huyện", !districts.length);
      populateSelect(wardSelect, [], "Chọn Xã / Phường", true);
    });

    districtSelect.addEventListener("change", () => {
      const province = findAddressItem(addressData, provinceSelect.value);
      const district = province ? findAddressItem(province.districts, districtSelect.value) : null;
      const wards = district ? district.wards : [];
      populateSelect(wardSelect, wards, "Chọn Xã / Phường", !wards.length);
    });
  }

  function normalizeCoordinate(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? Number(number.toFixed(6)) : null;
  }

  function createMapLink(latitude, longitude) {
    const lat = Number(latitude).toFixed(6);
    const lng = Number(longitude).toFixed(6);
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
  }

  function setLocationMessage(message, type = "info") {
    const messageBox = document.querySelector("#location-message");
    if (!messageBox) return;
    messageBox.textContent = message;
    messageBox.className = `location-message ${type}`;
  }

  function updateCoordinateFields(latitude, longitude) {
    const lat = normalizeCoordinate(latitude);
    const lng = normalizeCoordinate(longitude);
    if (lat === null || lng === null) return;

    const latText = lat.toFixed(6);
    const lngText = lng.toFixed(6);
    const mapLink = createMapLink(lat, lng);
    const form = document.querySelector("#checkout-form");
    const coordinateText = document.querySelector("#location-coordinates");

    if (form?.latitude) form.latitude.value = latText;
    if (form?.longitude) form.longitude.value = lngText;
    if (form?.mapLink) form.mapLink.value = mapLink;
    if (coordinateText) {
      coordinateText.innerHTML = `
        Tọa độ đã chọn: <strong>${escape(latText)}</strong>, <strong>${escape(lngText)}</strong>
        · <a href="${escape(mapLink)}" target="_blank" rel="noopener">Mở bản đồ</a>
      `;
    }
  }

  function ensureMap() {
    const mapElement = document.querySelector("#checkout-map");
    if (!mapElement) return null;
    if (!window.L) {
      setLocationMessage("Không tải được bản đồ. Vui lòng kiểm tra kết nối mạng, đơn hàng vẫn có thể đặt bình thường.", "error");
      return null;
    }
    if (checkoutMap) {
      setTimeout(() => checkoutMap.invalidateSize(), 0);
      return checkoutMap;
    }

    checkoutMap = window.L.map(mapElement).setView(defaultMapCenter, 5);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(checkoutMap);

    // Cho phép khách bấm trực tiếp lên bản đồ nếu không muốn dùng định vị trình duyệt.
    checkoutMap.on("click", (event) => {
      placeMarker(event.latlng.lat, event.latlng.lng, {
        message: "Đã chọn vị trí giao hàng trên bản đồ.",
        zoom: 16
      });
    });

    setTimeout(() => checkoutMap.invalidateSize(), 120);
    return checkoutMap;
  }

  function placeMarker(latitude, longitude, options = {}) {
    const lat = normalizeCoordinate(latitude);
    const lng = normalizeCoordinate(longitude);
    if (lat === null || lng === null) return false;

    updateCoordinateFields(lat, lng);
    const map = ensureMap();
    if (!map) {
      setLocationMessage("Đã lưu tọa độ vị trí hiện tại, nhưng bản đồ chưa tải được để hiển thị ghim.", "info");
      return true;
    }

    const position = [lat, lng];
    if (!checkoutMarker) {
      checkoutMarker = window.L.marker(position, { draggable: true }).addTo(map);
      checkoutMarker.on("dragend", () => {
        const nextPosition = checkoutMarker.getLatLng();
        updateCoordinateFields(nextPosition.lat, nextPosition.lng);
        setLocationMessage("Đã cập nhật vị trí giao hàng từ ghim bản đồ.", "success");
      });
    } else {
      checkoutMarker.setLatLng(position);
    }

    if (options.moveMap !== false) {
      map.setView(position, options.zoom || 16);
    }
    if (options.message) {
      setLocationMessage(options.message, options.type || "success");
    }
    return true;
  }

  function getGeolocationErrorMessage(error) {
    if (error.code === 1) {
      return "Trình duyệt đã chặn quyền vị trí. Vui lòng cấp quyền hoặc bấm trên bản đồ để chọn vị trí giao hàng.";
    }
    if (error.code === 2) {
      return "Không thể xác định vị trí hiện tại. Bạn có thể bấm trên bản đồ để chọn vị trí giao hàng.";
    }
    if (error.code === 3) {
      return "Yêu cầu định vị đã quá thời gian chờ. Vui lòng thử lại hoặc chọn vị trí trên bản đồ.";
    }
    return "Không thể lấy vị trí hiện tại. Đơn hàng vẫn có thể đặt bình thường.";
  }

  function bindLocationButton() {
    const button = document.querySelector("#use-location-button");
    if (!button) return;

    const defaultLabel = button.innerHTML;
    button.addEventListener("click", () => {
      if (!window.navigator?.geolocation) {
        setLocationMessage("Trình duyệt không hỗ trợ định vị. Bạn có thể bấm trên bản đồ để chọn vị trí giao hàng.", "error");
        return;
      }

      button.disabled = true;
      button.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Đang lấy vị trí...`;
      setLocationMessage("Đang yêu cầu quyền truy cập vị trí từ trình duyệt...", "info");

      window.navigator.geolocation.getCurrentPosition(
        (position) => {
          button.disabled = false;
          button.innerHTML = defaultLabel;
          placeMarker(position.coords.latitude, position.coords.longitude, {
            message: "Đã lấy vị trí hiện tại. Bạn có thể kéo ghim để chỉnh lại điểm giao hàng.",
            zoom: 17
          });
        },
        (error) => {
          button.disabled = false;
          button.innerHTML = defaultLabel;
          setLocationMessage(getGeolocationErrorMessage(error), "error");
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    });
  }

  function initCheckoutAddress() {
    initAddressSelectors();
    ensureMap();
    bindLocationButton();
  }

  function getOrderMapLink(order) {
    return order.mapLink || order.shippingLocation?.mapLink || order.shippingAddress?.mapLink || "";
  }

  async function loadCurrentUserOrders() {
    if (!window.Api || !Api.getToken()) {
      throw new Error("Vui lòng đăng nhập lại để tải đơn hàng từ máy chủ.");
    }
    return Api.orders.listMine ? Api.orders.listMine() : Api.orders.list();
  }

  function hasOrderCoordinates(order) {
    return normalizeCoordinate(order.latitude ?? order.shippingLocation?.latitude ?? order.shippingAddress?.latitude) !== null
      && normalizeCoordinate(order.longitude ?? order.shippingLocation?.longitude ?? order.shippingAddress?.longitude) !== null;
  }

  function renderOrderLocationDetails(order) {
    const latitude = normalizeCoordinate(order.latitude ?? order.shippingLocation?.latitude ?? order.shippingAddress?.latitude);
    const longitude = normalizeCoordinate(order.longitude ?? order.shippingLocation?.longitude ?? order.shippingAddress?.longitude);
    const mapLink = getOrderMapLink(order);

    return `
      <p><strong>Địa chỉ cụ thể:</strong> ${escape(order.shippingAddress.detail || "")}</p>
      <p><strong>Tọa độ:</strong> ${hasOrderCoordinates(order) ? `${escape(latitude.toFixed(6))}, ${escape(longitude.toFixed(6))}` : "Chưa có vị trí bản đồ."}</p>
      <p><strong>Bản đồ:</strong> ${mapLink
        ? `<a class="text-link" href="${escape(mapLink)}" target="_blank" rel="noopener">Mở vị trí giao hàng</a>`
        : "Chưa có liên kết bản đồ."}
      </p>
    `;
  }

  function renderCheckout() {
    const form = document.querySelector("#checkout-form");
    const summary = document.querySelector("#checkout-summary");
    if (!form || !summary) return;

    const user = Store.getCurrentUser();
    const items = Store.getCartItems();

    if (!user) {
      form.innerHTML = `
        <div class="empty-state compact">
          <i class="fa-solid fa-lock"></i>
          <h2>Cần đăng nhập</h2>
          <p>Vui lòng đăng nhập trước khi thanh toán để lưu lịch sử đơn hàng.</p>
          <a class="btn btn-primary" href="login.html">Đăng nhập</a>
        </div>
      `;
    } else {
      form.fullName.value = user.fullName || "";
      form.email.value = user.email || "";
      form.phone.value = user.phone || "";
    }

    if (!items.length) {
      summary.innerHTML = `
        <div class="empty-state compact">
          <i class="fa-solid fa-bag-shopping"></i>
          <h2>Chưa có sản phẩm để thanh toán</h2>
          <p>Giỏ hàng của bạn đang trống.</p>
          <a class="btn btn-primary" href="products.html">Xem sản phẩm</a>
        </div>
      `;
      const button = form.querySelector("button[type='submit']");
      if (button) button.disabled = true;
      return;
    }

    const subtotal = Store.getCartTotal();
    const shipping = subtotal >= 300 ? 0 : 12;
    const total = subtotal + shipping;
    summary.innerHTML = `
      <h2>Tóm tắt đơn hàng</h2>
      <div class="checkout-items">
        ${items.map(({ product, quantity, lineTotal, size, color }) => `
          <div class="checkout-line">
            <img src="${product.image}" alt="${escape(product.name)}">
            <div>
              <strong>${escape(product.name)}</strong>
              <small>Size ${escape(size)} · Màu ${escape(color)} · ${quantity} x ${Store.formatCurrency(product.price)}</small>
            </div>
            <span>${Store.formatCurrency(lineTotal)}</span>
          </div>
        `).join("")}
      </div>
      <div class="summary-row"><span>Tạm tính</span><strong>${Store.formatCurrency(subtotal)}</strong></div>
      <div class="summary-row"><span>Phí vận chuyển</span><strong>${shipping ? Store.formatCurrency(shipping) : "Miễn phí"}</strong></div>
      <div class="summary-row total"><span>Tổng cộng</span><strong>${Store.formatCurrency(total)}</strong></div>
    `;
  }

  function bindCheckout() {
    const form = document.querySelector("#checkout-form");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const user = Store.getCurrentUser();
      const items = Store.getCartItems();
      const submitButton = form.querySelector("button[type='submit']");
      if (!user) {
        setMessage(form, "Vui lòng đăng nhập trước khi đặt hàng.");
        return;
      }
      if (!window.Api || !Api.getToken()) {
        setMessage(form, "Phiên đăng nhập chưa sẵn sàng. Vui lòng đăng nhập lại.");
        return;
      }
      if (!items.length) {
        setMessage(form, "Giỏ hàng của bạn đang trống.");
        return;
      }

      const fullName = form.fullName.value.trim();
      const phone = form.phone.value.trim();
      const email = form.email.value.trim();
      const province = form.province.value.trim();
      const district = form.district.value.trim();
      const ward = form.ward.value.trim();
      const detail = form.addressDetail.value.trim();
      const paymentMethod = form.paymentMethod.value;
      const note = form.note.value.trim();
      const latitude = normalizeCoordinate(form.latitude?.value);
      const longitude = normalizeCoordinate(form.longitude?.value);
      const mapLink = form.mapLink?.value || (latitude !== null && longitude !== null ? createMapLink(latitude, longitude) : "");

      if (!fullName || !phone || !email || !province || !district || !ward || !detail || !paymentMethod) {
        setMessage(form, "Vui lòng nhập đầy đủ thông tin bắt buộc.");
        return;
      }
      if (!isPhone(phone)) {
        setMessage(form, "Số điện thoại không đúng định dạng.");
        return;
      }
      if (!isEmail(email)) {
        setMessage(form, "Email không đúng định dạng.");
        return;
      }

      const subtotal = Store.getCartTotal();
      const shipping = subtotal >= 300 ? 0 : 12;
      const total = subtotal + shipping;
      const shippingAddress = {
        province,
        district,
        ward,
        detail,
        fullAddress: [detail, ward, district, province].join(", "),
        latitude,
        longitude,
        mapLink
      };
      const orderPayload = {
        customerName: fullName,
        phone,
        email,
        address: shippingAddress.fullAddress,
        shippingAddress,
          products: items.map(({ product, quantity, lineTotal, size, color }) => ({
          productId: product.id,
          name: product.name,
          category: product.category,
          image: product.image,
          price: product.price,
          quantity,
          size,
          color,
          lineTotal
        })),
        subtotal,
        shipping,
        totalPrice: total,
        paymentMethod,
        note,
        latitude,
        longitude,
        mapLink
      };

      if (latitude === null || longitude === null) {
        setLocationMessage("Bạn chưa chọn vị trí bản đồ. Đơn hàng vẫn được tạo, nhưng thêm vị trí giúp giao hàng chính xác hơn.", "info");
        App.showToast("Bạn chưa chọn vị trí bản đồ. Đơn hàng vẫn được ghi nhận.", "info");
      }

      try {
        if (submitButton) submitButton.disabled = true;
        const result = await Api.orders.create(orderPayload);
        Store.setOrders([result.order, ...Store.getOrders()]);
        Store.setCart([]);
        App.updateCartCount();
        setMessage(form, "Đặt hàng thành công. Đang chuyển sang lịch sử đơn hàng...", "success");
        setTimeout(() => {
          window.location.href = "orders.html";
        }, 650);
      } catch (error) {
        setMessage(form, error.message || "Không thể đặt hàng. Vui lòng thử lại.");
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  function renderOrderProducts(order) {
    return order.items.map((item) => `
      <div class="order-product">
        <img src="${item.image}" alt="${escape(item.name)}">
        <div>
          <span>${escape(item.name)}</span>
          <small>Size ${escape(item.size)} · Màu ${escape(item.color)} · ${item.quantity} x ${Store.formatCurrency(item.price)}</small>
        </div>
        <strong>${Store.formatCurrency(item.lineTotal)}</strong>
      </div>
    `).join("");
  }

  function reviewButtons(order) {
    if (!Store.completedStatuses.includes(Store.normalizeStatus(order.status))) return "";
    return `
      <div class="button-row">
        ${order.items.map((item) => `
          <a class="btn btn-accent btn-sm" href="product-detail.html?id=${encodeURIComponent(item.productId)}#product-reviews">
            <i class="fa-solid fa-star"></i> Đánh giá ${escape(item.name)}
          </a>
        `).join("")}
      </div>
    `;
  }

  function orderActions(order) {
    return `
      <div class="button-row">
        <a class="btn btn-ghost btn-sm" href="order-detail.html?id=${encodeURIComponent(order.id)}">
          <i class="fa-solid fa-eye"></i> Xem chi tiết
        </a>
        <a class="btn btn-primary btn-sm" href="order-tracking.html?id=${encodeURIComponent(order.id)}">
          <i class="fa-solid fa-location-dot"></i> Theo dõi
        </a>
        ${Store.canCancelOrder(order) ? `
          <button class="btn btn-danger btn-sm" type="button" data-cancel-order="${order.id}">
            <i class="fa-solid fa-ban"></i> Hủy đơn
          </button>
        ` : ""}
      </div>
    `;
  }

  async function renderOrders() {
    const root = document.querySelector("#orders-list");
    if (!root) return;

    const user = Store.getCurrentUser();
    if (!user) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-lock"></i>
          <h2>Đăng nhập để xem đơn hàng</h2>
          <p>Lịch sử đơn hàng được liên kết với tài khoản khách hàng của bạn.</p>
          <a class="btn btn-primary" href="login.html">Đăng nhập</a>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="empty-state wide">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <h2>Đang tải đơn hàng</h2>
        <p>Vui lòng chờ trong giây lát.</p>
      </div>
    `;

    let orders = [];
    try {
      orders = (await loadCurrentUserOrders()).filter((order) => order.userId === user.id || user.role === "admin");
    } catch (error) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-circle-exclamation"></i>
          <h2>Không thể tải đơn hàng</h2>
          <p>${escape(error.message || "Vui lòng kiểm tra backend và thử lại.")}</p>
        </div>
      `;
      return;
    }

    if (!orders.length) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-receipt"></i>
          <h2>Chưa có đơn hàng</h2>
          <p>Các đơn hàng đã đặt sẽ xuất hiện tại đây.</p>
          <a class="btn btn-primary" href="products.html">Bắt đầu mua sắm</a>
        </div>
      `;
      return;
    }

    root.innerHTML = orders.map((order) => `
      <article class="order-card">
        <div class="order-head">
          <div>
            <strong>${escape(order.id)}</strong>
            <span>${Store.formatDate(order.date)}</span>
          </div>
          <span class="status-pill ${Store.statusClass(order.status)}">${escape(Store.getStatusLabel(order.status))}</span>
        </div>
        <div class="order-meta">
          <p><strong>Người nhận:</strong> ${escape(order.customer.fullName)} - ${escape(order.customer.phone)}</p>
          <p><strong>Địa chỉ:</strong> ${escape(Store.getFullAddress(order))}</p>
          ${getOrderMapLink(order) ? `<p><strong>Bản đồ:</strong> <a class="text-link" href="${escape(getOrderMapLink(order))}" target="_blank" rel="noopener">Xem vị trí giao hàng</a></p>` : ""}
        </div>
        <div class="order-products">${renderOrderProducts(order)}</div>
        <div class="summary-row"><span>Thanh toán</span><strong>${escape(order.paymentMethod)}</strong></div>
        <div class="summary-row total"><span>Tổng cộng</span><strong>${Store.formatCurrency(order.total)}</strong></div>
        ${orderActions(order)}
        ${reviewButtons(order)}
      </article>
    `).join("");
  }

  async function renderOrderDetail() {
    const root = document.querySelector("#order-detail-content");
    if (!root) return;

    const user = Store.getCurrentUser();
    if (!user) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-lock"></i>
          <h2>Cần đăng nhập</h2>
          <p>Vui lòng đăng nhập để xem đơn hàng này.</p>
          <a class="btn btn-primary" href="login.html">Đăng nhập</a>
        </div>
      `;
      return;
    }

    const orderId = new URLSearchParams(window.location.search).get("id");
    root.innerHTML = `
      <div class="empty-state wide">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <h2>Đang tải chi tiết đơn hàng</h2>
        <p>Vui lòng chờ trong giây lát.</p>
      </div>
    `;

    let order = null;
    try {
      const orders = await loadCurrentUserOrders();
      order = orders.find((item) => item.id === orderId && (item.userId === user.id || user.role === "admin")) || null;
    } catch (error) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-circle-exclamation"></i>
          <h2>Không thể tải đơn hàng</h2>
          <p>${escape(error.message || "Vui lòng kiểm tra backend và thử lại.")}</p>
        </div>
      `;
      return;
    }

    if (!order) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-receipt"></i>
          <h2>Không tìm thấy đơn hàng</h2>
          <p>Bạn chỉ có thể xem đơn hàng thuộc tài khoản của mình.</p>
          <a class="btn btn-primary" href="orders.html">Quay lại đơn hàng</a>
        </div>
      `;
      return;
    }

    document.title = `${order.id} | LumiWear`;
    root.innerHTML = `
      <article class="order-detail-card">
        <div class="order-head">
          <div>
            <p class="eyebrow">Chi tiết đơn hàng</p>
            <h1>${escape(order.id)}</h1>
            <span>${Store.formatDate(order.date)}</span>
          </div>
          <span class="status-pill ${Store.statusClass(order.status)}">${escape(Store.getStatusLabel(order.status))}</span>
        </div>

        <div class="detail-grid">
          <section>
            <h2>Thông tin người nhận</h2>
            <p><strong>ID người dùng:</strong> ${escape(order.userId)}</p>
            <p><strong>Họ tên:</strong> ${escape(order.customer.fullName)}</p>
            <p><strong>Số điện thoại:</strong> ${escape(order.customer.phone)}</p>
            <p><strong>Email:</strong> ${escape(order.customer.email)}</p>
          </section>
          <section>
            <h2>Địa chỉ giao hàng</h2>
            <p>${escape(Store.getFullAddress(order))}</p>
            <p><strong>Tỉnh/Thành:</strong> ${escape(order.shippingAddress.province)}</p>
            <p><strong>Quận/Huyện:</strong> ${escape(order.shippingAddress.district)}</p>
            <p><strong>Xã/Phường:</strong> ${escape(order.shippingAddress.ward)}</p>
            ${renderOrderLocationDetails(order)}
          </section>
        </div>

        <section>
          <h2>Danh sách sản phẩm</h2>
          <div class="order-products">${renderOrderProducts(order)}</div>
        </section>

        <div class="summary-card inline-summary">
          <div class="summary-row"><span>Tạm tính</span><strong>${Store.formatCurrency(order.subtotal)}</strong></div>
          <div class="summary-row"><span>Phí vận chuyển</span><strong>${order.shipping ? Store.formatCurrency(order.shipping) : "Miễn phí"}</strong></div>
          <div class="summary-row"><span>Thanh toán</span><strong>${escape(order.paymentMethod)}</strong></div>
          <div class="summary-row total"><span>Tổng cộng</span><strong>${Store.formatCurrency(order.total)}</strong></div>
        </div>

        <section>
          <h2>Ghi chú</h2>
          <p class="muted">${escape(order.customer.note || "Không có ghi chú.")}</p>
        </section>

        <div class="button-row">
          <a class="btn btn-ghost" href="orders.html">Quay lại đơn hàng</a>
          <a class="btn btn-primary" href="order-tracking.html?id=${encodeURIComponent(order.id)}">
            <i class="fa-solid fa-location-dot"></i> Theo dõi đơn hàng
          </a>
          ${Store.canCancelOrder(order) ? `
            <button class="btn btn-danger" type="button" data-cancel-order="${order.id}">
              <i class="fa-solid fa-ban"></i> Hủy đơn hàng
            </button>
          ` : ""}
        </div>
        ${reviewButtons(order)}
      </article>
    `;
  }

  function bindOrderActions() {
    document.addEventListener("click", async (event) => {
      const cancelButton = event.target.closest("[data-cancel-order]");
      if (!cancelButton) return;

      const confirmed = window.confirm("Bạn có chắc chắn muốn hủy đơn hàng này?");
      if (!confirmed) return;

      const user = Store.getCurrentUser();
      if (!user || !window.Api || !Api.getToken()) {
        App.showToast("Vui lòng đăng nhập lại để hủy đơn hàng.", "error");
        return;
      }

      try {
        cancelButton.disabled = true;
        const result = await Api.orders.updateStatus(cancelButton.dataset.cancelOrder, "Cancelled");
        const orders = Store.getOrders().map((order) => order.id === result.order.id ? result.order : order);
        Store.setOrders(orders);
        App.showToast("Đơn hàng đã được hủy.", "info");
        renderOrders();
        renderOrderDetail();
        return;
      } catch (error) {
        App.showToast(error.message || "Không thể hủy đơn hàng.", "error");
      } finally {
        cancelButton.disabled = false;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderCheckout();
    initCheckoutAddress();
    bindCheckout();
    renderOrders();
    renderOrderDetail();
    bindOrderActions();
  });
})();
