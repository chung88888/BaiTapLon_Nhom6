(function () {
  function normalizeOptions(options = {}) {
    return {
      size: String(options.size || "").trim(),
      color: String(options.color || "").trim()
    };
  }

  function sameVariant(item, productId, options = {}) {
    const variant = normalizeOptions(options);
    return item.productId === productId
      && String(item.size || "") === variant.size
      && String(item.color || "") === variant.color;
  }

  function addToCart(productId, quantity = 1, options = {}) {
    const product = Store.findProduct(productId);
    if (!product) {
      App.showToast("Không tìm thấy sản phẩm.", "error");
      return false;
    }

    const variant = normalizeOptions(options);
    if (product.sizes?.length && !variant.size) {
      App.showToast("Vui lòng chọn size trước khi thêm vào giỏ hàng.", "error");
      return false;
    }
    if (product.colors?.length && !variant.color) {
      App.showToast("Vui lòng chọn màu sắc trước khi thêm vào giỏ hàng.", "error");
      return false;
    }
    if (variant.size && product.sizes?.length && !product.sizes.includes(variant.size)) {
      App.showToast("Size đã chọn không có sẵn cho sản phẩm này.", "error");
      return false;
    }
    if (variant.color && product.colors?.length && !product.colors.includes(variant.color)) {
      App.showToast("Màu đã chọn không có sẵn cho sản phẩm này.", "error");
      return false;
    }

    const cart = Store.getCart();
    const existing = cart.find((item) => sameVariant(item, productId, variant));
    const nextQuantity = (existing ? existing.quantity : 0) + Number(quantity);

    if (nextQuantity > product.stock) {
      App.showToast(`Chỉ còn ${product.stock} sản phẩm ${product.name} trong kho.`, "error");
      return false;
    }

    if (existing) {
      existing.quantity = nextQuantity;
    } else {
      cart.push({ productId, quantity: Number(quantity), size: variant.size, color: variant.color });
    }

    Store.setCart(cart);
    App.updateCartCount();
    App.showToast(`Đã thêm ${product.name} vào giỏ hàng.`, "success");
    return true;
  }

  function setQuantity(productId, quantity, options = {}) {
    const product = Store.findProduct(productId);
    const safeQuantity = Math.max(1, Number(quantity));
    const cart = Store.getCart();
    const existing = cart.find((item) => sameVariant(item, productId, options));
    if (!existing || !product) return;

    existing.quantity = Math.min(safeQuantity, product.stock);
    Store.setCart(cart);
    App.updateCartCount();
  }

  function removeFromCart(productId, options = {}) {
    Store.setCart(Store.getCart().filter((item) => !sameVariant(item, productId, options)));
    App.updateCartCount();
    renderCartPage();
    App.showToast("Đã xóa sản phẩm khỏi giỏ hàng.", "info");
  }

  function renderCartPage() {
    const list = document.querySelector("#cart-items");
    const summary = document.querySelector("#cart-summary");
    if (!list || !summary) return;

    const items = Store.getCartItems();
    if (!items.length) {
      list.innerHTML = `
        <div class="empty-state">
          <i class="fa-solid fa-cart-shopping"></i>
          <h2>Giỏ hàng của bạn đang trống</h2>
          <p>Thêm áo, quần, đầm hoặc phụ kiện yêu thích để hoàn thiện outfit của bạn.</p>
          <a class="btn btn-primary" href="products.html">Tiếp tục mua sắm</a>
        </div>
      `;
      summary.innerHTML = `
        <h2>Tóm tắt đơn hàng</h2>
        <p class="muted">Chưa có sản phẩm.</p>
        <a class="btn btn-primary btn-block disabled" aria-disabled="true" href="products.html">Xem sản phẩm</a>
      `;
      return;
    }

    list.innerHTML = items.map(({ product, quantity, lineTotal, size, color }) => `
      <article class="cart-item">
        <img src="${product.image}" alt="${App.escapeHtml(product.name)}">
        <div>
          <a class="item-title" href="product-detail.html?id=${encodeURIComponent(product.id)}">${App.escapeHtml(product.name)}</a>
          <p class="muted">${App.escapeHtml(product.category)} · Size ${App.escapeHtml(size)} · Màu ${App.escapeHtml(color)}</p>
          <p class="muted">${Store.formatCurrency(product.price)} mỗi sản phẩm</p>
        </div>
        <div class="quantity-control" aria-label="Số lượng của ${App.escapeHtml(product.name)}">
          <button type="button" data-cart-decrease="${product.id}" data-cart-size="${App.escapeHtml(size)}" data-cart-color="${App.escapeHtml(color)}" aria-label="Giảm số lượng">−</button>
          <span>${quantity}</span>
          <button type="button" data-cart-increase="${product.id}" data-cart-size="${App.escapeHtml(size)}" data-cart-color="${App.escapeHtml(color)}" aria-label="Tăng số lượng">+</button>
        </div>
        <strong>${Store.formatCurrency(lineTotal)}</strong>
        <button class="icon-button danger" type="button" data-cart-remove="${product.id}" data-cart-size="${App.escapeHtml(size)}" data-cart-color="${App.escapeHtml(color)}" aria-label="Xóa ${App.escapeHtml(product.name)}">
          <i class="fa-solid fa-trash"></i>
        </button>
      </article>
    `).join("");

    const subtotal = Store.getCartTotal();
    const shipping = subtotal >= 300 ? 0 : 12;
    const total = subtotal + shipping;
    summary.innerHTML = `
      <h2>Tóm tắt đơn hàng</h2>
      <div class="summary-row"><span>Tạm tính</span><strong>${Store.formatCurrency(subtotal)}</strong></div>
      <div class="summary-row"><span>Phí vận chuyển</span><strong>${shipping ? Store.formatCurrency(shipping) : "Miễn phí"}</strong></div>
      <div class="summary-row total"><span>Tổng cộng</span><strong>${Store.formatCurrency(total)}</strong></div>
      <a class="btn btn-primary btn-block" href="checkout.html">Tiến hành thanh toán</a>
      <a class="btn btn-ghost btn-block" href="products.html">Tiếp tục mua sắm</a>
    `;
  }

  function bindCartActions() {
    document.addEventListener("click", (event) => {
      const addButton = event.target.closest("[data-add-to-cart]");
      const buyButton = event.target.closest("[data-buy-now]");
      const removeButton = event.target.closest("[data-cart-remove]");
      const increaseButton = event.target.closest("[data-cart-increase]");
      const decreaseButton = event.target.closest("[data-cart-decrease]");

      if (addButton) {
        addToCart(addButton.dataset.addToCart, Number(addButton.dataset.quantity || 1), {
          size: addButton.dataset.size,
          color: addButton.dataset.color
        });
      }
      if (buyButton) {
        const added = addToCart(buyButton.dataset.buyNow, Number(buyButton.dataset.quantity || 1), {
          size: buyButton.dataset.size,
          color: buyButton.dataset.color
        });
        if (added) window.location.href = "checkout.html";
      }
      if (removeButton) {
        removeFromCart(removeButton.dataset.cartRemove, {
          size: removeButton.dataset.cartSize,
          color: removeButton.dataset.cartColor
        });
      }
      if (increaseButton) {
        const productId = increaseButton.dataset.cartIncrease;
        const options = { size: increaseButton.dataset.cartSize, color: increaseButton.dataset.cartColor };
        const item = Store.getCart().find((cartItem) => sameVariant(cartItem, productId, options));
        setQuantity(productId, item ? item.quantity + 1 : 1, options);
        renderCartPage();
      }
      if (decreaseButton) {
        const productId = decreaseButton.dataset.cartDecrease;
        const options = { size: decreaseButton.dataset.cartSize, color: decreaseButton.dataset.cartColor };
        const item = Store.getCart().find((cartItem) => sameVariant(cartItem, productId, options));
        if (item && item.quantity <= 1) {
          removeFromCart(productId, options);
        } else if (item) {
          setQuantity(productId, item.quantity - 1, options);
          renderCartPage();
        }
      }
    });
  }

  window.Cart = {
    addToCart,
    setQuantity,
    removeFromCart,
    renderCartPage
  };

  document.addEventListener("DOMContentLoaded", () => {
    bindCartActions();
    renderCartPage();
  });
})();
