# Start here — GrocerFlow v3

This ZIP is a clean new project. Do not merge it over your old `GrocerFlow` folder. Extract it as a separate folder first, for example `D:\A_Workings\project\GrocerFlow_v3`.

## Before you run it

- Node.js 20.19+; Node 24.11.0 is suitable.
- A MongoDB Atlas cluster (or a local MongoDB replica set).
- A new database name: `grocerflow_platform`. Do not point it at an old Phase 1–6 database because this version uses a new schema.
- Two real email addresses and two different strong passwords for the primary super admins.
- A separate random JWT secret.

## Start backend (Terminal 1)

```powershell
cd D:\A_Workings\project\GrocerFlow_v3\backend
Copy-Item .env.example .env
notepad .env
npm install
npm run seed
npm run dev
```

Fill `backend/.env` before `npm run seed`. Replace every placeholder. The seed command makes two primary super-admin users and starter product records. It never prints the passwords.

## Start frontend (Terminal 2)

```powershell
cd D:\A_Workings\project\GrocerFlow_v3\frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open <http://localhost:5173>.

## First use

Sign in with one of the two primary super-admin emails/passwords you configured. Open **Operations → Team & access** to create additional admins, distributors, warehouse staff and support users.

- Primary super admins can create all staff roles except additional primary super admins.
- Regular admins can create distributors, warehouse staff and support users.
- Every staff account is forced to change its temporary password at first sign-in.
- Customers register themselves and are always assigned the `customer` role.

Read `README.md`, `docs/SETUP_GUIDE.md` and `QUALITY_REPORT.md` for full instructions, permissions and verification scope.
