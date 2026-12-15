import mongoose from "mongoose";

const productSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true, maxlength: 32 },
  name: { type: String, required: true, trim: true, maxlength: 100, index: "text" },
  description: { type: String, required: true, trim: true, maxlength: 1200 },
  category: { type: String, required: true, trim: true, maxlength: 50, index: true },
  emoji: { type: String, default: "🛍️", maxlength: 12 },
  unit: { type: String, required: true, trim: true, maxlength: 32 },
  pricePaise: { type: Number, required: true, min: 1 },
  stock: { type: Number, required: true, default: 0, min: 0, validate: Number.isInteger },
  lowStockThreshold: { type: Number, default: 10, min: 0 },
  active: { type: Boolean, default: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
}, { timestamps: true, versionKey: false });

productSchema.index({ active: 1, category: 1, name: 1 });
export default mongoose.model("Product", productSchema);
