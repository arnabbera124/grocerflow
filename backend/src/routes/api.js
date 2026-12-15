import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";
import InventoryMovement from "../models/InventoryMovement.js";
import { authenticate, allowRoles, blockForcedPasswordChange } from "../middleware/auth.js";
import { ApiError } from "../utils/ApiError.js";
import { ROLES, canCreateRole } from "../utils/roles.js";
import { canRoleUpdateOrder } from "../utils/orderWorkflow.js";

const router = Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const clean = (value) => typeof value === "string" ? value.trim() : "";
const paise = (value) => Math.round(Number(value) * 100);
const toPublicUser = (user) => ({
  id: String(user._id), name: user.name, email: user.email, phone: user.phone || "",
  role: user.role, active: user.active, mustChangePassword: Boolean(user.mustChangePassword),
  isPrimarySuperAdmin: Boolean(user.isPrimarySuperAdmin), createdAt: user.createdAt,
});
const toProduct = (product) => ({
  id: String(product._id), sku: product.sku, name: product.name, description: product.description,
  category: product.category, emoji: product.emoji, unit: product.unit,
  pricePaise: product.pricePaise, price: product.pricePaise / 100,
  stock: product.stock, lowStockThreshold: product.lowStockThreshold, active: product.active,
  createdAt: product.createdAt, updatedAt: product.updatedAt,
});
const toOrder = (order) => ({
  id: String(order._id), orderNumber: order.orderNumber,
  customer: order.customer && typeof order.customer === "object" && order.customer.name ? {
    id: String(order.customer._id), name: order.customer.name, email: order.customer.email, phone: order.customer.phone || "",
  } : String(order.customer?._id ?? order.customer),
  items: order.items.map((item) => ({
    productId: String(item.product), sku: item.sku, name: item.name, emoji: item.emoji,
    unit: item.unit, unitPricePaise: item.unitPricePaise, quantity: item.quantity,
    lineTotalPaise: item.lineTotalPaise,
  })),
  address: order.address, subtotalPaise: order.subtotalPaise,
  deliveryPaise: order.deliveryPaise, totalPaise: order.totalPaise,
  status: order.status,
  assignedDistributor: order.assignedDistributor && typeof order.assignedDistributor === "object" && order.assignedDistributor.name
    ? { id: String(order.assignedDistributor._id), name: order.assignedDistributor.name, email: order.assignedDistributor.email }
    : order.assignedDistributor ? String(order.assignedDistributor?._id ?? order.assignedDistributor) : null,
  events: order.events, createdAt: order.createdAt, updatedAt: order.updatedAt,
});
const requireText = (value, label, min = 1, max = 180) => {
  const result = clean(value);
  if (result.length < min || result.length > max) throw new ApiError(400, `${label} must contain ${min}-${max} characters.`);
  return result;
};
const ensureValidPassword = (password, label = "Password") => {
  if (typeof password !== "string" || password.length < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new ApiError(400, `${label} must be at least 12 characters and no more than 72 UTF-8 bytes.`);
  }
};
const makeToken = (user) => jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "4h", issuer: "grocerflow-api", audience: "grocerflow-web" });
const authPayload = (user) => ({ token: makeToken(user), user: toPublicUser(user) });
const randomOrderNumber = () => `GF-${new Date().toISOString().slice(2, 10).replaceAll("-", "")}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
const STAFF_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DISTRIBUTOR, ROLES.WAREHOUSE, ROLES.SUPPORT];
const OPERATION_ROLES = [ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.DISTRIBUTOR, ROLES.WAREHOUSE, ROLES.SUPPORT];

router.get("/health", (_req, res) => res.json({ status: "ok", service: "GrocerFlow API", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected", timestamp: new Date().toISOString() }));

// Authentication and customer accounts
router.post("/auth/register", async (req, res) => {
  const name = requireText(req.body?.name, "Name", 2, 80);
  const email = clean(req.body?.email).toLowerCase();
  const password = req.body?.password;
  const phone = clean(req.body?.phone);
  if (!emailPattern.test(email) || email.length > 180) throw new ApiError(400, "Enter a valid email address.");
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) throw new ApiError(400, "Password must be at least 8 characters and no more than 72 UTF-8 bytes.");
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await User.create({ name, email, phone, passwordHash, role: ROLES.CUSTOMER });
    res.status(201).json(authPayload(user));
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, "An account with this email already exists. Sign in instead.");
    throw error;
  }
});

router.post("/auth/login", async (req, res) => {
  const email = clean(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  if (!emailPattern.test(email) || !password || Buffer.byteLength(password, "utf8") > 72) throw new ApiError(400, "Enter a valid email address and password.");
  const user = await User.findOne({ email }).select("+passwordHash");
  const matches = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !matches || !user.active) throw new ApiError(401, "Email or password is incorrect.");
  user.lastLoginAt = new Date();
  await user.save();
  res.json(authPayload(user));
});

router.get("/auth/me", authenticate, (req, res) => res.json({ user: toPublicUser(req.user) }));

router.post("/auth/change-password", authenticate, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (typeof currentPassword !== "string") throw new ApiError(400, "Enter your current password.");
  ensureValidPassword(newPassword, "New password");
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) throw new ApiError(400, "Current password is incorrect.");
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.mustChangePassword = false;
  await user.save();
  res.json(authPayload(user));
});

// Public catalogue; inactive products are only visible to authorised operations users.
router.get("/products", async (req, res) => {
  let query = { active: true };
  const category = clean(req.query.category);
  const search = clean(req.query.search);
  if (category) query.category = category;
  if (search) query.$or = [
    { name: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
    { description: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
    { sku: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
  ];
  const products = await Product.find(query).sort({ category: 1, name: 1 }).limit(200).lean();
  res.json({ products: products.map(toProduct), categories: [...new Set(products.map((p) => p.category))].sort() });
});

router.get("/products/manage", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN), async (_req, res) => {
  const products = await Product.find({}).sort({ category: 1, name: 1 }).limit(500).lean();
  res.json({ products: products.map(toProduct) });
});

router.get("/products/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid product ID.");
  const product = await Product.findOne({ _id: req.params.id, active: true }).lean();
  if (!product) throw new ApiError(404, "Product not found.");
  res.json({ product: toProduct(product) });
});

router.post("/products", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN), async (req, res) => {
  const body = req.body ?? {};
  const name = requireText(body.name, "Product name", 2, 100);
  const sku = requireText(body.sku, "SKU", 2, 32).toUpperCase();
  const pricePaise = paise(body.price);
  const stock = Number(body.stock ?? 0);
  if (!Number.isSafeInteger(pricePaise) || pricePaise < 1) throw new ApiError(400, "Enter a valid product price greater than zero.");
  if (!Number.isInteger(stock) || stock < 0) throw new ApiError(400, "Stock must be a whole number of zero or more.");
  const productData = {
    sku, name, description: requireText(body.description, "Description", 3, 1200),
    category: requireText(body.category, "Category", 2, 50), emoji: clean(body.emoji) || "🛍️",
    unit: requireText(body.unit, "Unit", 1, 32), pricePaise, stock,
    lowStockThreshold: Number.isInteger(Number(body.lowStockThreshold)) ? Math.max(0, Number(body.lowStockThreshold)) : 10,
    active: body.active !== false, createdBy: req.user._id, updatedBy: req.user._id,
  };
  const session = await mongoose.startSession();
  let createdProduct;
  try {
    await session.withTransaction(async () => {
      const [product] = await Product.create([productData], { session });
      await InventoryMovement.create([{
        product: product._id, sku: product.sku, productName: product.name,
        change: stock, before: 0, after: stock,
        reason: "Opening stock at product creation", actor: req.user._id,
      }], { session });
      createdProduct = product;
    });
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, "That SKU is already in use.");
    throw error;
  } finally {
    await session.endSession();
  }
  res.status(201).json({ product: toProduct(createdProduct) });
});

router.patch("/products/:id", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid product ID.");
  const body = req.body ?? {};
  const update = { updatedBy: req.user._id };
  for (const field of ["name", "description", "category", "emoji", "unit", "sku"]) {
    if (body[field] !== undefined) update[field] = requireText(body[field], field, field === "description" ? 3 : 1, field === "description" ? 1200 : 100);
  }
  if (body.sku) update.sku = update.sku.toUpperCase();
  if (body.price !== undefined) {
    update.pricePaise = paise(body.price);
    if (!Number.isSafeInteger(update.pricePaise) || update.pricePaise < 1) throw new ApiError(400, "Enter a valid product price.");
  }
  if (body.stock !== undefined) throw new ApiError(400, "Use the Inventory workspace to change stock so the movement is recorded in the audit log.");
  if (body.lowStockThreshold !== undefined) {
    const threshold = Number(body.lowStockThreshold);
    if (!Number.isInteger(threshold) || threshold < 0) throw new ApiError(400, "Low-stock threshold must be a whole number of zero or more.");
    update.lowStockThreshold = threshold;
  }
  if (body.active !== undefined) {
    if (typeof body.active !== "boolean") throw new ApiError(400, "Product active status must be true or false.");
    update.active = body.active;
  }
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
    if (!product) throw new ApiError(404, "Product not found.");
    res.json({ product: toProduct(product) });
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, "That SKU is already in use.");
    throw error;
  }
});

router.delete("/products/:id", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid product ID.");
  const product = await Product.findByIdAndUpdate(req.params.id, { active: false, updatedBy: req.user._id }, { new: true });
  if (!product) throw new ApiError(404, "Product not found.");
  res.json({ message: "Product archived. Existing order records are retained." });
});

// Inventory: warehouse staff can adjust stock, while pricing/catalogue controls remain admin-only.
router.get("/inventory", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.WAREHOUSE), async (_req, res) => {
  const products = await Product.find({}).sort({ stock: 1, name: 1 }).lean();
  const movements = await InventoryMovement.find({}).sort({ createdAt: -1 }).limit(30).populate("actor", "name email").lean();
  res.json({ products: products.map(toProduct), movements: movements.map((m) => ({
    id: String(m._id), sku: m.sku, productName: m.productName, change: m.change,
    before: m.before, after: m.after, reason: m.reason, actor: m.actor?.name || "Staff", createdAt: m.createdAt,
  })) });
});

router.patch("/inventory/:id", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.WAREHOUSE), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid product ID.");
  const quantity = Number(req.body?.stock);
  const reason = requireText(req.body?.reason || "Manual stock correction", "Reason", 3, 180);
  if (!Number.isInteger(quantity) || quantity < 0) throw new ApiError(400, "Stock must be a whole number of zero or more.");
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const product = await Product.findById(req.params.id).session(session);
      if (!product) throw new ApiError(404, "Product not found.");
      const before = product.stock;
      product.stock = quantity;
      product.updatedBy = req.user._id;
      await product.save({ session });
      await InventoryMovement.create([{
        product: product._id, sku: product.sku, productName: product.name,
        change: quantity - before, before, after: quantity, reason, actor: req.user._id,
      }], { session });
      result = toProduct(product);
    });
  } finally {
    await session.endSession();
  }
  res.json({ product: result });
});

// Orders: customers see only their own, distributors see only assigned deliveries.
router.post("/orders", authenticate, blockForcedPasswordChange, allowRoles(ROLES.CUSTOMER), async (req, res) => {
  const itemsInput = Array.isArray(req.body?.items) ? req.body.items : [];
  if (itemsInput.length < 1 || itemsInput.length > 40) throw new ApiError(400, "Your cart must contain between 1 and 40 products.");
  const address = req.body?.address ?? {};
  const cleanAddress = {
    fullName: requireText(address.fullName, "Recipient name", 2, 80),
    phone: requireText(address.phone, "Phone", 7, 24),
    line1: requireText(address.line1, "Address", 5, 160), line2: clean(address.line2).slice(0, 160),
    city: requireText(address.city, "City", 2, 80), state: requireText(address.state, "State", 2, 80),
    postalCode: requireText(address.postalCode, "Postal code", 4, 12), notes: clean(address.notes).slice(0, 300),
  };
  const quantities = new Map();
  for (const item of itemsInput) {
    if (!mongoose.isValidObjectId(item.productId)) throw new ApiError(400, "A cart product is invalid. Refresh the catalogue.");
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) throw new ApiError(400, "Product quantities must be whole numbers between 1 and 50.");
    quantities.set(String(item.productId), (quantities.get(String(item.productId)) || 0) + quantity);
  }
  const session = await mongoose.startSession();
  let savedOrder;
  try {
    await session.withTransaction(async () => {
      const orderItems = [];
      let subtotalPaise = 0;
      for (const [productId, quantity] of quantities.entries()) {
        const product = await Product.findOneAndUpdate(
          { _id: productId, active: true, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } }, { new: true, session },
        );
        if (!product) {
          const current = await Product.findById(productId).session(session).lean();
          if (!current || !current.active) throw new ApiError(409, "A product in your cart is no longer available.");
          throw new ApiError(409, `${current.name} has only ${current.stock} units available.`);
        }
        const lineTotalPaise = product.pricePaise * quantity;
        subtotalPaise += lineTotalPaise;
        orderItems.push({ product: product._id, sku: product.sku, name: product.name, emoji: product.emoji, unit: product.unit, unitPricePaise: product.pricePaise, quantity, lineTotalPaise });
        await InventoryMovement.create([{
          product: product._id, sku: product.sku, productName: product.name,
          change: -quantity, before: product.stock + quantity, after: product.stock,
          reason: "Stock reserved for customer order", actor: req.user._id,
        }], { session });
      }
      const deliveryFee = Number(process.env.DELIVERY_FEE_PAISE || 4900);
      const freeOver = Number(process.env.FREE_DELIVERY_OVER_PAISE || 49900);
      const deliveryPaise = subtotalPaise >= freeOver ? 0 : deliveryFee;
      const [order] = await Order.create([{
        orderNumber: randomOrderNumber(), customer: req.user._id, items: orderItems,
        address: cleanAddress, subtotalPaise, deliveryPaise, totalPaise: subtotalPaise + deliveryPaise,
        status: "placed", events: [{ status: "placed", note: "Order placed by customer", actor: req.user._id }],
      }], { session });
      savedOrder = order;
    });
  } finally {
    await session.endSession();
  }
  res.status(201).json({ order: toOrder(savedOrder) });
});

router.get("/orders", authenticate, blockForcedPasswordChange, allowRoles(...OPERATION_ROLES, ROLES.CUSTOMER), async (req, res) => {
  const query = {};
  if (req.user.role === ROLES.CUSTOMER) query.customer = req.user._id;
  if (req.user.role === ROLES.DISTRIBUTOR) query.assignedDistributor = req.user._id;
  if (req.query.status && ["placed", "confirmed", "packing", "ready_for_dispatch", "out_for_delivery", "delivered", "cancelled"].includes(req.query.status)) query.status = req.query.status;
  const orders = await Order.find(query).sort({ createdAt: -1 }).limit(250)
    .populate("customer", "name email phone")
    .populate("assignedDistributor", "name email")
    .lean();
  res.json({ orders: orders.map(toOrder) });
});

router.patch("/orders/:id/assign", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.body?.distributorId)) throw new ApiError(400, "Choose a valid order and distributor.");
  const distributor = await User.findOne({ _id: req.body.distributorId, role: ROLES.DISTRIBUTOR, active: true });
  if (!distributor) throw new ApiError(404, "Active distributor account not found.");
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, "Order not found.");
  if (["out_for_delivery", "delivered", "cancelled"].includes(order.status)) throw new ApiError(409, "A delivery cannot be reassigned after dispatch or closure.");
  order.assignedDistributor = distributor._id;
  order.events.push({ status: order.status, note: `Assigned to ${distributor.name}`, actor: req.user._id });
  await order.save();
  await order.populate(["customer", "assignedDistributor"]);
  res.json({ order: toOrder(order) });
});

router.patch("/orders/:id/status", authenticate, blockForcedPasswordChange, allowRoles(...OPERATION_ROLES), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid order ID.");
  const nextStatus = clean(req.body?.status);
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(req.params.id).session(session);
      if (!order) throw new ApiError(404, "Order not found.");
      if (req.user.role === ROLES.DISTRIBUTOR && String(order.assignedDistributor) !== String(req.user._id)) throw new ApiError(403, "This delivery is not assigned to you.");
      if (!canRoleUpdateOrder(req.user.role, order.status, nextStatus)) throw new ApiError(409, `This role cannot move an order from ${order.status} to ${nextStatus}.`);
      if (nextStatus === "cancelled") {
        for (const item of order.items) {
          const product = await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } }, { new: true, session });
          if (product) await InventoryMovement.create([{
            product: product._id, sku: item.sku, productName: item.name,
            change: item.quantity, before: product.stock - item.quantity, after: product.stock,
            reason: `Stock returned from cancelled order ${order.orderNumber}`, actor: req.user._id, order: order._id,
          }], { session });
        }
      }
      order.status = nextStatus;
      order.events.push({ status: nextStatus, note: clean(req.body?.note) || `Order moved to ${nextStatus.replaceAll("_", " ")}`, actor: req.user._id });
      await order.save({ session });
      updated = order;
    });
  } finally {
    await session.endSession();
  }
  const populated = await Order.findById(updated._id).populate("customer", "name email phone").populate("assignedDistributor", "name email");
  res.json({ order: toOrder(populated) });
});

// Team management. The primary super-admin pair is created only by the bootstrap seed script.
router.get("/team", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN), async (req, res) => {
  const query = { role: { $ne: ROLES.CUSTOMER } };
  if (req.user.role === ROLES.ADMIN) query.role = { $in: [ROLES.DISTRIBUTOR, ROLES.WAREHOUSE, ROLES.SUPPORT] };
  const users = await User.find(query).sort({ role: 1, name: 1 }).select("name email phone role active isPrimarySuperAdmin mustChangePassword createdAt lastLoginAt").lean();
  res.json({ users: users.map((user) => ({ ...toPublicUser(user), lastLoginAt: user.lastLoginAt })) });
});

router.post("/team", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN), async (req, res) => {
  const body = req.body ?? {};
  const name = requireText(body.name, "Name", 2, 80);
  const email = clean(body.email).toLowerCase();
  const role = clean(body.role);
  const phone = clean(body.phone).slice(0, 24);
  const password = body.temporaryPassword;
  if (!emailPattern.test(email) || email.length > 180) throw new ApiError(400, "Enter a valid email address.");
  if (!canCreateRole(req.user.role, role)) throw new ApiError(403, "You cannot create an account with that role.");
  ensureValidPassword(password, "Temporary password");
  try {
    const user = await User.create({
      name, email, phone, role, passwordHash: await bcrypt.hash(password, 12),
      active: true, mustChangePassword: true, createdBy: req.user._id,
    });
    res.status(201).json({ user: toPublicUser(user), message: "Staff account created. Give the temporary password to the staff member through a private channel." });
  } catch (error) {
    if (error?.code === 11000) throw new ApiError(409, "An account with this email already exists.");
    throw error;
  }
});

router.patch("/team/:id/active", authenticate, blockForcedPasswordChange, allowRoles(ROLES.SUPER_ADMIN, ROLES.ADMIN), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, "Invalid staff ID.");
  const target = await User.findById(req.params.id);
  if (!target || target.role === ROLES.CUSTOMER) throw new ApiError(404, "Staff account not found.");
  if (String(target._id) === String(req.user._id)) throw new ApiError(400, "You cannot deactivate your own account.");
  if (target.isPrimarySuperAdmin) throw new ApiError(403, "Primary super-admin accounts are protected from deactivation.");
  if (req.user.role === ROLES.ADMIN && ![ROLES.DISTRIBUTOR, ROLES.WAREHOUSE, ROLES.SUPPORT].includes(target.role)) throw new ApiError(403, "You cannot manage this staff role.");
  if (typeof req.body?.active !== "boolean") throw new ApiError(400, "Staff active status must be true or false.");
  const nextActive = req.body.active;
  if (!nextActive && target.role === ROLES.DISTRIBUTOR) {
    const assignedOpenOrders = await Order.countDocuments({ assignedDistributor: target._id, status: { $in: ["placed", "confirmed", "packing", "ready_for_dispatch", "out_for_delivery"] } });
    if (assignedOpenOrders > 0) throw new ApiError(409, "Reassign this distributor's open orders before disabling the account.");
  }
  target.active = nextActive;
  await target.save();
  res.json({ user: toPublicUser(target) });
});

router.get("/dashboard/summary", authenticate, blockForcedPasswordChange, allowRoles(...OPERATION_ROLES), async (req, res) => {
  const orderQuery = req.user.role === ROLES.DISTRIBUTOR ? { assignedDistributor: req.user._id } : {};
  const isManagement = req.user.role === ROLES.SUPER_ADMIN || req.user.role === ROLES.ADMIN;
  const [products, orders, customers, staff, revenueAgg, lowStock] = await Promise.all([
    Product.countDocuments({ active: true }),
    Order.countDocuments(orderQuery),
    isManagement ? User.countDocuments({ role: ROLES.CUSTOMER, active: true }) : Promise.resolve(0),
    isManagement ? User.countDocuments({ role: { $in: STAFF_ROLES.filter((r) => r !== ROLES.SUPER_ADMIN) }, active: true }) : Promise.resolve(0),
    isManagement ? Order.aggregate([{ $match: { ...orderQuery, status: { $ne: "cancelled" } } }, { $group: { _id: null, totalPaise: { $sum: "$totalPaise" } } }]) : Promise.resolve([]),
    Product.countDocuments({ active: true, $expr: { $lte: ["$stock", "$lowStockThreshold"] } }),
  ]);
  const pending = await Order.countDocuments({ ...orderQuery, status: { $in: ["placed", "confirmed", "packing", "ready_for_dispatch"] } });
  res.json({ summary: { products, orders, customers, staff, revenuePaise: revenueAgg[0]?.totalPaise || 0, lowStock, pending } });
});

export default router;
