export const ORDER_STATUSES = [
  "placed",
  "confirmed",
  "packing",
  "ready_for_dispatch",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const transitions = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["packing", "cancelled"],
  packing: ["ready_for_dispatch", "cancelled"],
  ready_for_dispatch: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function canTransitionOrder(current, next) {
  return transitions[current]?.includes(next) ?? false;
}

export function canRoleUpdateOrder(role, current, next) {
  if (!canTransitionOrder(current, next)) return false;
  if (role === "super_admin" || role === "admin") return true;
  if (role === "warehouse") return ["packing", "ready_for_dispatch"].includes(next);
  if (role === "distributor") return ["out_for_delivery", "delivered"].includes(next);
  return false;
}

export function formatMoneyFromPaise(paise) {
  return (Number(paise) || 0) / 100;
}
