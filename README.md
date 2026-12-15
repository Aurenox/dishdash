# DishDash

**From kitchen to doorstep.**

DishDash is a full-stack food ordering platform that allows customers to browse dishes, manage their cart, place orders and track delivery progress. A dedicated kitchen dashboard enables administrators to manage dishes, control menu availability and process customer orders.

## Features

### Customer

- Browse the food menu by category, search dishes and sort by name or price.
- Add or remove dishes and update quantities in a persistent cart.
- Register, sign in and place orders using a delivery address.
- View order history and track order status.
- Responsive interface for desktop and mobile devices.

### Administrator

- Access a protected kitchen dashboard.
- Add, edit, hide, show and delete dishes.
- Manage dish names, categories, descriptions, prices and image URLs.
- Search and filter menu items by availability.
- View customer orders and update their progress from receipt to delivery.
- Store menu changes, users and orders in MongoDB.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, JavaScript, CSS, Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |
| Validation | Zod |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas |

## Project Structure

```text
DishDash/
├── client/
│   ├── public/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── MenuManager.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   └── vercel.json
├── server/
│   ├── src/
│   │   ├── index.js
│   │   ├── models.js
│   │   ├── menu.js
│   │   └── admin.js
│   ├── .env.example
│   └── package.json
├── .gitignore
├── render.yaml
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 22.x and npm
- MongoDB Atlas account
- Git (for version control and deployment)

Open a terminal in the DishDash project root. The following local setup commands use Windows Command Prompt (CMD).

### 1. Set up MongoDB Atlas

1. Create or select a MongoDB Atlas cluster.
2. Under database access, create a database user with read/write permission for the application database.
3. Under network access, allow your development computer's public IP address.
4. Select the cluster's **Connect → Drivers** option and copy the connection string.
5. Set the database name in the URI to `dishdash`. Replace the username and password placeholders with your database credentials. URL-encode special characters in credentials when necessary.

Example URI format:

```text
mongodb+srv://<username>:<password>@<cluster-host>/dishdash?retryWrites=true&w=majority
```

A standard non-SRV `mongodb://` Atlas URI also works. Include `/dishdash` after the final host and before the query parameters, keeping the Atlas TLS, replica set and authentication settings intact.

The database is initialized by the backend; there is no need to manually insert starter dishes or create collections.

### 2. Configure and run the backend

```cmd
cd server
npm install
copy .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
notepad .env
```

Configure `server/.env` as follows:

```dotenv
PORT=4001
CLIENT_URL=http://127.0.0.1:5174
MONGODB_URI=YOUR_MONGODB_ATLAS_CONNECTION_STRING
JWT_SECRET=YOUR_GENERATED_JWT_SECRET
ADMIN_EMAIL=admin@dishdash.com
ADMIN_PASSWORD=REPLACE_WITH_YOUR_STRONG_PASSWORD
```

| Variable | Description |
| --- | --- |
| `PORT` | Backend port for local development. |
| `CLIENT_URL` | Allowed frontend origin for CORS. |
| `MONGODB_URI` | MongoDB connection string containing the database name. |
| `JWT_SECRET` | Private signing secret of at least 32 characters. Paste the generated value. |
| `ADMIN_EMAIL` | Email address used to provision the kitchen administrator. |
| `ADMIN_PASSWORD` | Your chosen administrator password, at least 12 characters and no more than 72 bytes. |

Save the file and start the backend:

```cmd
npm run dev
```

Expected output:

```text
DishDash API listening on port 4001
```

The API inserts 14 starter dishes whose slugs are not already present. Existing edits and deleted-dish records are preserved.

Check [API health](http://127.0.0.1:4001/api/health). A successful database ping returns:

```json
{"status":"ok"}
```

### 3. Configure and run the frontend

Open a second terminal in the project root:

```cmd
cd client
npm ci
copy .env.example .env
notepad .env
```

Set `client/.env`:

```dotenv
VITE_API_URL=http://127.0.0.1:4001
```

Save and run:

```cmd
npm run dev
```

Open [DishDash](http://127.0.0.1:5174) in your browser.

| Page | Local URL |
| --- | --- |
| Storefront | http://127.0.0.1:5174/ |
| Customer orders | http://127.0.0.1:5174/orders |
| Kitchen dashboard | http://127.0.0.1:5174/kitchen |
| Menu management | http://127.0.0.1:5174/kitchen/menu |
| API health | http://127.0.0.1:4001/api/health |

## Administrator Setup

DishDash does not have a hardcoded administrator account. Create one using the provisioning script.

### 1. Configure administrator credentials

In `server/.env`, set:

```dotenv
ADMIN_EMAIL=admin@dishdash.com
ADMIN_PASSWORD=REPLACE_WITH_YOUR_STRONG_PASSWORD
```

The email above is an example administrator username. You may choose another valid email. Replace the password placeholder with your own strong password before running the command. If the email already belongs to a customer account, use that account's existing password to promote it to the kitchen role.

### 2. Create the administrator

From the project root, open a separate terminal:

```cmd
cd server
npm run admin
```

Expected output:

```text
Kitchen account is ready.
```

The script creates a kitchen account or promotes an existing user after validating its password. Passwords are stored as bcrypt hashes, not plaintext. After successful provisioning, remove `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the environment file; they are not required to run the API.

### 3. Sign in as administrator

1. Open the DishDash storefront.
2. Click **Sign in** in the navigation bar.
3. Enter the email and password configured during administrator setup.
4. Select **Kitchen** to manage orders or **Manage menu** to manage dishes.

You can also visit `/kitchen` or `/kitchen/menu` directly. Sign out of any existing customer session before signing in as the administrator.

## Menu Management

Open [Manage menu](http://127.0.0.1:5174/kitchen/menu) after signing in as an administrator.

| Action | How to use |
| --- | --- |
| Add a dish | Click **Add dish**, enter the name, category, price in rupees, description and optional image URL. Set availability and save. |
| Edit a dish | Click **Edit** next to the dish, update its details and save. |
| Hide a dish | Click **Hide** to temporarily remove it from the customer menu. |
| Show a dish | Click **Show** to make a hidden dish available again. |
| Delete a dish | Click **Delete**, review the confirmation and confirm deletion. |
| Search and filter | Use the search field and availability filters to locate dishes. |

Dish updates are saved to MongoDB. Deleted dishes are marked as deleted so starter items do not reappear after a restart. Existing orders remain intact. Refresh the storefront to see menu changes.

## Order Management

Customers can browse the menu, add dishes to their cart, sign in or register, enter a delivery address and place a demo order. A six-digit PIN code is required at checkout.

Administrators can update each order through the kitchen dashboard:

```text
Received → Preparing → Out for delivery → Delivered
```

Use the next available action on an order to advance its status. Customer order history and the kitchen queue refresh automatically every eight seconds.

**Payment:** Checkout is a demonstration flow. No real payment gateway is integrated and no money is charged.

## Database Collections

| Collection | Purpose |
| --- | --- |
| `users` | Customer and kitchen accounts, password hashes and roles. |
| `dishes` | Menu items, prices, images, categories and availability. |
| `orders` | Ordered items, totals, delivery addresses and order status. |

To view data, open MongoDB Atlas, browse the cluster's collections and select the `dishdash` database. Use the application interface for menu and order changes rather than directly editing database records.

## Deployment

Deploy the backend to Render, the frontend to Vercel and use MongoDB Atlas as the shared database. Push the project to a Git repository before deploying. Do not commit environment files containing secrets.

### 1. Prepare MongoDB Atlas

- Use the Atlas connection string with the `dishdash` database name.
- Allow network access from the Render backend. Prefer the service's applicable outbound IP addresses or another appropriately restricted network configuration.
- Use a dedicated database user with the minimum required permissions.

### 2. Deploy the backend to Render

Create a new Node.js web service in Render and connect the Git repository. The included `render.yaml` can also be used to deploy the backend as a Blueprint.

Use these settings for manual deployment:

| Setting | Value |
| --- | --- |
| Root directory | `server` |
| Runtime | Node.js |
| Node version | `22.x` (the Blueprint pins `22.22.0`) |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check path | `/api/health` |

Configure the environment variables in Render:

```dotenv
NODE_ENV=production
MONGODB_URI=YOUR_MONGODB_ATLAS_CONNECTION_STRING
JWT_SECRET=YOUR_GENERATED_JWT_SECRET
CLIENT_URL=https://YOUR_FRONTEND.vercel.app
```

Use your actual Vercel production URL for `CLIENT_URL` once available. Render supplies the service port; do not force the local port in production.

Deploy the API and copy the public Render service URL. Verify that `<RENDER_URL>/api/health` returns `{"status":"ok"}`.

### 3. Deploy the frontend to Vercel

Create a new Vercel project and import the same Git repository.

| Setting | Value |
| --- | --- |
| Framework preset | Vite |
| Root directory | `client` |
| Build command | `npm run build` |
| Output directory | `dist` |

Add this environment variable:

```dotenv
VITE_API_URL=https://YOUR_BACKEND.onrender.com
```

Use the actual Render service URL without a trailing `/api` path. Deploy the frontend and copy its production URL.

Return to Render and update `CLIENT_URL` to the exact Vercel production origin, without a path. Apply the environment change and redeploy as needed. If you change `VITE_API_URL`, rebuild and redeploy the frontend.

### 4. Create the hosted administrator

The simplest method is to provision the account from your development computer using the same Atlas database as the hosted backend.

1. Set your local `server/.env` file's `MONGODB_URI` to the hosted database connection string.
2. Ensure Atlas allows your computer's public IP address.
3. Add your chosen `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
4. From the project root, run:

```cmd
cd server
npm run admin
```

Once provisioning succeeds, remove the temporary administrator environment variables and sign in on the deployed website.

Alternatively, to provision directly through Render without using a shell, temporarily add `ADMIN_EMAIL` and `ADMIN_PASSWORD` to the backend service environment and change its start command to:

```sh
npm run admin && npm start
```

Deploy once and confirm `Kitchen account is ready.` in the logs. Restore the normal `npm start` command, remove the two administrator provisioning variables and redeploy. If you use a Blueprint, keep its normal start command consistent with the final service configuration.

## API Overview

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | `/api/health` | Public |
| GET | `/api/menu` | Public |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/orders` | Signed-in user |
| POST | `/api/orders` | Signed-in user |
| GET | `/api/kitchen/orders` | Kitchen administrator |
| PATCH | `/api/kitchen/orders/:id` | Kitchen administrator |
| GET | `/api/kitchen/menu` | Kitchen administrator |
| POST | `/api/kitchen/menu` | Kitchen administrator |
| PATCH | `/api/kitchen/menu/:id` | Kitchen administrator |
| DELETE | `/api/kitchen/menu/:id` | Kitchen administrator |

## Troubleshooting

| Problem | Solution |
| --- | --- |
| `ZodError` for environment variables | Ensure `server/.env` exists and contains `MONGODB_URI`, `JWT_SECRET` and `CLIENT_URL`. Restart the server. |
| MongoDB database not visible | Confirm that the URI includes `/dishdash`, Atlas allows the connection and the API starts successfully. Refresh the cluster's collections. |
| Port 5174 already in use | Stop the existing Vite server with `Ctrl+C`, or identify its PID with `netstat -ano \| findstr :5174` and terminate the correct process. |
| `EBADENGINE` warning | Use Node.js 22.x, the version specified by the project. |
| Admin controls not visible | Run `npm run admin` with the correct database and credentials, then sign out and sign in again. |
| Hosted frontend cannot reach the API | Check `VITE_API_URL`, Render's `CLIENT_URL`, API health and Atlas network access. |

## Security Notes

- Keep MongoDB credentials, JWT secrets and administrator passwords private.
- Commit `.env.example` files only; never commit `.env` files.
- Rotate credentials if they are accidentally exposed.
- Review npm audit results and test dependency updates before production deployment.
- Menu management endpoints enforce the kitchen role on the server.

## Credits

Sample food photography is sourced from Unsplash. A category placeholder is displayed when an image cannot be loaded.
