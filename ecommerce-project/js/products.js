(function () {
  function productCard(product) {
    const reviewSummary = Store.getProductRatingSummary(product.id);
    const shownRating = reviewSummary.count ? reviewSummary.average : product.rating;
    const ratingText = reviewSummary.count
      ? `${reviewSummary.count} lượt đánh giá`
      : "đánh giá từ danh mục";

    return `
      <article class="product-card">
        <a class="product-media" href="product-detail.html?id=${encodeURIComponent(product.id)}" aria-label="Xem ${App.escapeHtml(product.name)}">
          <img src="${product.image}" alt="${App.escapeHtml(product.name)}">
          <span class="discount-badge">-${product.discount}%</span>
        </a>
        <div class="product-content">
          <p class="category-label">${App.escapeHtml(product.category)}</p>
          <h3><a href="product-detail.html?id=${encodeURIComponent(product.id)}">${App.escapeHtml(product.name)}</a></h3>
          <div class="rating" aria-label="${shownRating} trên 5 sao">
            <span>${App.renderStars(shownRating)}</span>
            <small>${shownRating} · ${ratingText}</small>
          </div>
          <div class="price-row">
            <strong>${Store.formatCurrency(product.price)}</strong>
            <span>${Store.formatCurrency(product.oldPrice)}</span>
          </div>
          <div class="product-actions">
            <a class="btn btn-primary btn-sm" href="product-detail.html?id=${encodeURIComponent(product.id)}">
              <i class="fa-solid fa-shirt"></i> Chọn size
            </a>
            <a class="btn btn-ghost btn-sm" href="product-detail.html?id=${encodeURIComponent(product.id)}">Chi tiết</a>
          </div>
        </div>
      </article>
    `;
  }

  function renderHomeProducts() {
    const products = Store.getProducts();
    const groups = {
      featured: products.filter((product) => product.featured).slice(0, 4),
      best: products.filter((product) => product.bestSeller).slice(0, 4),
      new: products.filter((product) => product.newArrival).slice(0, 4)
    };

    Object.entries(groups).forEach(([key, list]) => {
      const container = document.querySelector(`[data-home-products="${key}"]`);
      if (container) {
        container.innerHTML = list.map(productCard).join("");
      }
    });

    const categoryList = document.querySelector("#category-list");
    if (categoryList) {
      categoryList.innerHTML = Store.getCategories().map((category) => {
        const count = products.filter((product) => product.category === category).length;
        return `
          <a class="category-card" href="products.html?category=${encodeURIComponent(category)}">
            <span><i class="fa-solid fa-shirt"></i></span>
            <strong>${App.escapeHtml(category)}</strong>
            <small>${count} sản phẩm</small>
          </a>
        `;
      }).join("");
    }
  }

  function getFilteredProducts() {
    const params = new URLSearchParams(window.location.search);
    const searchInput = document.querySelector("#product-search");
    const categorySelect = document.querySelector("#category-filter");
    const sortSelect = document.querySelector("#sort-filter");
    const search = (searchInput?.value || params.get("search") || "").trim().toLowerCase();
    const category = categorySelect?.value || params.get("category") || "all";
    const sort = sortSelect?.value || "featured";

    let products = Store.getProducts().filter((product) => {
      const matchesSearch = !search || product.name.toLowerCase().includes(search);
      const matchesCategory = category === "all" || product.category === category;
      return matchesSearch && matchesCategory;
    });

    if (sort === "low-high") {
      products = products.sort((a, b) => a.price - b.price);
    }
    if (sort === "high-low") {
      products = products.sort((a, b) => b.price - a.price);
    }
    if (sort === "rating") {
      products = products.sort((a, b) => b.rating - a.rating);
    }

    return products;
  }

  function getCurrentCatalogTitle() {
    const params = new URLSearchParams(window.location.search);
    const categorySelect = document.querySelector("#category-filter");
    const category = categorySelect?.value || params.get("category") || "all";
    return category === "all" ? "Tất cả sản phẩm" : category;
  }

  function updateCatalogHeading() {
    const title = getCurrentCatalogTitle();
    const bannerTitle = document.querySelector("#catalog-banner-title");
    const pageTitle = document.querySelector("#catalog-page-title");
    if (bannerTitle) bannerTitle.textContent = title;
    if (pageTitle) pageTitle.textContent = title;
  }

  async function syncOrdersForReviewEligibility() {
    const detailRoot = document.querySelector("#product-detail-content");
    const currentUser = Store.getCurrentUser();
    if (!detailRoot || !currentUser || !window.Api || !Api.getToken()) return;

    try {
      await Api.orders.list();
    } catch (error) {
      console.warn("Không thể đồng bộ đơn hàng để kiểm tra quyền đánh giá.", error);
    }
  }

  function renderProductsPage() {
    const grid = document.querySelector("#products-grid");
    const count = document.querySelector("#product-count");
    if (!grid) return;

    const products = getFilteredProducts();
    updateCatalogHeading();
    count.textContent = `${products.length} sản phẩm`;
    if (!products.length) {
      grid.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-magnifying-glass"></i>
          <h2>Không tìm thấy sản phẩm</h2>
          <p>Hãy thử từ khóa, danh mục hoặc cách sắp xếp khác.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = products.map(productCard).join("");
  }

  function bindProductFilters() {
    const categorySelect = document.querySelector("#category-filter");
    const searchInput = document.querySelector("#product-search");
    const sortSelect = document.querySelector("#sort-filter");
    if (!categorySelect || !sortSelect) return;

    const params = new URLSearchParams(window.location.search);
    if (searchInput) searchInput.value = params.get("search") || "";
    const categoryFromUrl = params.get("category") || "all";

    categorySelect.innerHTML = `
      <option value="all">Tất cả danh mục</option>
      ${Store.getCategories().map((category) => `<option value="${App.escapeHtml(category)}">${App.escapeHtml(category)}</option>`).join("")}
    `;
    categorySelect.value = categoryFromUrl;

    [categorySelect, searchInput, sortSelect].filter(Boolean).forEach((control) => {
      control.addEventListener("input", renderProductsPage);
      control.addEventListener("change", renderProductsPage);
    });
  }

  function renderProductDetail() {
    const root = document.querySelector("#product-detail-content");
    if (!root) return;

    const id = new URLSearchParams(window.location.search).get("id");
    const product = Store.findProduct(id);
    if (!product) {
      root.innerHTML = `
        <div class="empty-state wide">
          <i class="fa-solid fa-box-open"></i>
          <h1>Không tìm thấy sản phẩm</h1>
          <p>Sản phẩm có thể đã bị xóa khỏi danh mục demo.</p>
          <a class="btn btn-primary" href="products.html">Quay lại sản phẩm</a>
        </div>
      `;
      return;
    }

    document.title = `${product.name} | LumiWear`;
    const reviewSummary = Store.getProductRatingSummary(product.id);
    const shownRating = reviewSummary.count ? reviewSummary.average : product.rating;
    const detailRatingText = reviewSummary.count
      ? `${reviewSummary.average} điểm từ người dùng · ${reviewSummary.count} lượt đánh giá`
      : `Chưa có đánh giá từ người dùng · còn ${product.stock} sản phẩm`;

    root.innerHTML = `
      <div class="detail-media">
        <img src="${product.image}" alt="${App.escapeHtml(product.name)}">
      </div>
      <div class="detail-info">
        <p class="category-label">${App.escapeHtml(product.category)}</p>
        <h1>${App.escapeHtml(product.name)}</h1>
        <div class="rating">
          <span>${App.renderStars(shownRating)}</span>
          <small>${detailRatingText}</small>
        </div>
        <div class="detail-price">
          <strong>${Store.formatCurrency(product.price)}</strong>
          <span>${Store.formatCurrency(product.oldPrice)}</span>
          <em>Giảm ${product.discount}%</em>
        </div>
        <p>${App.escapeHtml(product.description)}</p>
        <div class="fashion-meta">
          <div><span>Thương hiệu</span><strong>${App.escapeHtml(product.brand)}</strong></div>
          <div><span>Chất liệu</span><strong>${App.escapeHtml(product.material)}</strong></div>
          <div><span>Form dáng</span><strong>${App.escapeHtml(product.fitType)}</strong></div>
          <div><span>Hướng dẫn giặt</span><strong>${App.escapeHtml(product.washingInstructions)}</strong></div>
        </div>
        <ul class="spec-list">
          ${product.specs.map((spec) => `<li><i class="fa-solid fa-check"></i>${App.escapeHtml(spec)}</li>`).join("")}
        </ul>
        <div class="detail-actions product-options">
          <label for="detail-size">Size</label>
          <select id="detail-size">
            <option value="">Chọn size</option>
            ${product.sizes.map((size) => `<option value="${App.escapeHtml(size)}">${App.escapeHtml(size)}</option>`).join("")}
          </select>
          <label for="detail-color">Màu sắc</label>
          <select id="detail-color">
            <option value="">Chọn màu</option>
            ${product.colors.map((color) => `<option value="${App.escapeHtml(color)}">${App.escapeHtml(color)}</option>`).join("")}
          </select>
          <label for="detail-quantity">Số lượng</label>
          <div class="quantity-control">
            <button type="button" id="qty-minus" aria-label="Giảm số lượng">−</button>
            <input id="detail-quantity" type="number" min="1" max="${product.stock}" value="1">
            <button type="button" id="qty-plus" aria-label="Tăng số lượng">+</button>
          </div>
        </div>
        <div class="button-row">
          <button class="btn btn-primary" type="button" id="detail-add"><i class="fa-solid fa-cart-plus"></i> Thêm vào giỏ</button>
          <button class="btn btn-accent" type="button" id="detail-buy"><i class="fa-solid fa-bolt"></i> Mua ngay</button>
        </div>
      </div>
    `;

    const quantity = root.querySelector("#detail-quantity");
    const sizeSelect = root.querySelector("#detail-size");
    const colorSelect = root.querySelector("#detail-color");
    root.querySelector("#qty-minus").addEventListener("click", () => {
      quantity.value = Math.max(1, Number(quantity.value) - 1);
    });
    root.querySelector("#qty-plus").addEventListener("click", () => {
      quantity.value = Math.min(product.stock, Number(quantity.value) + 1);
    });
    root.querySelector("#detail-add").addEventListener("click", () => {
      Cart.addToCart(product.id, Number(quantity.value), {
        size: sizeSelect.value,
        color: colorSelect.value
      });
    });
    root.querySelector("#detail-buy").addEventListener("click", () => {
      const added = Cart.addToCart(product.id, Number(quantity.value), {
        size: sizeSelect.value,
        color: colorSelect.value
      });
      if (added) window.location.href = "checkout.html";
    });

    renderSimilarProducts(product);
    renderProductReviews(product);
  }

  function renderSimilarProducts(product) {
    const similarRoot = document.querySelector("#similar-products");
    if (!similarRoot) return;
    const similar = Store.getProducts()
      .filter((item) => item.category === product.category && item.id !== product.id)
      .slice(0, 4);
    similarRoot.innerHTML = similar.length
      ? similar.map(productCard).join("")
      : `<p class="muted">Hiện chưa có sản phẩm tương tự.</p>`;
  }

  function reviewCard(review) {
    return `
      <article class="review-card">
        <div class="rating">
          <span>${App.renderStars(review.rating)}</span>
          <small>${review.rating}/5</small>
        </div>
        <p>"${App.escapeHtml(review.comment)}"</p>
        <div class="review-meta">
          <strong>${App.escapeHtml(review.userName)}</strong>
          <span>${Store.formatDate(review.date)} · ${App.escapeHtml(review.id)}</span>
        </div>
      </article>
    `;
  }

  function renderProductReviews(product) {
    const summaryRoot = document.querySelector("#product-review-summary");
    const formRoot = document.querySelector("#product-review-form");
    const listRoot = document.querySelector("#product-review-list");
    if (!summaryRoot || !formRoot || !listRoot) return;

    const reviews = Store.getProductReviews(product.id);
    const summary = Store.getProductRatingSummary(product.id);
    const currentUser = Store.getCurrentUser();
    const eligibility = Store.getReviewEligibility(currentUser?.id, product.id);

    summaryRoot.innerHTML = `
      <div class="review-score">
        <strong>${summary.count ? summary.average : "0.0"}</strong>
        <span>${App.renderStars(summary.average)}</span>
        <small>${summary.count} lượt đánh giá</small>
      </div>
      <p class="muted">Chỉ người dùng đã mua sản phẩm trong đơn hàng giao thành công mới được đánh giá.</p>
    `;

    if (eligibility.canReview) {
      formRoot.innerHTML = `
        <form id="review-form" class="review-form" data-product-id="${product.id}" novalidate>
          <div class="form-message" data-form-message></div>
          <label for="review-rating">Số sao đánh giá</label>
          <select id="review-rating" name="rating">
            <option value="">Chọn số sao</option>
            <option value="5">5 sao</option>
            <option value="4">4 sao</option>
            <option value="3">3 sao</option>
            <option value="2">2 sao</option>
            <option value="1">1 sao</option>
          </select>
          <label for="review-comment">Nội dung bình luận</label>
          <textarea id="review-comment" name="comment" rows="4" placeholder="Chia sẻ trải nghiệm của bạn"></textarea>
          <button class="btn btn-primary" type="submit"><i class="fa-solid fa-star"></i> Gửi đánh giá</button>
        </form>
      `;
    } else {
      const action = currentUser
        ? ""
        : `<a class="btn btn-primary btn-sm" href="login.html">Đăng nhập để đánh giá</a>`;
      formRoot.innerHTML = `
        <div class="review-note">
          <p>${App.escapeHtml(eligibility.message)}</p>
          ${action}
        </div>
      `;
    }

    listRoot.innerHTML = reviews.length
      ? reviews.map(reviewCard).join("")
      : `
        <div class="empty-state wide">
          <i class="fa-solid fa-star-half-stroke"></i>
          <h2>Chưa có đánh giá</h2>
          <p>Đánh giá đầu tiên sẽ xuất hiện sau khi đơn hàng hoàn thành.</p>
        </div>
      `;
  }

  function bindReviewForm() {
    document.addEventListener("submit", (event) => {
      const form = event.target.closest("#review-form");
      if (!form) return;
      event.preventDefault();

      const message = form.querySelector("[data-form-message]");
      const currentUser = Store.getCurrentUser();
      const result = Store.addProductReview({
        userId: currentUser?.id,
        userName: currentUser?.fullName,
        productId: form.dataset.productId,
        rating: form.rating.value,
        comment: form.comment.value
      });

      if (!result.ok) {
        message.textContent = result.message;
        message.className = "form-message error";
        return;
      }

      message.textContent = "Cảm ơn bạn đã đánh giá sản phẩm.";
      message.className = "form-message success";
      App.showToast("Đánh giá đã được lưu.", "success");
      const product = Store.findProduct(form.dataset.productId);
      if (product) {
        renderProductReviews(product);
        renderProductDetail();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    renderHomeProducts();
    bindProductFilters();
    renderProductsPage();
    await syncOrdersForReviewEligibility();
    renderProductDetail();
    bindReviewForm();
  });
})();
