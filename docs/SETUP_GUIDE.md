# GrocerFlow setup guide (Windows + VS Code)

## A. Understand the three secrets

1. **MongoDB database-user password**: created in Atlas under Security → Database Access. It is embedded in `MONGODB_URI`. It is not your Atlas website password.
2. **Primary super-admin password 1 and 2**: chosen by you and configured as `SUPER_ADMIN_1_PASSWORD` and `SUPER_ADMIN_2_PASSWORD`. They are used to sign in to the GrocerFlow application. The seed script hashes them before storing them in MongoDB.
3. **JWT secret**: a separate random server secret used to sign access tokens. It is not a user password.

Generate a random string in PowerShell:

```powershell
node -e "console.log(require('node:crypto').randomBytes(64).toString('hex'))"
```

Run it separately for the JWT secret and each owner password. Save them in a password manager. Never paste `backend/.env` into chat or commit it.

## B. Create MongoDB Atlas database access

1. Sign in to MongoDB Atlas and open the GrocerFlow project.
2. Create a free or paid Atlas cluster.
3. Open Security → Database Access → Add New Database User.
4. Use Password authentication. Create a dedicated database username and a strong password.
5. Grant the user read/write access to the GrocerFlow database (or the project-level role appropriate for this demo).
6. Open Security → Network Access → Add IP Address → Add Current IP Address.
7. Use Connect → Drivers → Node.js and copy the connection string.
8. Replace the username/password placeholders and put `/grocerflow_platform` before the query string (this is a new database name, to keep your older Phase 1–6 data separate). URL-encode special characters if using a password that contains them.

For a local development environment, prefer a MongoDB Atlas URI. Checkout and stock-adjustment operations use transactions; a standalone local `mongod` instance does not support transactions unless configured as a replica set.

## C. Configure backend environment

From the project root:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
notepad .\backend\.env
```

Set these fields:

- `MONGODB_URI`: Atlas connection string.
- `JWT_SECRET`: random 64+ character secret.
- `CLIENT_URL`: `http://localhost:5173` locally.
- `SUPER_ADMIN_1_NAME`, `SUPER_ADMIN_1_EMAIL`, `SUPER_ADMIN_1_PASSWORD`.
- `SUPER_ADMIN_2_NAME`, `SUPER_ADMIN_2_EMAIL`, `SUPER_ADMIN_2_PASSWORD`.

Use two different valid email addresses and different passwords. The two owner emails must be unique. Do not use `atlasadmin@admin` or any placeholder email; browser email fields require valid email addresses.

## D. Install, seed and run backend

```powershell
cd .\backend
npm install
npm run seed
npm run dev
```

Expected log includes `GrocerFlow API listening on http://localhost:5000`. The seed script prints the two configured super-admin emails and how many starter products it imported. It does not print passwords.

Check the API from a second terminal:

```powershell
Invoke-RestMethod http://localhost:5000/api/health
```

Expected JSON includes `status: ok` and `database: connected`.

## E. Install and run frontend

Open a second terminal:

```powershell
cd ..\frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

## F. First login and staff provisioning

- Sign in with `SUPER_ADMIN_1_EMAIL` and `SUPER_ADMIN_1_PASSWORD`.
- Repeat with owner 2 credentials to confirm the second owner works.
- Go to Operations → Team & access.
- Add an admin, distributor, warehouse user or support user. Admins may add only distributors, warehouse and support staff.
- Enter a temporary password of 12+ characters. Share it privately with the team member.
- Staff sign in at `/login`, then are required to change the temporary password before using the workspace.

Public registration at `/register` always creates a customer account. It does not accept a role field.

## G. Customer test journey

1. Open the storefront and register a customer.
2. Add several products to the basket.
3. Open the basket and continue to checkout.
4. Enter a delivery address and place the order.
5. Verify the order appears in `/account` and stock decreases in Operations → Inventory.
6. As super admin/admin, confirm the order and assign a distributor.
7. As warehouse user, move it through packing and ready for dispatch.
8. As that assigned distributor, move it to out for delivery and delivered.
9. Verify the customer sees the updated status timeline.

## H. Common issues

- `Unable to connect`: check the backend terminal, `backend/.env`, Atlas Network Access and the database-user credentials.
- `database: disconnected`: check the URI and ensure the Atlas cluster is active.
- `Email or password is incorrect`: sign in using one of the two `SUPER_ADMIN_*` email/password pairs, then run `npm run seed` again after correcting backend `.env` if necessary. The seed uses exact email matches and hashes passwords; it does not use the Atlas database password.
- `PASSWORD_CHANGE_REQUIRED`: staff account has a temporary password. Complete `/change-password`.
- Transaction not supported: use Atlas or a MongoDB replica set.
- CORS: set `CLIENT_URL` to the exact frontend origin; multiple origins can be comma-separated, then restart the backend.
- Frontend API base: `frontend/.env` must point `VITE_API_URL` to `http://localhost:5000/api` locally.
