# Kannikaa Boutique – Full-Stack Website

Categories, products (up to 10 images, sizes, price, optional offer, stock), image-only carousel, cart, wishlist, checkout with manual UPI QR payment, order tracking, returns/exchanges, an "Exclusive Kannikaa" homepage section, legal pages, admin panel and customer website, all connected through one REST API. UI uses the logo colours (blue, purple, pink, yellow, green).

Three separate apps in one folder:

| Folder    | What it is                                  | Default URL             |
|-----------|---------------------------------------------|-------------------------|
| `client/` | Customer website (React + Vite)             | http://localhost:5173   |
| `admin/`  | Admin panel (React + Vite)                  | http://localhost:5174   |
| `server/` | REST API (Node, Express, MongoDB, JWT)      | http://localhost:5000   |

## Prerequisites
- Node.js 18 or newer
- A MongoDB database (free MongoDB Atlas cluster, or local MongoDB)

## 1. Backend setup (`server/`)
```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Edit `server/.env`:
```
PORT=5000
MONGO_URI=<your MongoDB connection string>
JWT_SECRET=<long random string>
CLIENT_URL=http://localhost:5173
ADMIN_URL=http://localhost:5174
ADMIN_NAME=Boutique Admin
ADMIN_EMAIL=<your admin email>
ADMIN_PASSWORD=<your admin password, min 8 chars>
```
Generate a secret: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

Create the admin account (public registration can only create normal users):
```bash
npm run seed:admin
```
Start the API:
```bash
npm run dev      # auto-reload (nodemon)
# or
npm start
```
Check: http://localhost:5000/api/health → `{"status":"ok"}`

## 2. Admin panel setup (`admin/`)
```bash
cd admin
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm run dev                 # http://localhost:5174
```
Log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you seeded. Go to **Carousel** to upload or delete images.

## 3. User website setup (`client/`)
```bash
cd client
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm run dev                 # http://localhost:5173
```
Images uploaded in the admin panel appear automatically in the home page carousel; categories and products appear in Collections, Shop and the home page.

Run all three in separate terminals. Production builds: `npm run build` in `client/` and `admin/`.

## First-time workflow (admin panel)
1. **Carousel** – upload banner images (only one field: the image).
2. **Categories** – add categories (name, optional description, image).
3. **Products** – add products: name, category, price, optional offer price, sizes, colours, fabric, description, up to **10 images** (first = cover), in-stock / featured flags.
4. Open the customer website: Home, Collections (categories), Shop (search / filter / sort / offers) and Product page (gallery, sizes, price, offer, WhatsApp enquiry).

## API reference
| Method | Endpoint                 | Access        | Notes |
|--------|--------------------------|---------------|-------|
| POST   | `/api/auth/register`     | Public        | Always creates role `user` (role in body is ignored) |
| POST   | `/api/auth/login`        | Public        | Returns `{ token, user }` |
| POST   | `/api/auth/admin-login`  | Public        | Same, but only succeeds for admin accounts |
| GET    | `/api/auth/me`           | Logged in     | Current user |
| POST   | `/api/auth/logout`       | Logged in     | Stateless; client deletes the token |
| GET    | `/api/carousel`          | Public        | List images |
| POST   | `/api/carousel`          | Admin only    | `multipart/form-data`, single field `image` |
| DELETE | `/api/carousel/:id`      | Admin only    | Deletes DB record and the file on disk |
| GET    | `/api/categories`        | Public        | Includes `productCount` |
| POST   | `/api/categories`        | Admin only    | multipart: `name`, `description`, `image` |
| PUT    | `/api/categories/:id`    | Admin only    | Same fields; a new `image` replaces the old file |
| DELETE | `/api/categories/:id`    | Admin only    | Blocked (409) while products use the category |
| GET    | `/api/products`          | Public        | Query: `category` (id or slug), `search`, `featured`, `offer`, `minPrice`, `maxPrice`, `sort` (`newest`/`price_asc`/`price_desc`), `page`, `limit` |
| GET    | `/api/products/:id`      | Public        | Product with populated category |
| POST   | `/api/products`          | Admin only    | multipart: `name`, `category`, `price`, `offerPrice` (optional), `sizes` (JSON array), `colors` (JSON array), `fabric`, `description`, `inStock`, `featured`, `images` (1–10 files) |
| PUT    | `/api/products/:id`      | Admin only    | Same fields + `keepImages` (JSON array of existing paths to keep); new `images` are appended (max 10 total); empty `offerPrice` removes the offer |
| DELETE | `/api/products/:id`      | Admin only    | Deletes the product and all its image files |

Uploads: JPG/PNG/WEBP, max 5 MB each, stored in `server/uploads/carousel/`, `categories/` and `products/` and served at `/uploads/carousel/<file>`.

## E-commerce features (added)

### Customer website
Register / login / logout, **My Account** (`/account`: overview, profile + change password, addresses, orders, wishlist, payment details, returns & exchanges), cart (`/cart`), checkout (`/checkout`), order tracking timeline (`/account/orders/:id`), legal pages (`/refund-policy`, `/terms-and-conditions`, `/privacy-policy`, linked in the footer) and the **Exclusive Kannikaa** section on the home page (below Shop by Category).

### Admin panel
Dashboard order stats, **Orders** (search + filters, status updates, dispatch details), **Payments** (verification queue), **Returns**, **Exclusive Kannikaa**, **UPI QR Settings**, plus a **Stock quantity** field on products (leave empty = quantity not tracked).

### Manual UPI payment flow
1. Admin: *UPI QR Settings* → upload QR, enter UPI ID + instructions, tick *Enable* → Save.
2. Customer: Checkout → scans QR → pays the shown amount → uploads the payment screenshot → *Place Order*.
3. The order is created as **Payment Verification Pending**. The amount is always recalculated on the server from the database cart.
4. Admin: *Payments* → *Review* → compares the screenshot → **Approve** (payment `VERIFIED`, order moves to *Payment Verified*) or **Reject** with a reason (customer sees it and can upload a new screenshot).
5. Admin moves the order through Processing → Packed → Dispatched (courier + tracking number needed) → Out for Delivery → Delivered. Customers see every step and the courier details in *My Orders*.

Refunds are done manually by UPI; afterwards set the order to **Refunded**.

### New API endpoints
| Area | Endpoints |
|------|-----------|
| Users | `GET/PUT /api/users/profile`, `PUT /api/users/change-password` |
| Addresses | `GET/POST /api/addresses`, `PUT/DELETE /api/addresses/:id`, `PATCH /api/addresses/:id/default` |
| Cart | `GET/DELETE /api/cart`, `POST /api/cart/items`, `PUT/DELETE /api/cart/items/:itemId` |
| Wishlist | `GET /api/wishlist`, `POST/DELETE /api/wishlist/:productId`, `POST /api/wishlist/:productId/move-to-cart` |
| Orders (customer) | `POST /api/orders` (multipart), `GET /api/orders`, `GET /api/orders/:id`, `GET /api/orders/:id/payment-screenshot`, `POST /api/orders/:id/payment-proof` |
| Payments | `GET /api/payments/qr` (public, active QR only), `GET /api/payments/my` |
| Returns (customer) | `GET /api/returns/options`, `GET/POST /api/returns`, `GET /api/returns/:id/images/:filename` |
| Admin orders | `GET /api/admin/orders`, `GET /api/admin/orders/stats`, `GET /api/admin/orders/:id`, `PATCH /api/admin/orders/:id/status`, `GET /api/admin/orders/:id/payment-screenshot` |
| Admin payments | `GET /api/admin/payments`, `POST /api/admin/payments/:id/approve`, `POST /api/admin/payments/:id/reject`, `GET /api/admin/payments/:id/screenshot` |
| Admin dispatch | `PATCH /api/admin/dispatch/:id` |
| Admin returns | `GET /api/admin/returns`, `GET/PATCH /api/admin/returns/:id`, `GET /api/admin/returns/:id/images/:filename` |
| Admin QR settings | `GET/PUT /api/admin/qr-settings` (multipart `qrImage`) |
| Exclusive section | `GET /api/exclusive-section` (public, only when enabled), `GET /api/exclusive-section/admin`, `PUT /api/exclusive-section` (admin, multipart `image`) |

### New environment variables (all optional, in `server/.env`)
`SHIPPING_CHARGE` (default 70) and `FREE_SHIPPING_ABOVE` (default 1999; shipping is free when the subtotal is *above* this).

### Tests
`cd server && npm test` runs the business-rule tests (pricing, shipping, status transitions, validation, serializers). They need no database.

### Private files
Payment screenshots and return photos are stored in `server/private-uploads/` (never served statically, never committed). They are only reachable through authenticated endpoints (owner or admin). Back this folder up together with your database.

## Security notes
- Passwords hashed with bcryptjs (cost 12); `password` is never returned by queries.
- The user's role is always read from the database, never from the request or token.
- Carousel upload/delete run `protect` + `adminOnly` **before** Multer, so unauthorised requests never write files.
- Uploads are checked by MIME type **and** file signature (real JPG/PNG/WEBP); payment/return files are private (see above).
- Login/register/change-password are rate limited; users can only read their own orders, carts and addresses; admin routes sit behind `protect` + `adminOnly` before any upload is written.
- Uploaded filenames are randomised and the extension comes from the validated MIME type.
- CORS only allows `CLIENT_URL` and `ADMIN_URL`; Helmet headers enabled; centralised error handler.
- Never commit `server/.env`. Use a strong `JWT_SECRET` and change the seeded admin password for production.

## Customising
- Boutique details (address, phone, WhatsApp, email, social links): `client/src/config/siteConfig.js`
- Logo: replace `client/src/assets/logo.png` and `admin/src/assets/logo.png` (and `public/favicon.png`)
- Other images: add to `client/src/assets/{hero,products,categories,banners}/` and import where needed
- Colours: CSS variables at the top of `client/src/index.css` and `admin/src/index.css` (logo palette)
- Currency is INR (₹); change it in `src/utils/price.js` in both apps

## Troubleshooting
- **CORS error** – make sure `CLIENT_URL` / `ADMIN_URL` in `server/.env` match the exact URLs in your browser, then restart the server.
- **Images not showing** – `VITE_API_URL` must end with `/api`; images are loaded from the same host without `/api`.
- **"Not authorized"** in admin – seed the admin user first (`npm run seed:admin`).
- **MongoDB connection fails** – whitelist your IP in Atlas and double-check `MONGO_URI`.
