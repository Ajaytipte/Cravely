# Cravely Unified REST & Socket.IO API Reference

Base URL: `http://localhost:5000/api`

All protected endpoints expect `Authorization: Bearer <jwt_token>`.

## 1. Authentication (`/api/auth`)
- `POST /auth/register` — Register customer, restaurant owner (with `restaurantDetails`), or delivery partner (with `deliveryDetails`).
- `POST /auth/login` — Login using `identifier` (email or phone) and `password`.
- `POST /auth/otp/request` — Request 6-digit OTP for email/phone.
- `POST /auth/otp/verify` — Verify OTP and issue JWT.
- `POST /auth/forgot-password` — Generate password reset token.
- `POST /auth/reset-password` — Reset password using token.
- `POST /auth/google` — Google OAuth sign-in integration endpoint.
- `GET /auth/me` — Fetch authenticated user profile & wishlist.
- `PUT /auth/profile` — Update profile details / avatar (`multipart/form-data`).
- `POST /auth/wishlist` — Toggle restaurant or food item in wishlist.

## 2. Addresses (`/api/addresses`)
- `GET /addresses` — List customer addresses.
- `POST /addresses` — Create new delivery address.
- `PUT /addresses/:id` — Update address.
- `DELETE /addresses/:id` — Delete address.

## 3. Restaurants (`/api/restaurants`)
- `GET /restaurants/home` — Home feed (banners, categories, popular, top-rated, recommended dishes, coupons, recently ordered).
- `GET /restaurants` — Filterable & paginated directory (`search`, `cuisine`, `category`, `pureVeg`, `minRating`, `maxCost`, `sort`, `page`, `limit`).
- `GET /restaurants/:idOrSlug` — Restaurant details, menu items, reviews, active coupons.
- `GET /restaurants/partner/me` — Partner's restaurant profile.
- `PUT /restaurants/partner/me` — Create/update partner restaurant profile & logo/cover upload.
- `PATCH /restaurants/partner/toggle-open` — Open/close kitchen.
- `GET /restaurants/partner/analytics` — Daily/weekly/monthly revenue, 7-day trend, top dishes.

## 4. Food Items & Categories (`/api/foods`)
- `GET /foods/categories` — List active food categories.
- `GET /foods/search` — Search dishes across approved restaurants.
- `GET /foods/partner/menu` — Partner's full menu.
- `POST /foods/partner` — Add dish (`multipart/form-data`).
- `PUT /foods/partner/:id` — Update dish / toggle availability.
- `DELETE /foods/partner/:id` — Delete dish.

## 5. Cart (`/api/cart`)
- `GET /cart` — Get active cart with server-calculated pricing.
- `POST /cart/items` — Add item (returns `409 CART_RESTAURANT_CONFLICT` if adding from another restaurant unless `replaceCart: true`).
- `PATCH /cart/items/:itemId` — Update item quantity (`0` removes item).
- `POST /cart/coupon` — Apply or remove coupon code.
- `DELETE /cart` — Clear cart.

## 6. Orders (`/api/orders`)
- `POST /orders` — Place order with server-side pricing & `idempotencyKey`.
- `GET /orders/my` — Customer order history.
- `GET /orders/:id` — Order detail & live tracking state.
- `POST /orders/:id/cancel` — Cancel order before pickup (flags refund if already paid).
- `POST /orders/:id/reorder` — Re-populate cart from previous order.
- `GET /orders/partner/list` — Incoming & historical orders for restaurant partner.
- `PATCH /orders/partner/:id/status` — Transition `restaurant_accepted`, `preparing`, `ready_for_pickup`, or `rejected`.
- `GET /orders/delivery/pool` — Available `ready_for_pickup` orders & active deliveries for rider.
- `POST /orders/delivery/:id/accept` — Atomically claim a ready order.
- `PATCH /orders/delivery/:id/status` — Transition `picked_up`, `out_for_delivery`, `delivered`.

## 7. Payments (`/api/payments`)
- `POST /payments/razorpay/create-order` — Create Razorpay order (or verified test-mode order when keys omitted).
- `POST /payments/razorpay/verify` — Server-side HMAC-SHA256 payment verification.

## 8. Delivery Partner (`/api/delivery`)
- `GET /delivery/me` — Rider profile.
- `PUT /delivery/me` — Update vehicle/license & upload KYC docs (`aadhar`, `license`, `rc`).
- `PATCH /delivery/toggle-online` — Toggle rider online/offline status.
- `PATCH /delivery/location` — Update live GPS coordinates.
- `GET /delivery/earnings` — Daily, monthly, lifetime earnings & trip history.

## 9. Reviews, Coupons, Notifications, Support
- `GET /reviews/restaurant/:restaurantId` & `POST /reviews`
- `GET /coupons` & `/coupons/partner/me`
- `GET /notifications`, `PATCH /notifications/read-all`, `PATCH /notifications/:id/read`
- `GET /support/my`, `POST /support`

## 10. Super Admin (`/api/admin`)
- `GET /admin/analytics` — Platform metrics, 7-day sales chart, top restaurants.
- `GET /admin/customers` & `PATCH /admin/customers/:id/toggle-block`
- `GET /admin/restaurants` & `PATCH /admin/restaurants/:id` (approve/reject/commission)
- `GET /admin/delivery-partners` & `PATCH /admin/delivery-partners/:id` (approve/reject)
- `GET /admin/orders` & `PATCH /admin/orders/:id/refund`
- `GET|POST|PUT|DELETE /admin/categories`
- `GET|POST|PUT|DELETE /admin/coupons`
- `GET /admin/tickets` & `PATCH /admin/tickets/:id`
- `GET|PUT /admin/settings`

## Socket.IO Events
- Rooms: `user:<id>`, `restaurant:<id>`, `order:<id>`, `delivery:<id>`, `delivery:online`, `admins`
- Events emitted: `order:new`, `order:status_updated`, `order:rider_location`, `order:payment_updated`, `delivery:available_order`, `delivery:order_claimed`, `notification:new`
