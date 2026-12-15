import type { OrderStatus } from "../types";

export default function StatusPill({ status }: { status: OrderStatus }) {
  return <span className={`status-pill status-${status}`}>{status.replaceAll("_", " ")}</span>;
}
