# GrocerFlow v3 — build and verification notes

## Checks completed in the packaging environment

- Backend unit tests: **6 passed, 0 failed** (`npm test`).
- Backend JavaScript syntax check: **12 files passed** (`npm run check`).
- Frontend TypeScript/TSX syntax transpilation: **22 source files parsed with no syntax diagnostics**.
- Relative import checks: no missing relative imports found in backend or frontend source.
- JSON configuration validation: backend/frontend package manifests and Vite/TypeScript/Vercel JSON files parsed successfully.

## Checks not completed here

The project dependencies could not be fully installed in the packaging environment before the installation command timed out. Because of that, a complete frontend TypeScript type-check, Vite production build, live Express + MongoDB integration test, and deployment test were **not** completed here. Run the commands in `docs/TESTING_AND_DEPLOYMENT.md` on your Windows machine after installing dependencies.

## Required environment for integration tests

- A MongoDB Atlas cluster (recommended) or MongoDB replica set. Order placement and stock adjustment use transactions; a standalone MongoDB server will not support these operations unless configured as a replica set.
- `backend/.env` populated with a real MongoDB URI, a strong JWT secret, two unique primary-owner emails and two different strong primary-owner passwords.
- `frontend/.env` with the API base URL.

## Functional scope included

- Separate customer storefront/account and staff operations workspace.
- Two bootstrap primary super-admin accounts.
- Role-based staff provisioning, product catalogue, opening-stock and adjustment ledger, customer orders, distributor assignment and fulfilment status workflow.
- Customer registration, authentication, basket and demo order checkout.

## Deliberate limitations

No real card/UPI payment processing, automated refunds/returns, email/SMS/WhatsApp notifications, live courier integration, tax/GST invoice engine, product image upload, multi-warehouse routing or self-service email password recovery. Do not use this learning build to accept real payments or sensitive production customer data before a full security, legal and operational review.
