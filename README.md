# GrocerFlow — Full Commerce & Operations Platform

GrocerFlow is a full-stack grocery commerce learning project with two distinct experiences:

1. **Customer storefront & account** — browse the live catalogue, search and filter, maintain a basket, place an order, and view order history and status updates.
2. **Operations workspace** — a separate staff portal for owners, admins, distributors, warehouse staff and support.

The platform uses React + TypeScript + Vite in the frontend and Node.js + Express + MongoDB/Mongoose in the backend.

## Download structure

```text
grocerflow_full/
├── backend/       Express API, models, role checks, seed scripts and tests
├── frontend/      React storefront, customer account and operations portal
├── docs/          Setup, roles, testing and deployment instructions
├── render.yaml    Render backend blueprint template
└── vercel.json    Vercel SPA rewrite template
```

## Important: two primary super admins

This project does **not** ship with a hard-coded username or password. You configure two unique primary super-admin accounts in `backend/.env`:

- `SUPER_ADMIN_1_EMAIL` / `SUPER_ADMIN_1_PASSWORD`
- `SUPER_ADMIN_2_EMAIL` / `SUPER_ADMIN_2_PASSWORD`

Run `npm run seed` in the backend to create/update those two records in MongoDB. Passwords are stored as bcrypt hashes. These are **application owner accounts stored in MongoDB**; they are not MongoDB Atlas database-user credentials.

Primary super admins can create additional admins, distributors, warehouse staff and support users. Admins can create distributors, warehouse staff and support users, but cannot create or promote another admin or super admin. The two primary super-admin records are protected from disabling in the Team screen.

New staff accounts are created with a temporary password and must change it on first sign-in. Public signup can only create customer accounts; no one can select an admin role from the registration form.

## Quick start on Windows

Requirements: Node.js **20.19+** (your Node.js 24.11.0 is suitable), npm, MongoDB Atlas or a MongoDB replica set. Mongoose 9 requires Node.js 20.19 or newer; Vite's current toolchain also requires a modern Node release. See the official docs linked at the end.

### 1. Configure backend

Open the `backend` folder in VS Code, then:

```powershell
Copy-Item .env.example .env
notepad .env
```

Fill in the Atlas URI, a long random `JWT_SECRET`, and two different primary super-admin email/password pairs. Keep `backend/.env` private and never upload it to GitHub.

Generate random secrets from PowerShell:

```powershell
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

For the two super-admin passwords, generate separate values. Use valid email addresses that you control. The seed script rejects blank, default or duplicate owner credentials.

### 2. Install, seed and run backend

In a terminal whose current directory is `grocerflow_full\backend`:

```powershell
npm install
npm run seed
npm run dev
```

Keep this terminal open. The seed command upserts the two owner accounts and imports starter products by SKU without overwriting existing catalogue data.

Test: <http://localhost:5000/api/health>

### 3. Install and run frontend

Open a second terminal in `grocerflow_full\frontend`:

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Open <http://localhost:5173>.

### 4. Sign in

- Customers: create an account using **Create an account**.
- Primary owner 1: use `SUPER_ADMIN_1_EMAIL` and `SUPER_ADMIN_1_PASSWORD`.
- Primary owner 2: use `SUPER_ADMIN_2_EMAIL` and `SUPER_ADMIN_2_PASSWORD`.

Staff sign in from the same `/login` page. The role returned by the API sends them to the correct workspace. Staff created by a manager must change their temporary password on first sign-in.

## Experiences and routes

| Route | Who uses it | What it does |
|---|---|---|
| `/` | Everyone | Customer storefront and catalogue |
| `/register` | New customers | Public customer registration only |
| `/login` | Customers and staff | Shared sign-in page; role-based destination |
| `/cart` | Everyone | Basket |
| `/checkout` | Customers | Address capture and order placement |
| `/account` | Customers | Personal order history and status timeline |
| `/change-password` | Staff with temporary password | Required password change |
| `/ops` | All staff | Role-specific operations overview |
| `/admin/*` | Legacy admin link | Redirects to the matching `/ops/*` staff workspace route |
| `/ops/products` | Super admin, admin | Create, edit and archive catalogue items |
| `/ops/inventory` | Super admin, admin, warehouse | Stock counts, adjustments and movement log |
| `/ops/orders` | Super admin, admin, distributor, warehouse, support | Order processing; distributors see assigned orders only |
| `/ops/team` | Super admin, admin | Create and deactivate permitted staff accounts |

## Operational workflow

1. A customer registers, adds items to the basket and places an order.
2. The API validates live prices and stock from MongoDB. The order stores product snapshots, delivery address and price totals in paise.
3. Stock reservation and the order write run in a MongoDB transaction.
4. An admin confirms the order and can assign an active distributor.
5. Warehouse staff move orders through `packing` and `ready_for_dispatch`.
6. The assigned distributor moves orders through `out_for_delivery` and `delivered`.
7. Admins can cancel eligible orders; inventory is returned in the same transaction and recorded in the movement log.
8. Customers can review their own order status history from `/account`.

## Verification commands

Backend:

```powershell
npm test
npm run check
npm audit
```

Frontend:

```powershell
npm run typecheck
npm run build
```

The backend includes automated tests for role creation boundaries and order status transitions. These are unit tests; live Atlas integration still requires your own configured database.

## Deliberate demo limitations

This is a working **commerce and operations foundation**, not a fully audited production retail deployment. It does not include card/UPI payment processing, email/SMS/WhatsApp notifications, live courier integrations, tax/GST invoicing, returns/refunds, multi-warehouse routing, image uploads or a customer password-reset email flow. Checkout creates an order record but does not collect money. Add a payment provider and production compliance before accepting real transactions.

Access tokens are short-lived bearer tokens held in `sessionStorage` in this learning build. Before a public production launch, add an HttpOnly refresh-cookie/session design, CSRF protections as appropriate, structured audit logging, backups, monitoring, stricter account recovery, and a security review. Do not put real customer/payment information into a demo deployment.

## Documentation

- `docs/SETUP_GUIDE.md`
- `docs/ROLES_AND_WORKFLOW.md`
- `docs/TESTING_AND_DEPLOYMENT.md`
- `backend/README.md`

## Official technology references

- [Mongoose 9 documentation](https://mongoosejs.com/docs/)
- [Mongoose 9 migration notes and Node.js requirement](https://mongoosejs.com/docs/migrating_to_9.html)
- [Express 5 API](https://expressjs.com/en/api.html)
- [React documentation](https://react.dev/)
- [Vite guide](https://vite.dev/guide/)
