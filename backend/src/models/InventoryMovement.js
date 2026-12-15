import mongoose from "mongoose";

const inventoryMovementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
  sku: { type: String, required: true },
  productName: { type: String, required: true },
  change: { type: Number, required: true, validate: Number.isInteger },
  before: { type: Number, required: true, min: 0 },
  after: { type: Number, required: true, min: 0 },
  reason: { type: String, required: true, trim: true, maxlength: 180 },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
}, { timestamps: true, versionKey: false });

inventoryMovementSchema.index({ createdAt: -1 });
export default mongoose.model("InventoryMovement", inventoryMovementSchema);
