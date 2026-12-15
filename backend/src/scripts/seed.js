import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDatabase } from "../config/database.js";
import User from "../models/User.js";
import Product from "../models/Product.js";
import { ROLES } from "../utils/roles.js";

const starterProducts = [
  { sku: "FRU-APL-001", name: "Kashmiri Apples", description: "Crisp, naturally sweet apples selected for everyday snacking.", category: "Fruits", emoji: "🍎", unit: "1 kg", pricePaise: 18900, stock: 42, lowStockThreshold: 10 },
  { sku: "VEG-TOM-002", name: "Farm Fresh Tomatoes", description: "Juicy red tomatoes for salads, curries and home cooking.", category: "Vegetables", emoji: "🍅", unit: "1 kg", pricePaise: 3900, stock: 65, lowStockThreshold: 15 },
  { sku: "DAI-MIL-003", name: "Full Cream Milk", description: "Fresh full cream milk for tea, coffee and breakfast.", category: "Dairy", emoji: "🥛", unit: "1 litre", pricePaise: 7200, stock: 28, lowStockThreshold: 8 },
  { sku: "BAK-BRD-004", name: "Whole Wheat Bread", description: "Soft whole wheat bread baked for daily meals.", category: "Bakery", emoji: "🍞", unit: "400 g", pricePaise: 5500, stock: 17, lowStockThreshold: 6 },
  { sku: "PAN-PAN-005", name: "Paneer", description: "Fresh and soft paneer, ideal for curries and snacks.", category: "Dairy", emoji: "🧀", unit: "200 g", pricePaise: 8900, stock: 21, lowStockThreshold: 6 },
  { sku: "GRO-RIC-006", name: "Premium Basmati Rice", description: "Long-grain aromatic rice for special meals and everyday cooking.", category: "Staples", emoji: "🍚", unit: "1 kg", pricePaise: 14900, stock: 35, lowStockThreshold: 8 },
  { sku: "BEV-JUI-007", name: "Orange Juice", description: "Refreshing orange juice for a bright start to your day.", category: "Beverages", emoji: "🍊", unit: "1 litre", pricePaise: 11500, stock: 12, lowStockThreshold: 5 },
  { sku: "SNK-NUT-008", name: "Roasted Almonds", description: "Crunchy almonds for a convenient protein-rich snack.", category: "Snacks", emoji: "🥜", unit: "200 g", pricePaise: 16900, stock: 9, lowStockThreshold: 10 },
];

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required in backend/.env`);
  return value;
}

async function seedAdmins() {
  const pairs = [1, 2].map((number) => ({
    number,
    name: required(`SUPER_ADMIN_${number}_NAME`),
    email: required(`SUPER_ADMIN_${number}_EMAIL`).toLowerCase(),
    password: required(`SUPER_ADMIN_${number}_PASSWORD`),
  }));
  if (pairs[0].email === pairs[1].email) throw new Error("The two primary super-admin emails must be different.");
  if (pairs[0].password === pairs[1].password) throw new Error("Use different passwords for the two primary super-admin accounts.");
  for (const admin of pairs) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(admin.email) || admin.email.endsWith("@example.com")) throw new Error(`SUPER_ADMIN_${admin.number}_EMAIL must be a real email address you control (not the example value).`);
    if (admin.password.startsWith("REPLACE_") || admin.password.length < 12 || Buffer.byteLength(admin.password, "utf8") > 72) throw new Error(`SUPER_ADMIN_${admin.number}_PASSWORD must be a unique secret of at least 12 characters and no more than 72 UTF-8 bytes.`);
    const passwordHash = await bcrypt.hash(admin.password, 12);
    await User.findOneAndUpdate(
      { email: admin.email },
      { $set: {
        name: admin.name, email: admin.email, passwordHash,
        role: ROLES.SUPER_ADMIN, active: true, isPrimarySuperAdmin: true,
        mustChangePassword: false,
      }, $setOnInsert: { phone: "", createdBy: null } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );
    console.log(`Primary super-admin ${admin.number} ready: ${admin.email}`);
  }
}

async function seedProducts() {
  let imported = 0;
  for (const item of starterProducts) {
    const exists = await Product.exists({ sku: item.sku });
    if (!exists) {
      await Product.create({ ...item, active: true });
      imported += 1;
    }
  }
  console.log(`${imported} starter products imported; existing SKU records were preserved.`);
}

try {
  await connectDatabase();
  await seedAdmins();
  if (!process.argv.includes("--admins-only")) await seedProducts();
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect().catch(() => undefined);
}
