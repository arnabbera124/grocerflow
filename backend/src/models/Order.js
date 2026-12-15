import mongoose from "mongoose";
import { ORDER_STATUSES } from "../utils/orderWorkflow.js";

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  emoji: { type: String, default: "🛍️" },
  unit: { type: String, required: true },
  unitPricePaise: { type: Number, required: true, min: 1 },
  quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  lineTotalPaise: { type: Number, required: true, min: 1 },
}, { _id: false });

const addressSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 80 },
  phone: { type: String, required: true, trim: true, maxlength: 24 },
  line1: { type: String, required: true, trim: true, maxlength: 160 },
  line2: { type: String, trim: true, default: "", maxlength: 160 },
  city: { type: String, required: true, trim: true, maxlength: 80 },
  state: { type: String, required: true, trim: true, maxlength: 80 },
  postalCode: { type: String, required: true, trim: true, maxlength: 12 },
  notes: { type: String, trim: true, default: "", maxlength: 300 },
}, { _id: false });

const orderEventSchema = new mongoose.Schema({
  status: { type: String, enum: ORDER_STATUSES, required: true },
  note: { type: String, trim: true, default: "" },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  at: { type: Date, default: Date.now },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true, index: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  items: { type: [orderItemSchema], required: true },
  address: { type: addressSchema, required: true },
  subtotalPaise: { type: Number, required: true, min: 0 },
  deliveryPaise: { type: Number, required: true, min: 0 },
  totalPaise: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ORDER_STATUSES, default: "placed", index: true },
  assignedDistributor: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
  events: { type: [orderEventSchema], default: [] },
}, { timestamps: true, versionKey: false });

orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ assignedDistributor: 1, status: 1, createdAt: -1 });
export default mongoose.model("Order", orderSchema);
