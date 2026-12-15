import test from "node:test";
import assert from "node:assert/strict";
import { ROLES, canCreateRole } from "../src/utils/roles.js";
import { canTransitionOrder, canRoleUpdateOrder } from "../src/utils/orderWorkflow.js";

test("primary super admins can create admin and operational roles", () => {
  assert.equal(canCreateRole(ROLES.SUPER_ADMIN, ROLES.ADMIN), true);
  assert.equal(canCreateRole(ROLES.SUPER_ADMIN, ROLES.DISTRIBUTOR), true);
  assert.equal(canCreateRole(ROLES.SUPER_ADMIN, ROLES.WAREHOUSE), true);
  assert.equal(canCreateRole(ROLES.SUPER_ADMIN, ROLES.SUPPORT), true);
  assert.equal(canCreateRole(ROLES.SUPER_ADMIN, ROLES.SUPER_ADMIN), false);
});

test("regular admins cannot create another admin or super admin", () => {
  assert.equal(canCreateRole(ROLES.ADMIN, ROLES.ADMIN), false);
  assert.equal(canCreateRole(ROLES.ADMIN, ROLES.SUPER_ADMIN), false);
  assert.equal(canCreateRole(ROLES.ADMIN, ROLES.DISTRIBUTOR), true);
  assert.equal(canCreateRole(ROLES.ADMIN, ROLES.WAREHOUSE), true);
  assert.equal(canCreateRole(ROLES.ADMIN, ROLES.SUPPORT), true);
});

test("customers cannot create staff accounts", () => {
  assert.equal(canCreateRole(ROLES.CUSTOMER, ROLES.ADMIN), false);
  assert.equal(canCreateRole(ROLES.CUSTOMER, ROLES.DISTRIBUTOR), false);
});

test("order status transitions follow the fulfillment workflow", () => {
  assert.equal(canTransitionOrder("placed", "confirmed"), true);
  assert.equal(canTransitionOrder("confirmed", "packing"), true);
  assert.equal(canTransitionOrder("packing", "ready_for_dispatch"), true);
  assert.equal(canTransitionOrder("ready_for_dispatch", "out_for_delivery"), true);
  assert.equal(canTransitionOrder("out_for_delivery", "delivered"), true);
  assert.equal(canTransitionOrder("delivered", "packing"), false);
});

test("warehouse and distributor roles are restricted to their operational steps", () => {
  assert.equal(canRoleUpdateOrder(ROLES.WAREHOUSE, "confirmed", "packing"), true);
  assert.equal(canRoleUpdateOrder(ROLES.WAREHOUSE, "packing", "ready_for_dispatch"), true);
  assert.equal(canRoleUpdateOrder(ROLES.WAREHOUSE, "ready_for_dispatch", "out_for_delivery"), false);
  assert.equal(canRoleUpdateOrder(ROLES.DISTRIBUTOR, "ready_for_dispatch", "out_for_delivery"), true);
  assert.equal(canRoleUpdateOrder(ROLES.DISTRIBUTOR, "out_for_delivery", "delivered"), true);
  assert.equal(canRoleUpdateOrder(ROLES.DISTRIBUTOR, "placed", "confirmed"), false);
});

test("only managers can cancel eligible orders", () => {
  assert.equal(canRoleUpdateOrder(ROLES.ADMIN, "placed", "cancelled"), true);
  assert.equal(canRoleUpdateOrder(ROLES.WAREHOUSE, "placed", "cancelled"), false);
  assert.equal(canRoleUpdateOrder(ROLES.SUPPORT, "placed", "confirmed"), false);
});
