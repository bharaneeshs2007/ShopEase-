# ShopEase — Full-Stack MERN E-Commerce Platform

ShopEase is a complete, production-structured e-commerce web application built with **MongoDB, Express.js, React (Vite), and Node.js** using JavaScript throughout.

All users, categories, products, product reviews, shopping carts, wishlists, and orders are persisted in **MongoDB** via Mongoose schemas (no `localStorage` replacement for database storage).

---

## Features

### Storefront (React + Vite + Tailwind CSS)
- **Modern Responsive Design**: Clean white storefront with mobile drawer navigation, loading skeletons, and toast notifications.
- **Discovery & Filtering**: Live search bar with instant product suggestions, category navigation, price range filters, minimum rating filter, sale/in-stock toggles, sorting, and pagination.
- **Product Details**: Image gallery, discount savings badge, live stock indicator, specifications table, customer reviews + authenticated review submission, and related products.
- **MongoDB-Synced Cart & Wishlist**: Slide-over cart drawer, full cart page with free-shipping progress bar, quantity steppers, and one-click Move-to-Cart from wishlist.
- **Checkout & Orders**: Saved shipping address book, **Cash on Delivery (COD)**, and clearly labelled **Demo Card / Demo UPI Payment** options (explicitly marked as simulated demo transactions—no real card processing). Full order history and step-by-step order tracking timeline.
- **User Account**: JWT authentication with bcrypt password hashing, profile management, saved shipping addresses, and password updates.

### Admin Dashboard (`/admin`)
- **Store Analytics**: Revenue totals, order status breakdown, customer counts, recent orders, and low-stock alerts.
- **Product Management**: Add, edit, delete products, build specifications, set prices/discounts, and upload multiple product images (`multipart/form-data` via Multer) or paste external URLs.
- **Category Management**: Create, edit, and delete categories with image upload support.
- **Order Management**: Search/filter orders and update fulfillment status (`Pending` → `Confirmed` → `Processing` → `Shipped` → `Delivered` / `Cancelled`) with automatic inventory restoration on cancellation.
- **User Management**: View users, toggle active status, and promote/demote roles safely.

---

## Project Structure

```text
Shoppinggg/
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── src/
│   │   ├── app.js                 # Express app, security, static /uploads, routes
│   │   ├── server.js              # DB startup and HTTP server entry
│   │   ├── config/                # env.js & db.js
│   │   ├── controllers/           # auth, categories, products, cart, wishlist, orders, admin
│   │   ├── middleware/            # JWT auth, role guard, Multer uploads, validation, errors
│   │   ├── models/                # User, Category, Product, Cart, Wishlist, Order
│   │   ├── routes/                # REST API route definitions
│   │   ├── scripts/               # createAdmin.js (secure first-admin CLI setup)
│   │   ├── seed/                  # seedData.js + SVG studio media generator
│   │   └── utils/                 # asyncHandler, slugify, orderCalculator
│   ├── tests/
│   │   └── api.test.js            # Automated end-to-end API integration tests
│   └── uploads/                   # Uploaded & seeded product/category images
├── frontend/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js             # Vite + Tailwind + dev proxy for /api and /uploads
│   └── src/
│       ├── api/                   # Axios client & API service functions
│       ├── components/            # Navbar, Footer, Logo, ProductCard, CartDrawer, Guards
│       ├── context/               # AuthContext & StoreContext
│       ├── pages/                 # Storefront, Checkout, Profile, Orders & Admin pages
│       └── utils/                 # Formatters & asset URL helpers
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node v26)
- **npm** v9+
- **MongoDB** (either **Local MongoDB Community Server** running on `127.0.0.1:27017` OR a free **MongoDB Atlas** cluster)
- **Visual Studio Code** (recommended with split terminals for backend and frontend)

---

## Installation & Setup in Visual Studio Code

1. **Open the workspace folder** (`Shoppinggg`) in Visual Studio Code.

2. **Install Backend Dependencies**:
   ```bash
   cd backend
   npm install
   ```

3. **Install Frontend Dependencies**:
   ```bash
   cd frontend
   npm install
   ```

4. **Configure Environment Variables**:
   - Copy `backend/.env.example` to `backend/.env` and set your `MONGODB_URI` and a strong random `JWT_SECRET` (at least 32 characters).
   - Copy `frontend/.env.example` to `frontend/.env` (the default `http://localhost:5000` values work out of the box locally).

---

## Configuring MongoDB (Local vs. MongoDB Atlas)

### Option A: Local MongoDB
1. Ensure MongoDB Server is running locally on port `27017`.
   - On Windows (if installed as a service), verify it is started or start `mongod.exe`.
2. In `backend/.env`, set:
   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/shopease
   ```

### Option B: MongoDB Atlas (Cloud)
1. Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Under **Database Access**, create a database user and password.
3. Under **Network Access**, allow your IP address (or `0.0.0.0/0` for development).
4. Copy the connection string (`Drivers` -> `Node.js`) into `backend/.env`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/shopease?retryWrites=true&w=majority
   ```

---

## Seed Sample Catalog Data

Populate the database with 8 categories and 110 realistic products (including laptops, smartphones, audio, electronics, fashion, home, beauty, and fitness items):

```bash
cd backend
npm run seed
```

To reset and re-seed categories and products cleanly:

```bash
npm run seed -- --reset
```

---

## Create the First Admin Account Securely

Public registration (`POST /api/auth/register`) **always** creates a `customer` account and ignores any client-supplied `role` field.

To create your first admin account securely from the terminal:

```bash
cd backend
npm run create-admin
```

Follow the interactive prompts for **Admin Full Name**, **Admin Email**, and **Admin Password** (minimum 8 characters; input is masked).

You can also pass environment variables or CLI flags for automated setup:

```bash
node src/scripts/createAdmin.js --name "Store Admin" --email "admin@example.com" --password "YourStrongPassword!"
```

---

## Running Backend & Frontend in VS Code

Open **two terminals** in VS Code (`Terminal` → `New Terminal` → `Split Terminal`):

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend App (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Testing All Features

1. **Automated API Integration Tests** (requires local MongoDB running on port `27017` or `TEST_MONGODB_URI`):
   ```bash
   cd backend
   npm test
   ```
2. **Frontend Production Build Check**:
   ```bash
   cd frontend
   npm run build
   ```
3. **Manual End-to-End Flow**:
   - Browse `/`, click categories, filter by price/rating/search on `/shop`.
   - Register a customer account at `/register`.
   - Open a product, add to wishlist, add to cart, adjust quantities in `/cart` or Cart Drawer, refresh the page to confirm MongoDB persistence.
   - Checkout at `/checkout` using **Cash on Delivery** and **Demo Card Payment** (verify Demo Mode notice & order status in `/orders`).
   - Sign in with your admin account, visit `/admin`, create/edit a product with an uploaded image file, update an order's status to `Shipped` / `Delivered`, and verify the customer order timeline updates.

---

## Deploying to Vercel (Frontend + Backend Serverless)

The repository is pre-configured for single-project **Vercel** deployment via `vercel.json`, `api/index.js`, and `scripts/vercel-build.mjs`.

1. **Configure MongoDB Atlas Network Access**:
   - In MongoDB Atlas → **Network Access** → **Add IP Address** → select **Allow Access from Anywhere (`0.0.0.0/0`)** so both local development and Vercel's dynamic serverless IPs can connect.
   - Ensure your connection string includes the database name (`/shopease`), e.g.:
     ```env
     MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/shopease?retryWrites=true&w=majority
     ```

2. **Deploy on Vercel**:
   - Import the root `Shoppinggg` repository in Vercel (Framework Preset: **Other** or auto-detected via `vercel.json`).
   - Add the following **Environment Variables** in Vercel Project Settings:
     - `MONGODB_URI`: your MongoDB Atlas connection string (with `/shopease`)
     - `JWT_SECRET`: a strong random 32+ character secret
     - `NODE_ENV`: `production`
     - *(Do not set `VITE_API_URL` or `VITE_ASSET_URL` unless deploying backend separately—the frontend automatically uses same-origin `/api` and `/uploads`.)*
   - Deploy! On the first request to an empty database, the backend automatically seeds the 8 categories and 150 products, or you can run `npm run seed` locally against your Atlas URI.

---

## Core REST API Endpoints

| Domain | Endpoints |
| --- | --- |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/profile`, `PUT /api/auth/password`, `POST/PUT/DELETE /api/auth/addresses` |
| **Categories** | `GET /api/categories`, `GET /api/categories/:idOrSlug`, `POST/PUT/DELETE /api/categories` (Admin) |
| **Products** | `GET /api/products`, `GET /api/products/:idOrSlug`, `POST /api/products/:id/reviews`, `POST/PUT/DELETE /api/products` (Admin) |
| **Cart** | `GET /api/cart`, `POST /api/cart`, `PUT /api/cart/:productId`, `DELETE /api/cart/:productId`, `DELETE /api/cart` |
| **Wishlist** | `GET /api/wishlist`, `POST /api/wishlist`, `POST /api/wishlist/toggle`, `POST /api/wishlist/:productId/move-to-cart`, `DELETE /api/wishlist/:productId` |
| **Orders** | `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/:id`, `PUT /api/orders/:id/cancel` |
| **Admin** | `GET /api/admin/stats`, `GET /api/admin/products`, `POST /api/admin/upload`, `GET /api/admin/orders`, `PUT /api/admin/orders/:id/status`, `GET/PUT/DELETE /api/admin/users` |
