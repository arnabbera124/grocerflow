# Roles, dashboards and operational workflow

## Two distinct experiences

### Customer experience

Customers use the storefront, registration/login, basket, checkout and `/account`. They can see their own orders only. The customer UI does not expose the operations navigation.

### Staff experience

Staff use `/ops`. The API checks the stored role and active status for every protected request. A hidden navigation item is only a usability choice, not the security boundary.

## Role matrix

| Capability | Super admin | Admin | Distributor | Warehouse | Support | Customer |
|---|---:|---:|---:|---:|---:|---:|
| Storefront browse | Yes | Yes | Yes | Yes | Yes | Yes |
| Place orders | No | No | No | No | No | Yes |
| View own order history | — | — | — | — | — | Yes |
| View all orders | Yes | Yes | Assigned only | Yes | Read-only | No |
| Create/edit/archive products | Yes | Yes | No | No | No | No |
| Adjust inventory with movement log | Yes | Yes | No | Yes | No | No |
| Assign distributor | Yes | Yes | No | No | No | No |
| Update order workflow | All valid transitions | All valid transitions | Delivery stages on assigned orders | Packing stages | Read only | No |
| Create another admin | Yes | No | No | No | No | No |
| Create distributor/warehouse/support | Yes | Yes | No | No | No | No |
| Disable staff accounts | Yes (except the two primary owners) | Operational staff only | No | No | No | No |
| Create a primary super admin | Bootstrap environment only | No | No | No | No | No |

The two primary owners are seeded from `SUPER_ADMIN_1_*` and `SUPER_ADMIN_2_*`. This is intentional: a super-admin account must not be creatable from the public registration form or ordinary Team screen. Additional `admin` accounts can be created by a primary super admin.

## Fulfilment flow

`placed → confirmed → packing → ready_for_dispatch → out_for_delivery → delivered`

Eligible non-delivered orders can be cancelled by an admin. Cancelling an order restores stock and records the inventory movements within the same MongoDB transaction. Distributors can only move orders assigned to them; warehouse staff handle packing stages.

## Staff onboarding

1. An authorised manager creates a staff account with name, email, role and temporary password.
2. The API hashes the password with bcrypt and marks `mustChangePassword = true`.
3. The staff member signs in at `/login`.
4. Protected API access is blocked until `/change-password` is completed.
5. Managers can deactivate/reactivate eligible staff records. Primary super-admin accounts cannot be disabled through the UI.
