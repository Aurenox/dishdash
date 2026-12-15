# DishDash

From kitchen to doorstep. DishDash is a food ordering app with a React storefront, an Express API, and MongoDB persistence.

- Browse 14 starter dishes across seven categories, search by name or description, and sort by price or name.
- Adjust quantities directly on dish cards or in the live order tray. The tray persists across reloads and becomes a bottom action on smaller screens.
- Review subtotals and delivery fees, enter an address, and place a demo order.
- Track orders from received to delivered. The customer history and kitchen queue refresh every eight seconds.
- Sign in with a kitchen account to advance orders through preparation and delivery.
- Manage the menu: add, edit, hide, show and delete dishes, including names, prices, categories, descriptions and image URLs.

## Run locally

Use Node.js 22 and a running MongoDB instance. A local MongoDB database or MongoDB Atlas works.

From the project root, start the API:

```powershell
cd server
npm install
Copy-Item .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Set `MONGODB_URI` and the generated `JWT_SECRET` in `server/.env`. For Atlas, use its driver connection string with the database name `dishdash` and allow access from the API host. Keep `CLIENT_URL=http://127.0.0.1:5174` for the local storefront.

```powershell
npm run dev
```

The API seeds 14 starter dishes if their slugs are missing and preserves existing menu entries, edits, and deleted-dish records in Atlas. Check [API health](http://127.0.0.1:4001/api/health).

In a second terminal, from the project root:

```powershell
cd client
npm ci
Copy-Item .env.example .env
npm run dev
```

Open the [local storefront](http://127.0.0.1:5174/). Create a customer account at checkout, select dishes, enter a delivery address with a six-digit PIN code, and place a demo order. [My orders](http://127.0.0.1:5174/orders) shows the saved order. Demo checkout makes no charge.

## Kitchen account

Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`. Use a password of at least 12 characters and at most 72 bytes. To promote an existing account, use its current password.

```powershell
cd server
npm run admin
```

Once the script reports success, remove those two provisioning variables. Sign out of any existing session and sign in with the kitchen credentials. Open **Kitchen** or visit `/kitchen`. Use the next action on each order in the four-column kitchen board to move it through **Received → Preparing → Out for delivery → Delivered**.

For a hosted account, run the same command with your local environment pointed at the Atlas database used on Render. You can also temporarily set the two provisioning variables in Render and deploy with the start command `npm run admin && npm start`. After the account is ready, restore `npm start`, remove the provisioning variables, and redeploy.

## Manage dishes

Sign in as a kitchen administrator and open **Manage menu** in the navigation, or visit [the local menu manager](http://127.0.0.1:5174/kitchen/menu).

- **Add dish:** enter the name, category, price in rupees, description, and optional image URL. Select whether it should be available, then save.
- **Edit:** update the dish details and save.
- **Hide / Show:** temporarily remove a dish from the public menu or make it available again.
- **Delete:** confirm removal. DishDash stores a deletion marker in MongoDB so deleted starter dishes are not recreated on restart. Existing order records are preserved.

All menu management API endpoints require an authenticated kitchen account. Public customers can only see and order available, non-deleted dishes. Changes are stored in MongoDB; refresh the customer storefront to see them.

## Updating from the previous ZIP

Stop the previous frontend and backend with Ctrl+C. Copy the existing working `server/.env` and `client/.env` into the new project (do not overwrite working secrets with `.env.example`). Start both services using the local setup commands above. The existing database is reused as long as `MONGODB_URI` is unchanged. No new npm dependencies are required for the menu manager. Never commit `.env` files.

## Deploy

| Service | Settings |
| --- | --- |
| MongoDB Atlas | Use a database named `dishdash` and allow access from the Render service. |
| Render API | Use `render.yaml` as a Blueprint or set root directory `server`, build command `npm install --no-audit --no-fund`, and start command `npm start`. Set `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL`. Check `/api/health`. |
| Vercel storefront | Import the repo with root directory `client`, framework Vite, and `VITE_API_URL` set to the Render base URL without `/api`. |

Set Render's `CLIENT_URL` to the exact Vercel production origin. Keep the MongoDB URI, signing secret, and kitchen password in the backend environment.

Sample food photography is sourced from Unsplash. If a menu photo fails to load, the storefront shows a category placeholder.
