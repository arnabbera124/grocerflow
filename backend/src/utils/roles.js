export const ROLES = Object.freeze({
  SUPER_ADMIN: "super_admin",
  ADMIN: "admin",
  DISTRIBUTOR: "distributor",
  WAREHOUSE: "warehouse",
  SUPPORT: "support",
  CUSTOMER: "customer",
});

export const STAFF_ROLES = [
  ROLES.SUPER_ADMIN,
  ROLES.ADMIN,
  ROLES.DISTRIBUTOR,
  ROLES.WAREHOUSE,
  ROLES.SUPPORT,
];

export const TEAM_CREATABLE_ROLES = [ROLES.ADMIN, ROLES.DISTRIBUTOR, ROLES.WAREHOUSE, ROLES.SUPPORT];

export function canCreateRole(actorRole, targetRole) {
  if (actorRole === ROLES.SUPER_ADMIN) return TEAM_CREATABLE_ROLES.includes(targetRole);
  if (actorRole === ROLES.ADMIN) return [ROLES.DISTRIBUTOR, ROLES.WAREHOUSE, ROLES.SUPPORT].includes(targetRole);
  return false;
}

export function canManageTeam(actorRole) {
  return actorRole === ROLES.SUPER_ADMIN || actorRole === ROLES.ADMIN;
}

export function roleHome(role) {
  return role === ROLES.CUSTOMER ? "/account" : "/ops";
}
