(function () {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function renderStars(rating) {
    const rounded = Math.round(Number(rating || 0));
    return `${"★".repeat(rounded)}${"☆".repeat(Math.max(0, 5 - rounded))}`;
  }

  function showToast(message, type = "success") {
    let host = document.querySelector(".toast-host");
    if (!host) {
      host = document.createElement("div");
      host.className = "toast-host";
      host.setAttribute("aria-live", "polite");
      document.body.appendChild(host);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    host.appendChild(toast);
    setTimeout(() => toast.remove(), 2600);
  }

  function updateCartCount() {
    if (!window.Store) return;
    const count = Store.getCart().reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll("[data-cart-count]").forEach((element) => {
      element.textContent = count;
      element.setAttribute("aria-label", `${count} sản phẩm trong giỏ hàng`);
    });
  }

  function updateAuthArea() {
    if (!window.Store) return;
    const currentUser = Store.getCurrentUser();
    document.querySelectorAll("[data-auth-area]").forEach((area) => {
      if (currentUser) {
        area.innerHTML = `
          <span class="user-chip"><i class="fa-solid fa-user"></i> ${escapeHtml(currentUser.fullName)}</span>
          <button class="link-button" type="button" data-action="logout">Đăng xuất</button>
        `;
        return;
      }

      area.innerHTML = `
        <a class="account-link" href="login.html" aria-label="Đăng nhập tài khoản"><i class="fa-solid fa-user"></i><span>Đăng nhập</span></a>
        <a class="btn btn-primary btn-sm" href="register.html">Đăng ký</a>
      `;
    });
  }

  function bindLogout() {
    document.addEventListener("click", (event) => {
      const button = event.target.closest('[data-action="logout"]');
      if (!button || !window.Store) return;
      if (window.Api) {
        Api.logout();
      } else {
        Store.setCurrentUser(null);
        Store.setAdminLoggedIn(false);
      }
      updateAuthArea();
      showToast("Bạn đã đăng xuất.", "info");
      setTimeout(() => {
        window.location.href = "index.html";
      }, 400);
    });
  }

  function bindSearchForms() {
    document.querySelectorAll(".site-search").forEach((form) => {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const input = form.querySelector("input[type='search']");
        const query = input ? input.value.trim() : "";
        const target = query ? `products.html?search=${encodeURIComponent(query)}` : "products.html";
        window.location.href = target;
      });
    });
  }

  function bindNavigation() {
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.querySelector("#primary-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!expanded));
        nav.classList.toggle("is-open", !expanded);
      });
    }

    const current = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll(".nav-links a, .admin-nav a").forEach((link) => {
      const target = link.getAttribute("href");
      if (target === current) {
        link.classList.add("is-active");
      }
    });
  }

  function bindNewsletter() {
    const form = document.querySelector("#newsletter-form");
    if (!form) return;
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      form.reset();
      showToast("Cảm ơn bạn đã đăng ký nhận ưu đãi LumiWear.", "success");
    });
  }

  function init() {
    if (window.Store) {
      Store.ensureData();
    }
    bindNavigation();
    bindSearchForms();
    bindNewsletter();
    bindLogout();
    updateAuthArea();
    updateCartCount();
  }

  window.App = {
    escapeHtml,
    renderStars,
    showToast,
    updateCartCount,
    updateAuthArea
  };

  document.addEventListener("DOMContentLoaded", init);
})();
