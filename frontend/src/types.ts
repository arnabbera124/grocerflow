export type Role = "super_admin" | "admin" | "distributor" | "warehouse" | "support" | "customer";

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  isPrimarySuperAdmin: boolean;
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  category: string;
  emoji: string;
  unit: string;
  pricePaise: number;
  price: number;
  stock: number;
  lowStockThreshold: number;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type OrderStatus = "placed" | "confirmed" | "packing" | "ready_for_dispatch" | "out_for_delivery" | "delivered" | "cancelled";

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  emoji: string;
  unit: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface Address {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customer: { id: string; name: string; email: string; phone?: string } | string;
  items: OrderItem[];
  address: Address;
  subtotalPaise: number;
  deliveryPaise: number;
  totalPaise: number;
  status: OrderStatus;
  assignedDistributor?: { id: string; name: string; email: string } | string | null;
  events: { status: OrderStatus; note: string; at: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface InventoryMovement {
  id: string;
  sku: string;
  productName: string;
  change: number;
  before: number;
  after: number;
  reason: string;
  actor: string;
  createdAt: string;
}
