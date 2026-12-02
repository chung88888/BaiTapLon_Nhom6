(function () {
  const warehouseFallback = {
    latitude: 21.027763,
    longitude: 105.83416,
    label: "LumiWear Warehouse - Hà Nội"
  };
  let trackingMap = null;

  function escape(value) {
    return App.escapeHtml(value);
  }

  function normalizeCoordinate(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? Number(number.toFixed(6)) : null;
  }

  function hasLocation(location) {
    return normalizeCoordinate(location?.latitude) !== null && normalizeCoordinate(location?.longitude) !== null;
  }

  function locationPoint(location) {
    return [normalizeCoordinate(location.latitude), normalizeCoordinate(location.longitude)];
  }

  function statusIndex(status) {
    return Math.max(0, Store.orderStatuses.indexOf(Store.normalizeStatus(status)));
  }

  function simulatedLocation(order, warehouse) {
    const destination = {
      latitude: normalizeCoordinate(order.shippingAddress?.latitude),
      longitude: normalizeCoordinate(order.shippingAddress?.longitude),
      label: "Địa chỉ giao hàng"
    };
    if (!hasLocation(destination)) return warehouse;

    const progress = Math.min(0.92, statusIndex(order.status) / Math.max(1, Store.orderStatuses.length - 1));
    return {
      latitude: Number((warehouse.latitude + (destination.latitude - warehouse.latitude) * progress).toFixed(6)),
      longitude: Number((warehouse.longitude + (destination.longitude - warehouse.longitude) * progress).toFixed(6)),
      label: "Vị trí giao hàng mô phỏng"
    };
  }

  function renderProducts(order) {
    return order.items.map((item) => `
      <div class="order-product">
        <img src="${escape(item.image)}" alt="${escape(item.name)}">
        <div>
          <span>${escape(item.name)}</span>
          <small>Size ${escape(item.size)} · Màu ${escape(item.color)} · ${item.quantity} x ${Store.formatCurrency(item.price)}</small>
        </div>
        <strong>${Store.formatCurrency(item.lineTotal)}</strong>
      </div>
    `).join("");
  }

  function renderTimeline(order) {
    const historyByStatus = new Map((order.statusHistory || []).map((entry) => [Store.normalizeStatus(entry.status), entry]));
    const currentIndex = statusIndex(order.status);

    return Store.orderStatuses.map((status, index) => {
      const entry = historyByStatus.get(status);
      const isDone = index <= currentIndex && Store.normalizeStatus(order.status) !== "Cancelled";
      const isCurrent = index === currentIndex;
      const isCancelled = status === "Cancelled" && Store.normalizeStatus(order.status) === "Cancelled";
      return `
        <li class="${isDone || isCancelled ? "is-done" : ""} ${isCurrent || isCancelled ? "is-current" : ""}">
          <span class="tracking-dot"><i class="fa-solid ${isDone || isCancelled ? "fa-check" : "fa-circle"}"></i></span>
          <div>
            <strong>${escape(Store.getStatusLabel(status))}</strong>
            <p>${entry ? escape(entry.note || "Đã cập nhật trạng thái.") : "Đang chờ cập nhật."}</p>
            <small>${entry ? Store.formatDateTime(entry.createdAt) : ""}</small>
            ${entry?.location?.label ? `<small>${escape(entry.location.label)}</small>` : ""}
          </div>
        </li>
      `;
    }).join("");
  }

  function initMap(order, warehouseFromApi) {
    const mapElement = document.querySelector("#tracking-map");
    if (!mapElement || !window.L) return;

    const warehouse = hasLocation(warehouseFromApi) ? warehouseFromApi : warehouseFallback;
    const customer = {
      latitude: normalizeCoordinate(order.shippingAddress?.latitude),
      longitude: normalizeCoordinate(order.shippingAddress?.longitude),
      label: "Địa chỉ giao hàng"
    };
    const current = hasLocation(order.currentLocation)
      ? order.currentLocation
      : simulatedLocation(order, warehouse);

    trackingMap = window.L.map(mapElement).setView(locationPoint(current), 12);
    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(trackingMap);

    const points = [];
    const addMarker = (location, label, iconClass) => {
      if (!hasLocation(location)) return;
      const point = locationPoint(location);
      points.push(point);
      window.L.marker(point).addTo(trackingMap)
        .bindPopup(`<strong>${escape(label)}</strong><br>${escape(location.label || "")}<br>${point[0]}, ${point[1]}`);
    };

    addMarker(warehouse, "Kho hàng", "warehouse");
    addMarker(current, "Vị trí đơn hàng hiện tại", "current");
    addMarker(customer, "Địa chỉ nhận hàng", "customer");

    if (points.length >= 2) {
      window.L.polyline(points, { color: "#111111", weight: 4, opacity: 0.72 }).addTo(trackingMap);
      trackingMap.fitBounds(window.L.latLngBounds(points), { padding: [34, 34] });
    }

    setTimeout(() => trackingMap.invalidateSize(), 120);
  }

  async function renderTracking() {
    const root = document.querySelector("#order-tracking-content");
    if (!root) return;

    const user = Store.getCurrentUser();
    const orderId = new URLSearchParams(window.location.search).get("id");
    if (!user || !Api.getToken()) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-lock"></i>
          <h1>Cần đăng nhập</h1>
          <p>Vui lòng đăng nhập để theo dõi đơn hàng.</p>
          <a class="btn btn-primary" href="login.html">Đăng nhập</a>
        </div>
      `;
      return;
    }

    root.innerHTML = `
      <div class="empty-state wide">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <h1>Đang tải theo dõi đơn hàng</h1>
        <p>Vui lòng chờ trong giây lát.</p>
      </div>
    `;

    try {
      const data = await Api.orders.tracking(orderId);
      const order = data.order;
      document.title = `${order.id} | Theo dõi đơn hàng`;
      root.innerHTML = `
        <article class="tracking-page">
          <div class="tracking-hero">
            <div>
              <p class="eyebrow">Theo dõi đơn hàng</p>
              <h1>${escape(order.id)}</h1>
              <p class="muted">Cập nhật mới nhất: ${Store.formatDateTime(order.updatedAt || order.date)}</p>
            </div>
            <span class="status-pill ${Store.statusClass(order.status)}">${escape(Store.getStatusLabel(order.status))}</span>
          </div>

          <div class="tracking-layout">
            <section class="tracking-panel">
              <h2>Tiến trình giao hàng</h2>
              <ol class="tracking-timeline">${renderTimeline(order)}</ol>
            </section>
            <section class="tracking-panel tracking-map-panel">
              <h2>Bản đồ giao hàng</h2>
              <div id="tracking-map" class="tracking-map" aria-label="Bản đồ theo dõi đơn hàng"></div>
            </section>
          </div>

          <div class="tracking-layout">
            <section class="tracking-panel">
              <h2>Thông tin giao hàng</h2>
              <p><strong>Khách hàng:</strong> ${escape(order.customer.fullName)}</p>
              <p><strong>Số điện thoại:</strong> ${escape(order.customer.phone)}</p>
              <p><strong>Địa chỉ:</strong> ${escape(Store.getFullAddress(order))}</p>
              <p><strong>Thanh toán:</strong> ${escape(order.paymentMethod)}</p>
              <p><strong>Tổng tiền:</strong> ${Store.formatCurrency(order.total)}</p>
            </section>
            <section class="tracking-panel">
              <h2>Sản phẩm đã đặt</h2>
              <div class="order-products">${renderProducts(order)}</div>
            </section>
          </div>

          <div class="button-row">
            <a class="btn btn-ghost" href="orders.html">Quay lại lịch sử đơn hàng</a>
            <a class="btn btn-primary" href="order-detail.html?id=${encodeURIComponent(order.id)}">Xem chi tiết đơn hàng</a>
          </div>
        </article>
      `;
      initMap(order, data.warehouseLocation);
    } catch (error) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-circle-exclamation"></i>
          <h1>Không thể tải theo dõi đơn hàng</h1>
          <p>${escape(error.message || "Vui lòng thử lại sau.")}</p>
          <a class="btn btn-primary" href="orders.html">Quay lại đơn hàng</a>
        </div>
      `;
    }
  }

  document.addEventListener("DOMContentLoaded", renderTracking);
})();
