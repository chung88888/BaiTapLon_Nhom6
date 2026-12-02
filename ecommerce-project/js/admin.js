(function () {
  let dashboardCharts = [];

  function notify(message, type = "success") {
    if (window.App) {
      App.showToast(message, type);
      return;
    }
    const notice = document.querySelector("#admin-notice");
    if (notice) {
      notice.textContent = message;
      notice.className = `form-message ${type}`;
    }
  }

  function escapeHtml(value) {
    if (window.App) return App.escapeHtml(value);
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function statusClass(status) {
    return Store.statusClass(status);
  }

  function normalizeCoordinate(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? Number(number.toFixed(6)) : null;
  }

  function getOrderMapLink(order) {
    return order.mapLink || order.shippingLocation?.mapLink || order.shippingAddress?.mapLink || "";
  }

  function currentLocation(order) {
    return order.currentLocation || order.shippingLocation || order.shippingAddress || {};
  }

  function renderAdminLocationDetails(order) {
    const latitude = normalizeCoordinate(order.latitude ?? order.shippingLocation?.latitude ?? order.shippingAddress?.latitude);
    const longitude = normalizeCoordinate(order.longitude ?? order.shippingLocation?.longitude ?? order.shippingAddress?.longitude);
    const mapLink = getOrderMapLink(order);

    return `
      <p><strong>Địa chỉ cụ thể:</strong> ${escapeHtml(order.shippingAddress.detail || "")}</p>
      <p><strong>Tọa độ:</strong> ${latitude !== null && longitude !== null ? `${escapeHtml(latitude.toFixed(6))}, ${escapeHtml(longitude.toFixed(6))}` : "Chưa có vị trí bản đồ."}</p>
      <p><strong>Bản đồ:</strong> ${mapLink
        ? `<a class="text-link" href="${escapeHtml(mapLink)}" target="_blank" rel="noopener">Mở vị trí giao hàng</a>`
        : "Chưa có liên kết bản đồ."}
      </p>
    `;
  }

  function requireAdmin() {
    const isLoginPage = Boolean(document.querySelector("#admin-login-form"));
    const currentUser = Store.getCurrentUser();
    const hasAdminToken = Boolean(window.Api?.getToken()) && currentUser?.role === "admin";
    if (!isLoginPage && !hasAdminToken) {
      window.location.href = "admin-login.html";
      return false;
    }
    return true;
  }

  function bindAdminLogin() {
    const form = document.querySelector("#admin-login-form");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const email = form.email.value.trim().toLowerCase();
      const password = form.password.value;
      const message = form.querySelector("[data-form-message]");
      const button = form.querySelector("button[type='submit']");

      if (!email || !password) {
        message.textContent = "Vui lòng nhập email và mật khẩu quản trị.";
        message.className = "form-message error";
        return;
      }

      try {
        if (button) button.disabled = true;
        const result = await Api.auth.login({ email, password });
        if (result.user.role !== "admin") {
          Api.logout();
          message.textContent = "You do not have admin permission";
          message.className = "form-message error";
          return;
        }

        message.textContent = "Đăng nhập quản trị thành công. Đang chuyển hướng...";
        message.className = "form-message success";
        setTimeout(() => {
          window.location.href = "admin-dashboard.html";
        }, 500);
      } catch (error) {
        message.textContent = error.message || "Tài khoản quản trị không hợp lệ.";
        message.className = "form-message error";
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  function bindAdminLogout() {
    document.querySelectorAll("[data-admin-logout]").forEach((button) => {
      button.addEventListener("click", () => {
        if (window.Api) {
          Api.logout();
        } else {
          Store.setAdminLoggedIn(false);
        }
        window.location.href = "admin-login.html";
      });
    });
  }

  async function loadAdminData() {
    if (!window.Api || !Api.getToken()) {
      throw new Error("Vui lòng đăng nhập quản trị để tải dữ liệu từ backend.");
    }

    const [users, orders] = await Promise.all([
      Api.users.list(),
      Api.orders.list()
    ]);

    Store.setUsers(users);
    Store.setOrders(orders);
    return { users, orders };
  }

  async function renderDashboard() {
    const metrics = document.querySelector("#dashboard-metrics");
    const recent = document.querySelector("#recent-orders-body");
    const insights = document.querySelector("#dashboard-insights");
    if (!metrics || !recent) return;

    const filters = dashboardFilters();
    let stats = null;
    try {
      stats = await Api.admin.statistics.summary(filters);
      Store.setOrders((stats.latestOrders || []).map(Api.normalizeOrder));
    } catch (error) {
      metrics.innerHTML = `
        <article class="metric-card">
          <span><i class="fa-solid fa-circle-exclamation"></i></span>
          <div>
            <small>Lỗi dữ liệu</small>
            <strong>${escapeHtml(error.message || "Không thể tải backend")}</strong>
          </div>
        </article>
      `;
      recent.innerHTML = `<tr><td colspan="5">Không thể tải đơn hàng từ backend.</td></tr>`;
      if (insights) insights.innerHTML = "";
      return;
    }

    const cards = [
      ["Tổng doanh thu", Store.formatCurrency(stats.totalRevenue), "fa-chart-line"],
      ["Tổng đơn hàng", stats.totalOrders, "fa-receipt"],
      ["Đơn giao thành công", stats.successfulOrders, "fa-circle-check"],
      ["Đơn đang xử lý", stats.processingOrders, "fa-truck-fast"],
      ["Đơn đã hủy", stats.cancelledOrders, "fa-ban"],
      ["Tổng khách hàng", stats.totalCustomers, "fa-users"],
      ["Doanh thu hôm nay", Store.formatCurrency(stats.todayRevenue), "fa-calendar-day"],
      ["Doanh thu tháng này", Store.formatCurrency(stats.monthRevenue), "fa-calendar-days"],
      ["Bán chạy nhất", stats.bestSellingProduct?.name || "Chưa có dữ liệu", "fa-ranking-star"]
    ];

    metrics.innerHTML = cards.map(([label, value, icon]) => `
      <article class="metric-card">
        <span><i class="fa-solid ${icon}"></i></span>
        <div>
          <small>${label}</small>
          <strong>${value}</strong>
        </div>
      </article>
    `).join("");

    const recentOrders = (stats.latestOrders || []).map(Api.normalizeOrder);
    recent.innerHTML = recentOrders.length ? recentOrders.map((order) => `
      <tr>
        <td>${escapeHtml(order.id)}</td>
        <td>${escapeHtml(order.customer.fullName)}</td>
        <td>${Store.formatDate(order.date)}</td>
        <td>${Store.formatCurrency(order.total)}</td>
        <td><span class="status-pill ${statusClass(order.status)}">${escapeHtml(Store.getStatusLabel(order.status))}</span></td>
      </tr>
    `).join("") : `<tr><td colspan="5">Chưa có đơn hàng.</td></tr>`;

    if (insights) {
      insights.innerHTML = `
        <section class="admin-panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">Biểu đồ</p>
              <h2>Phân tích doanh thu</h2>
            </div>
          </div>
          <div class="chart-grid">
            <div class="chart-card"><h3>Doanh thu theo ngày</h3><canvas id="daily-revenue-chart"></canvas></div>
            <div class="chart-card"><h3>Doanh thu theo tháng</h3><canvas id="monthly-revenue-chart"></canvas></div>
            <div class="chart-card"><h3>Trạng thái đơn hàng</h3><canvas id="order-status-chart"></canvas></div>
            <div class="chart-card"><h3>Sản phẩm bán chạy</h3><canvas id="top-products-chart"></canvas></div>
            <div class="chart-card"><h3>Doanh thu theo danh mục</h3><canvas id="category-revenue-chart"></canvas></div>
          </div>
        </section>
        <section class="admin-panel">
          <div class="section-heading">
            <div>
              <p class="eyebrow">Bán chạy</p>
              <h2>Top sản phẩm bán chạy</h2>
            </div>
          </div>
          ${renderInsightList(stats.topProducts || [], (item) => `
            <strong>${escapeHtml(item.name)}</strong>
            <span>Đã bán ${item.quantity} · ${Store.formatCurrency(item.revenue)}</span>
          `)}
        </section>
      `;
      renderDashboardCharts(stats);
    }
  }

  function dashboardFilters() {
    const month = document.querySelector("#dashboard-month")?.value || "";
    const year = document.querySelector("#dashboard-year")?.value || "";
    const filters = {
      startDate: document.querySelector("#dashboard-start")?.value || "",
      endDate: document.querySelector("#dashboard-end")?.value || ""
    };

    if (month) {
      const [yearValue, monthValue] = month.split("-").map(Number);
      filters.startDate = `${month}-01`;
      filters.endDate = new Date(yearValue, monthValue, 0).toISOString().slice(0, 10);
    } else if (year) {
      filters.startDate = `${year}-01-01`;
      filters.endDate = `${year}-12-31`;
    }

    return filters;
  }

  function chartDataLabels(items, key) {
    return items.map((item) => item[key]);
  }

  function chartDataValues(items, key = "revenue") {
    return items.map((item) => Number(item[key] || 0));
  }

  function resetCharts() {
    dashboardCharts.forEach((chart) => chart.destroy());
    dashboardCharts = [];
  }

  function createChart(id, config) {
    const canvas = document.querySelector(`#${id}`);
    if (!canvas || !window.Chart) return;
    dashboardCharts.push(new Chart(canvas, config));
  }

  function renderDashboardCharts(stats) {
    resetCharts();
    const lineOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } }
    };

    createChart("daily-revenue-chart", {
      type: "line",
      data: {
        labels: chartDataLabels(stats.revenueDaily || [], "date"),
        datasets: [{ label: "Doanh thu", data: chartDataValues(stats.revenueDaily || []), borderColor: "#111111", backgroundColor: "rgba(17,17,17,0.08)", tension: 0.35, fill: true }]
      },
      options: lineOptions
    });

    createChart("monthly-revenue-chart", {
      type: "bar",
      data: {
        labels: chartDataLabels(stats.revenueMonthly || [], "month"),
        datasets: [{ label: "Doanh thu", data: chartDataValues(stats.revenueMonthly || []), backgroundColor: "#8b735d" }]
      },
      options: lineOptions
    });

    createChart("order-status-chart", {
      type: "doughnut",
      data: {
        labels: (stats.orderStatus || []).map((item) => Store.getStatusLabel(item.status)),
        datasets: [{ data: chartDataValues(stats.orderStatus || [], "count"), backgroundColor: ["#111111", "#8b735d", "#c7b69f", "#6c757d", "#2f4858", "#547980", "#4f8a5f", "#b94a48"] }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });

    createChart("top-products-chart", {
      type: "bar",
      data: {
        labels: chartDataLabels(stats.topProducts || [], "name"),
        datasets: [{ label: "Đã bán", data: chartDataValues(stats.topProducts || [], "quantity"), backgroundColor: "#111111" }]
      },
      options: { ...lineOptions, indexAxis: "y" }
    });

    createChart("category-revenue-chart", {
      type: "pie",
      data: {
        labels: chartDataLabels(stats.revenueByCategory || [], "category"),
        datasets: [{ data: chartDataValues(stats.revenueByCategory || []), backgroundColor: ["#111111", "#8b735d", "#d8ccba", "#6c757d", "#b7a489", "#454545"] }]
      },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }

  function renderInsightList(items, renderer) {
    if (!items.length) {
      return `<p class="muted">Chưa có dữ liệu.</p>`;
    }
    return `
      <div class="insight-list">
        ${items.map((item) => `<div class="insight-row">${renderer(item)}</div>`).join("")}
      </div>
    `;
  }

  function resetProductForm() {
    const form = document.querySelector("#product-form");
    if (!form) return;
    form.reset();
    form.productId.value = "";
    document.querySelector("#product-form-title").textContent = "Thêm sản phẩm";
  }

  function renderAdminProducts() {
    const body = document.querySelector("#admin-products-body");
    if (!body) return;
    const products = Store.getProducts();
    body.innerHTML = products.map((product) => `
      <tr>
        <td>${escapeHtml(product.id)}</td>
        <td><img class="table-image" src="${product.image}" alt="${escapeHtml(product.name)}"></td>
        <td>${escapeHtml(product.name)}</td>
        <td>${escapeHtml(product.category)}</td>
        <td>${escapeHtml(product.brand)}</td>
        <td>${Store.formatCurrency(product.price)}</td>
        <td>${product.stock}</td>
        <td>
          <button class="icon-button" type="button" data-edit-product="${product.id}" aria-label="Sửa ${escapeHtml(product.name)}">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="icon-button danger" type="button" data-delete-product="${product.id}" aria-label="Xóa ${escapeHtml(product.name)}">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      </tr>
    `).join("");
  }

  function bindProductAdmin() {
    const form = document.querySelector("#product-form");
    if (!form) return;

    document.querySelector("#add-product-button").addEventListener("click", resetProductForm);
    document.querySelector("#cancel-product-edit").addEventListener("click", resetProductForm);

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const productId = form.productId.value;
      const name = form.name.value.trim();
      const category = form.category.value.trim();
      const price = Number(form.price.value);
      const oldPrice = Number(form.oldPrice.value);
      const stock = Number(form.stock.value);
      const image = form.image.value.trim() || "images/product-placeholder.svg";
      const sizes = form.sizes.value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
      const colors = form.colors.value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean);
      const material = form.material.value.trim();
      const brand = form.brand.value.trim();
      const fitType = form.fitType.value.trim();
      const washingInstructions = form.washingInstructions.value.trim();
      const description = form.description.value.trim();
      const specs = form.specs.value.split("\n").map((item) => item.trim()).filter(Boolean);

      if (!name || !category || !price || !oldPrice || stock < 0 || !sizes.length || !colors.length || !material || !brand || !description || !specs.length) {
        notify("Vui lòng nhập đầy đủ thông tin sản phẩm hợp lệ.", "error");
        return;
      }
      if (oldPrice < price) {
        notify("Giá cũ phải lớn hơn hoặc bằng giá bán hiện tại.", "error");
        return;
      }

      const products = Store.getProducts();
      const payload = {
        id: productId || Store.createId("p"),
        name,
        category,
        price,
        oldPrice,
        discount: Math.round(((oldPrice - price) / oldPrice) * 100),
        rating: Number(form.rating.value) || 4.5,
        stock,
        image,
        badge: form.badge.value.trim() || "Mới",
        sizes,
        colors,
        material,
        brand,
        fitType: fitType || "Vừa vặn",
        washingInstructions: washingInstructions || "Giặt nhẹ, phơi trong bóng râm.",
        description,
        specs,
        featured: form.featured.checked,
        bestSeller: form.bestSeller.checked,
        newArrival: form.newArrival.checked
      };

      const index = products.findIndex((product) => product.id === productId);
      if (index >= 0) {
        products[index] = payload;
      } else {
        products.unshift(payload);
      }
      Store.setProducts(products);
      renderAdminProducts();
      resetProductForm();
      notify("Đã lưu sản phẩm.");
    });

    document.addEventListener("click", (event) => {
      const editButton = event.target.closest("[data-edit-product]");
      const deleteButton = event.target.closest("[data-delete-product]");

      if (editButton) {
        const product = Store.findProduct(editButton.dataset.editProduct);
        if (!product) return;
        form.productId.value = product.id;
        form.name.value = product.name;
        form.category.value = product.category;
        form.price.value = product.price;
        form.oldPrice.value = product.oldPrice;
        form.stock.value = product.stock;
        form.image.value = product.image;
        form.rating.value = product.rating;
        form.badge.value = product.badge;
        form.sizes.value = product.sizes.join(", ");
        form.colors.value = product.colors.join(", ");
        form.material.value = product.material;
        form.brand.value = product.brand;
        form.fitType.value = product.fitType;
        form.washingInstructions.value = product.washingInstructions;
        form.description.value = product.description;
        form.specs.value = product.specs.join("\n");
        form.featured.checked = Boolean(product.featured);
        form.bestSeller.checked = Boolean(product.bestSeller);
        form.newArrival.checked = Boolean(product.newArrival);
        document.querySelector("#product-form-title").textContent = "Sửa sản phẩm";
        form.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      if (deleteButton) {
        const product = Store.findProduct(deleteButton.dataset.deleteProduct);
        if (!product) return;
        const confirmed = window.confirm(`Xóa ${product.name}?`);
        if (!confirmed) return;
        Store.setProducts(Store.getProducts().filter((item) => item.id !== product.id));
        Store.setCart(Store.getCart().filter((item) => item.productId !== product.id));
        renderAdminProducts();
        notify("Đã xóa sản phẩm.", "info");
      }
    });
  }

  async function renderAdminOrders() {
    const body = document.querySelector("#admin-orders-body");
    if (!body) return;
    const statusFilter = document.querySelector("#admin-order-status-filter");
    if (statusFilter && !statusFilter.dataset.ready) {
      statusFilter.innerHTML = `<option value="">Tất cả trạng thái</option>${Store.orderStatuses.map((status) => `<option value="${status}">${Store.getStatusLabel(status)}</option>`).join("")}`;
      statusFilter.dataset.ready = "true";
    }

    body.innerHTML = `<tr><td colspan="8">Đang tải đơn hàng...</td></tr>`;
    let orders = [];
    try {
      orders = await Api.admin.orders.list({
        search: document.querySelector("#admin-order-search")?.value.trim() || "",
        status: statusFilter?.value || ""
      });
      Store.setOrders(orders);
    } catch (error) {
      body.innerHTML = `<tr><td colspan="8">${escapeHtml(error.message || "Không thể tải đơn hàng từ backend.")}</td></tr>`;
      return;
    }

    body.innerHTML = orders.length ? orders.map((order) => `
      <tr>
        <td>${escapeHtml(order.id)}</td>
        <td>${escapeHtml(order.customer.fullName)}<br><small>${escapeHtml(order.customer.phone)}</small></td>
        <td>${order.items.map((item) => `${escapeHtml(item.name)}<br><small>Size ${escapeHtml(item.size)} · Màu ${escapeHtml(item.color)} · SL ${item.quantity}</small>`).join("<br>")}</td>
        <td>${Store.formatCurrency(order.total)}</td>
        <td>${escapeHtml(order.paymentMethod)}</td>
        <td>
          <select data-order-status="${order.id}" aria-label="Cập nhật trạng thái cho ${escapeHtml(order.id)}">
            ${Store.orderStatuses.map((status) => `<option value="${status}" ${status === order.status ? "selected" : ""}>${Store.getStatusLabel(status)}</option>`).join("")}
          </select>
        </td>
        <td>${Store.formatDate(order.date)}</td>
        <td>
          <button class="btn btn-ghost btn-sm" type="button" data-admin-view-order="${order.id}">
            <i class="fa-solid fa-eye"></i> Xem
          </button>
          <a class="btn btn-primary btn-sm" href="order-tracking.html?id=${encodeURIComponent(order.id)}">
            <i class="fa-solid fa-location-dot"></i> Theo dõi
          </a>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="8">Chưa có đơn hàng của khách.</td></tr>`;
  }

  function bindOrderAdmin() {
    document.addEventListener("change", async (event) => {
      const select = event.target.closest("[data-order-status]");
      if (!select) return;

      try {
        select.disabled = true;
        const result = await Api.admin.orders.updateStatus(select.dataset.orderStatus, {
          status: select.value,
          note: "Quản trị viên cập nhật trạng thái từ bảng đơn hàng."
        });
        const orders = Store.getOrders().map((order) => order.id === result.order.id ? result.order : order);
        Store.setOrders(orders);
        await renderAdminOrders();
        renderAdminOrderDetail(select.dataset.orderStatus);
        notify("Đã cập nhật trạng thái đơn hàng.");
      } catch (error) {
        notify(error.message || "Không thể cập nhật trạng thái đơn hàng.", "error");
        await renderAdminOrders();
      } finally {
        select.disabled = false;
      }
    });

    document.addEventListener("click", (event) => {
      const viewButton = event.target.closest("[data-admin-view-order]");
      if (!viewButton) return;
      renderAdminOrderDetail(viewButton.dataset.adminViewOrder);
    });

    document.addEventListener("submit", async (event) => {
      const form = event.target.closest("[data-admin-tracking-form]");
      if (!form) return;
      event.preventDefault();
      await submitAdminTrackingUpdate(form, "status");
    });

    document.addEventListener("click", async (event) => {
      const locationButton = event.target.closest("[data-update-location]");
      const cancelButton = event.target.closest("[data-cancel-admin-order]");
      if (!locationButton && !cancelButton) return;

      const form = event.target.closest("[data-admin-tracking-form]");
      if (!form) return;
      if (locationButton) {
        await submitAdminTrackingUpdate(form, "location");
        return;
      }

      const confirmed = window.confirm("Hủy đơn hàng này?");
      if (!confirmed) return;
      form.status.value = "Cancelled";
      form.note.value = form.note.value || "Quản trị viên đã hủy đơn hàng.";
      await submitAdminTrackingUpdate(form, "status");
    });

    document.querySelector("#admin-order-filter-button")?.addEventListener("click", renderAdminOrders);
    document.querySelector("#admin-order-search")?.addEventListener("input", () => {
      window.clearTimeout(window.__adminOrderSearchTimer);
      window.__adminOrderSearchTimer = window.setTimeout(renderAdminOrders, 280);
    });
  }

  function trackingPayload(form) {
    return {
      status: form.status.value,
      note: form.note.value.trim(),
      latitude: form.latitude.value,
      longitude: form.longitude.value,
      label: form.label.value.trim() || "Current delivery location"
    };
  }

  async function submitAdminTrackingUpdate(form, mode) {
    const orderId = form.dataset.adminTrackingForm;
    const payload = trackingPayload(form);

    try {
      const result = mode === "location"
        ? await Api.admin.orders.updateLocation(orderId, payload)
        : await Api.admin.orders.updateStatus(orderId, {
          status: payload.status,
          note: payload.note,
          location: payload
        });
      const orders = Store.getOrders().map((order) => order.id === result.order.id ? result.order : order);
      Store.setOrders(orders);
      notify(mode === "location" ? "Đã cập nhật vị trí giao hàng." : "Đã cập nhật trạng thái đơn hàng.");
      await renderAdminOrders();
      renderAdminOrderDetail(result.order.id);
    } catch (error) {
      notify(error.message || "Không thể cập nhật theo dõi đơn hàng.", "error");
    }
  }

  function renderAdminOrderDetail(orderId) {
    const root = document.querySelector("#admin-order-detail");
    if (!root) return;

    const order = Store.getOrderById(orderId);
    if (!order) {
      root.innerHTML = `<p class="muted">Chọn một đơn hàng để xem đầy đủ thông tin giao hàng, thanh toán và sản phẩm.</p>`;
      return;
    }
    const location = currentLocation(order);

    root.innerHTML = `
      <div class="order-head">
        <div>
          <p class="eyebrow">Chi tiết đơn hàng</p>
          <h2>${escapeHtml(order.id)}</h2>
          <span>${Store.formatDate(order.date)}</span>
        </div>
        <span class="status-pill ${statusClass(order.status)}">${escapeHtml(Store.getStatusLabel(order.status))}</span>
      </div>
      <div class="detail-grid">
        <section>
          <h3>Người nhận</h3>
          <p><strong>ID người dùng:</strong> ${escapeHtml(order.userId)}</p>
          <p><strong>Họ tên:</strong> ${escapeHtml(order.customer.fullName)}</p>
          <p><strong>Số điện thoại:</strong> ${escapeHtml(order.customer.phone)}</p>
          <p><strong>Email:</strong> ${escapeHtml(order.customer.email)}</p>
        </section>
        <section>
          <h3>Địa chỉ giao hàng</h3>
          <p>${escapeHtml(Store.getFullAddress(order))}</p>
          <p><strong>Tỉnh/Thành:</strong> ${escapeHtml(order.shippingAddress.province)}</p>
          <p><strong>Quận/Huyện:</strong> ${escapeHtml(order.shippingAddress.district)}</p>
          <p><strong>Xã/Phường:</strong> ${escapeHtml(order.shippingAddress.ward)}</p>
          ${renderAdminLocationDetails(order)}
        </section>
      </div>
      <form class="admin-tracking-form" data-admin-tracking-form="${escapeHtml(order.id)}">
        <h3>Cập nhật theo dõi đơn hàng</h3>
        <div class="admin-form-grid">
          <label>Trạng thái
            <select name="status">
              ${Store.orderStatuses.map((status) => `<option value="${status}" ${status === Store.normalizeStatus(order.status) ? "selected" : ""}>${Store.getStatusLabel(status)}</option>`).join("")}
            </select>
          </label>
          <label>Ghi chú
            <input name="note" type="text" placeholder="Ghi chú cập nhật trạng thái">
          </label>
          <label>Vĩ độ
            <input name="latitude" type="number" step="0.000001" value="${escapeHtml(location.latitude ?? "")}">
          </label>
          <label>Kinh độ
            <input name="longitude" type="number" step="0.000001" value="${escapeHtml(location.longitude ?? "")}">
          </label>
          <label>Tên vị trí
            <input name="label" type="text" value="${escapeHtml(location.label || "")}" placeholder="Vị trí giao hàng hiện tại">
          </label>
          <div class="button-row">
            <button class="btn btn-primary btn-sm" type="submit" data-update-status>Cập nhật trạng thái</button>
            <button class="btn btn-ghost btn-sm" type="button" data-update-location>Cập nhật vị trí</button>
            <button class="btn btn-danger btn-sm" type="button" data-cancel-admin-order>Hủy đơn</button>
          </div>
        </div>
      </form>
      <div class="admin-detail-products">
        ${order.items.map((item) => `
          <div class="order-product">
            <img src="${item.image}" alt="${escapeHtml(item.name)}">
            <div>
              <span>${escapeHtml(item.name)}</span>
              <small>Size ${escapeHtml(item.size)} · Màu ${escapeHtml(item.color)} · ${item.quantity} x ${Store.formatCurrency(item.price)}</small>
            </div>
            <strong>${Store.formatCurrency(item.lineTotal)}</strong>
          </div>
        `).join("")}
      </div>
      <div class="summary-card inline-summary">
        <div class="summary-row"><span>Thanh toán</span><strong>${escapeHtml(order.paymentMethod)}</strong></div>
        <div class="summary-row"><span>Tạm tính</span><strong>${Store.formatCurrency(order.subtotal)}</strong></div>
        <div class="summary-row"><span>Phí vận chuyển</span><strong>${order.shipping ? Store.formatCurrency(order.shipping) : "Miễn phí"}</strong></div>
        <div class="summary-row total"><span>Tổng cộng</span><strong>${Store.formatCurrency(order.total)}</strong></div>
      </div>
      <p><strong>Ghi chú:</strong> ${escapeHtml(order.customer.note || "Không có ghi chú.")}</p>
      <section class="tracking-history-panel">
        <h3>Lịch sử trạng thái</h3>
        ${(order.statusHistory || []).length ? `
          <ol class="compact-history">
            ${order.statusHistory.map((entry) => `
              <li>
                <strong>${escapeHtml(Store.getStatusLabel(entry.status))}</strong>
                <span>${Store.formatDateTime(entry.createdAt)}</span>
                <p>${escapeHtml(entry.note || "Không có ghi chú.")}</p>
                ${entry.location?.latitude ? `<small>${escapeHtml(entry.location.label || "Vị trí")}: ${escapeHtml(entry.location.latitude)}, ${escapeHtml(entry.location.longitude)}</small>` : ""}
              </li>
            `).join("")}
          </ol>
        ` : `<p class="muted">Chưa có lịch sử cập nhật.</p>`}
      </section>
    `;
  }

  async function renderAdminUsers() {
    const body = document.querySelector("#admin-users-body");
    const details = document.querySelector("#user-details");
    if (!body) return;

    body.innerHTML = `<tr><td colspan="6">Đang tải khách hàng...</td></tr>`;
    let users = [];
    try {
      users = await Api.users.list();
      Store.setUsers(users);
    } catch (error) {
      body.innerHTML = `<tr><td colspan="6">${escapeHtml(error.message || "Không thể tải khách hàng từ backend.")}</td></tr>`;
      return;
    }

    body.innerHTML = users.length ? users.map((user) => `
      <tr>
        <td>${escapeHtml(user.id)}</td>
        <td>${escapeHtml(user.fullName)}</td>
        <td>${escapeHtml(user.email)}</td>
        <td>${escapeHtml(user.phone)}</td>
        <td>${Store.formatDate(user.createdAt)}</td>
        <td>
          <button class="icon-button" type="button" data-view-user="${user.id}" aria-label="Xem ${escapeHtml(user.fullName)}">
            <i class="fa-solid fa-eye"></i>
          </button>
          <button class="icon-button danger" type="button" data-delete-user="${user.id}" aria-label="Xóa ${escapeHtml(user.fullName)}">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      </tr>
    `).join("") : `<tr><td colspan="6">Chưa có khách hàng đăng ký.</td></tr>`;

    if (details && !details.innerHTML.trim()) {
      details.innerHTML = `<p class="muted">Chọn một khách hàng để xem chi tiết.</p>`;
    }
  }

  function bindUserAdmin() {
    document.addEventListener("click", async (event) => {
      const viewButton = event.target.closest("[data-view-user]");
      const deleteButton = event.target.closest("[data-delete-user]");

      if (viewButton) {
        const user = Store.getUsers().find((item) => item.id === viewButton.dataset.viewUser);
        const details = document.querySelector("#user-details");
        if (!user || !details) return;
        const stats = {
          totalOrders: user.totalOrders ?? Store.getCustomerStats(user.id).totalOrders,
          completedOrders: user.completedOrders ?? Store.getCustomerStats(user.id).completedOrders,
          cancelledOrders: user.cancelledOrders ?? Store.getCustomerStats(user.id).cancelledOrders,
          totalSpent: user.totalSpending ?? Store.getCustomerStats(user.id).totalSpent
        };
        details.innerHTML = `
          <h3>${escapeHtml(user.fullName)}</h3>
          <p><strong>ID khách hàng:</strong> ${escapeHtml(user.id)}</p>
          <p><strong>Email:</strong> ${escapeHtml(user.email)}</p>
          <p><strong>Số điện thoại:</strong> ${escapeHtml(user.phone)}</p>
          <p><strong>Bảo mật:</strong> Mật khẩu được mã hóa bằng bcrypt và không hiển thị.</p>
          <p><strong>Ngày đăng ký:</strong> ${Store.formatDate(user.createdAt)}</p>
          <hr>
          <p><strong>Tổng số đơn hàng:</strong> ${stats.totalOrders}</p>
          <p><strong>Đơn hàng hoàn thành:</strong> ${stats.completedOrders}</p>
          <p><strong>Đơn hàng đã hủy:</strong> ${stats.cancelledOrders}</p>
          <p><strong>Tổng chi tiêu:</strong> ${Store.formatCurrency(stats.totalSpent)}</p>
        `;
      }

      if (deleteButton) {
        const user = Store.getUsers().find((item) => item.id === deleteButton.dataset.deleteUser);
        if (!user) return;
        const confirmed = window.confirm(`Xóa khách hàng ${user.fullName}?`);
        if (!confirmed) return;
        try {
          await Api.users.delete(user.id);
          Store.setUsers(Store.getUsers().filter((item) => item.id !== user.id));
          if (Store.getCurrentUser()?.id === user.id) {
            Api.logout();
          }
          await renderAdminUsers();
          notify("Đã xóa khách hàng.", "info");
        } catch (error) {
          notify(error.message || "Không thể xóa khách hàng.", "error");
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    Store.ensureData();
    const canContinue = requireAdmin();
    bindAdminLogin();
    bindAdminLogout();
    if (!canContinue) return;
    await renderDashboard();
    document.querySelector("#dashboard-filter-button")?.addEventListener("click", renderDashboard);
    renderAdminProducts();
    bindProductAdmin();
    await renderAdminOrders();
    bindOrderAdmin();
    await renderAdminUsers();
    bindUserAdmin();
  });
})();
