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
    return /^[0-9+\-\s()]{9,16}$/.test(value);
  }

  function bindLogin() {
    const form = document.querySelector("#login-form");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const email = form.email.value.trim().toLowerCase();
      const password = form.password.value;
      const button = form.querySelector("button[type='submit']");

      if (!email || !password) {
        setMessage(form, "Vui lòng nhập email và mật khẩu.");
        return;
      }

      try {
        if (button) button.disabled = true;
        await Api.auth.login({ email, password });
        setMessage(form, "Đăng nhập thành công. Đang chuyển hướng...", "success");
        setTimeout(() => {
          window.location.href = "index.html";
        }, 550);
      } catch (error) {
        setMessage(form, error.message || "Không thể đăng nhập. Vui lòng thử lại.");
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  function bindRegister() {
    const form = document.querySelector("#register-form");
    if (!form) return;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const fullName = form.fullName.value.trim();
      const email = form.email.value.trim().toLowerCase();
      const phone = form.phone.value.trim();
      const password = form.password.value;
      const confirmPassword = form.confirmPassword.value;
      const button = form.querySelector("button[type='submit']");

      if (!fullName || !email || !phone || !password || !confirmPassword) {
        setMessage(form, "Vui lòng nhập đầy đủ tất cả thông tin.");
        return;
      }
      if (!isEmail(email)) {
        setMessage(form, "Vui lòng nhập địa chỉ email hợp lệ.");
        return;
      }
      if (!isPhone(phone)) {
        setMessage(form, "Vui lòng nhập số điện thoại hợp lệ.");
        return;
      }
      if (password.length < 6) {
        setMessage(form, "Mật khẩu phải có ít nhất 6 ký tự.");
        return;
      }
      if (password !== confirmPassword) {
        setMessage(form, "Mật khẩu xác nhận phải trùng với mật khẩu.");
        return;
      }

      try {
        if (button) button.disabled = true;
        await Api.auth.register({ fullName, email, phone, password });
        setMessage(form, "Tạo tài khoản thành công. Đang chuyển đến trang đăng nhập...", "success");
        form.reset();
        setTimeout(() => {
          window.location.href = "login.html";
        }, 650);
      } catch (error) {
        setMessage(form, error.message || "Không thể tạo tài khoản. Vui lòng thử lại.");
      } finally {
        if (button) button.disabled = false;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindLogin();
    bindRegister();
  });
})();
