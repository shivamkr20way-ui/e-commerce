# KartBazaar E-commerce App

## Setup

1. Use Node.js 20.19 or newer and MongoDB. Copy `.env.example` to `backend/.env` and set the values. `JWT_SECRET` should be a long, unique random value. For Gmail, use an app password and enable 2-Step Verification on the mailbox.
2. From `backend/`, run `npm install`, then `npm start` (or `npm run dev` during development).
3. Create an admin user by registering an account and changing its `role` to `admin` in a trusted MongoDB administration tool. Public registration always creates customer accounts. Customers use `/login` and `/register`; provisioned administrators use `/admin/login`.

Checkout uses MongoDB transactions, so MongoDB must run as a replica set (including a single-node replica set for local development).

## API

All responses are JSON. Send JWTs as `Authorization: Bearer <token>`.

- `POST /api/auth/register` — `{ "name", "email", "password" }`; emails a verification code.
- `POST /api/auth/login` — `{ "email", "password", "role" }` where role is `customer` or `admin`; emails a login code only when the account role matches.
- `POST /api/auth/verify-otp` — `{ "email", "otp" }`; verifies the code and returns a JWT.
- `GET /api/products` — optional `search`, `category`, `minPrice`, `maxPrice`, `page`, and `limit` query parameters.
- Admin: `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id`.
- Admin: `POST /api/products/import/fakestore` fetches products from Fake Store API into the database; new imported products start with 100 units of sample stock, and re-imports preserve their current stock.
- `POST /api/products/seed/fakestore` adds Fake Store products only when the catalog is empty; the home page calls it automatically when needed.
- Customer: `GET /api/cart`, `POST /api/cart/items` (`productId`, `quantity`), `PATCH /api/cart/items/:productId` (`quantity`), `DELETE /api/cart/items/:productId`.
- Customer: `POST /api/orders` places an order from the active cart; `GET /api/orders` returns the customer's history.
- Admin: `GET /api/orders/all` lists orders; `PATCH /api/orders/:id/status` updates `orderStatus` (`Pending`, `Processing`, `Shipped`, `Delivered`, or `Cancelled`).

The API uses `CLIENT_ORIGIN` as a comma-separated allow-list for browser CORS access. In non-production mode it also allows the default Vite origins, `http://localhost:5173` and `http://127.0.0.1:5173`. Set the exact deployed frontend origin in production; an empty production allow-list disables cross-origin browser access.

## Frontend

The React and Vite frontend in `frontend/` connects to the API. Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` if the API is not at `http://localhost:5000/api`.

Run `npm install` and `npm run dev` from `frontend/`, then open the Vite URL shown in the terminal. Configure the backend's `CLIENT_ORIGIN` to that exact origin (the default Vite URL is `http://localhost:5173`) to allow browser requests. Login and registration send a real OTP by email; public registration creates customer accounts. Admin accounts must be provisioned in MongoDB and use `/admin/login`.

After signing in as an admin, choose **Import Fake Store products** on the dashboard to fetch and add purchasable sample products to the catalog. Imports are idempotent by Fake Store product ID.
