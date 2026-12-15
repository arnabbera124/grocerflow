import mongoose from "mongoose";
import { STAFF_ROLES } from "../utils/roles.js";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180, index: true },
  phone: { type: String, trim: true, default: "", maxlength: 24 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: [...STAFF_ROLES, "customer"], default: "customer", required: true, index: true },
  active: { type: Boolean, default: true, index: true },
  isPrimarySuperAdmin: { type: Boolean, default: false },
  mustChangePassword: { type: Boolean, default: false },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  lastLoginAt: { type: Date, default: null },
}, { timestamps: true, versionKey: false });

userSchema.index({ role: 1, active: 1 });
export default mongoose.model("User", userSchema);
