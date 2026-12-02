# LumiWear Backend

This folder contains the real backend for the existing HTML/CSS/JavaScript frontend.

## Setup

1. Open a terminal in `backend`.
2. Run `npm install`.
3. Copy `.env.example` to `.env`.
4. Update `MONGO_URI`, `JWT_SECRET`, and the optional admin account values.
5. Start MongoDB locally or use a MongoDB Atlas connection string.
6. Run `npm run dev` during development or `npm start` in production.

The frontend API client points to `http://127.0.0.1:5001` by default. If you change the backend port, set `window.API_BASE_URL` before loading `js/api.js` or update `js/api.js`.

## API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/users`
- `DELETE /api/users/:id`
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/my-orders`
- `GET /api/orders/:id`
- `GET /api/orders/:id/tracking`
- `PATCH /api/orders/:id/status`
- `GET /api/admin/orders`
- `GET /api/admin/orders/:id`
- `PUT /api/admin/orders/:id/status`
- `PUT /api/admin/orders/:id/location`
- `GET /api/admin/statistics`
- `GET /api/admin/statistics/revenue-daily`
- `GET /api/admin/statistics/revenue-monthly`
- `GET /api/admin/statistics/top-products`
- `GET /api/admin/statistics/order-status`

Passwords are hashed with bcrypt before saving. The frontend stores only the JWT token and the current user after login.
