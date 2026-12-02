const bcrypt = require("bcrypt");
const User = require("../models/User");

async function seedAdminUser() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");

  if (!email || !password || password.includes("replace-with")) {
    console.log("Admin seed skipped. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env when you need an admin account.");
    return;
  }

  const existingAdmin = await User.findOne({ email });
  if (existingAdmin) return;

  const hashedPassword = await bcrypt.hash(password, 12);
  await User.create({
    fullName: process.env.ADMIN_FULL_NAME || "LumiWear Admin",
    email,
    phone: process.env.ADMIN_PHONE || "0900000000",
    password: hashedPassword,
    role: "admin"
  });
  console.log(`Admin user created for ${email}`);
}

module.exports = seedAdminUser;
