# Testing and deployment

## Local verification

Backend terminal (`backend/`):

```powershell
npm test
npm run check
npm audit
```

Frontend terminal (`frontend/`):

```powershell
npm run typecheck
npm run build
```

Then perform the customer → admin → warehouse → distributor order journey documented in `SETUP_GUIDE.md`.

## Deploy backend to Render

The root `render.yaml` is a blueprint template. Connect the GitHub repository to Render and create the web service from the blueprint. Set the secret environment variables in the Render dashboard:

- `MONGODB_URI`
- `JWT_SECRET`
- `SUPER_ADMIN_1_NAME`, `SUPER_ADMIN_1_EMAIL`, `SUPER_ADMIN_1_PASSWORD`
- `SUPER_ADMIN_2_NAME`, `SUPER_ADMIN_2_EMAIL`, `SUPER_ADMIN_2_PASSWORD`
- `CLIENT_URL` (your deployed Vercel frontend origin)

Set `NODE_ENV=production`. The service runs `npm start` in `backend/`. After deployment, run the one-time seed command in Render Shell: `npm run seed` (or run it locally with the same production environment, taking care not to expose secrets). Verify `/api/health` reports `database: connected`.

## Deploy frontend to Vercel

Import the repository into Vercel and set the project Root Directory to `frontend`. Set the environment variable `VITE_API_URL` to your Render API base URL, including `/api`, for example `https://your-api.onrender.com/api`. Build command: `npm run build`; output directory: `dist`. The included `vercel.json` provides SPA route fallback if deploying from the monorepo root; if Vercel's project Root Directory is `frontend`, add the SPA rewrite in that project as needed.

After adding the final Vercel domain, update the backend `CLIENT_URL` to that exact origin and redeploy the backend.

## Production-readiness cautions

- Checkout, stock adjustments and cancellation use MongoDB transactions. Use an Atlas cluster or replica set.
- The app does not collect payments. Integrate a PCI-compliant provider (such as a hosted checkout from a payment provider) before charging customers.
- Configure privacy/consent, tax and invoice logic, email/SMS notifications, fulfilment SLAs, returns/refunds and customer support workflows before real operations.
- Use secure secret storage on the hosting provider; never commit `.env` files.
- Add monitoring, database backups, alerts, log redaction and a security review before public production launch.
