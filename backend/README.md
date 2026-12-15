# GrocerFlow API

Node.js + Express 5 + MongoDB/Mongoose 9 API for the GrocerFlow commerce workspace.

## Roles

- `super_admin`: the two primary owner accounts bootstrapped from environment variables. Can create admins, distributors, warehouse staff and support staff.
- `admin`: can manage products, inventory, orders and operational staff. Can create distributor, warehouse and support accounts, but cannot create another admin or super admin.
- `distributor`: sees only orders assigned to that account and moves deliveries through dispatch/delivery stages.
- `warehouse`: can inspect inventory, record stock corrections and move confirmed orders through packing/ready-for-dispatch.
- `support`: read-only order visibility.
- `customer`: storefront account, checkout and own order history.

Role checks happen in the API. Hiding a frontend link is not treated as authorization.

## Local setup

1. Install Node.js 24 LTS/current (Node 20.19+ is required by Mongoose 9).
2. Copy `.env.example` to `.env`.
3. Create an Atlas database user and add your current IP in Atlas Network Access.
4. Set `MONGODB_URI`, a random `JWT_SECRET` (64+ characters), `CLIENT_URL`, and two different valid super-admin email/password pairs.
5. Install and seed:

```powershell
npm install
npm run seed
```

6. Start the API:

```powershell
npm run dev
```

Health check: `http://localhost:5000/api/health`.

The seed command safely upserts the two primary super-admin identities and adds only starter SKUs that do not already exist. It does not create a public/default administrator account.

## MongoDB transactions

Checkout, cancellation/restocking and stock adjustments use MongoDB transactions to prevent partial inventory updates. Use MongoDB Atlas or a local replica set. A standalone local `mongod` server does not support transactions.

## API routes

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/change-password`
- `GET /api/products`, `GET /api/products/:id`
- `GET /api/products/manage`, `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id`
- `GET /api/inventory`, `PATCH /api/inventory/:id`
- `POST /api/orders`, `GET /api/orders`, `PATCH /api/orders/:id/assign`, `PATCH /api/orders/:id/status`
- `GET /api/team`, `POST /api/team`, `PATCH /api/team/:id/active`
- `GET /api/dashboard/summary`, `GET /api/health`

Bearer access tokens expire after `JWT_EXPIRES_IN` (default 4h). Tokens are stored by the browser frontend in `sessionStorage` for the current tab session.

## Tests

```powershell
npm test
npm run check
npm audit
```
