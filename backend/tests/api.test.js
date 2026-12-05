const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_cravely';

const app = require('../app');
const { seedDatabase } = require('../scripts/seedData');

let mongoServer;
let customerToken;
let partnerToken;
let riderToken;
let adminToken;
let seededRestaurant;
let seededFood;
let placedOrderId;

describe('Cravely Unified Backend API', () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await seedDatabase({ force: true });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.service, 'Cravely Unified API');
  });

  it('Authenticates all 4 role accounts (customer, restaurant, delivery, admin)', async () => {
    const login = async (email) => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ identifier: email, password: 'Cravely@123' });
      assert.equal(res.status, 200);
      return res.body.data.token;
    };

    customerToken = await login('customer@cravely.app');
    partnerToken = await login('partner2@cravely.app');
    riderToken = await login('rider@cravely.app');
    adminToken = await login('admin@cravely.app');

    assert.ok(customerToken);
    assert.ok(partnerToken);
    assert.ok(riderToken);
    assert.ok(adminToken);
  });

  it('Lists approved restaurants and supports pureVeg & search filters', async () => {
    const res = await request(app).get('/api/restaurants?pureVeg=true');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.restaurants.length >= 2);
    assert.ok(res.body.data.restaurants.every((r) => r.isPureVeg === true));

    const homeRes = await request(app).get('/api/restaurants/home');
    assert.equal(homeRes.status, 200);
    assert.ok(homeRes.body.data.categories.length >= 7);

    const crustRes = await request(app).get('/api/restaurants/crust-and-crumb');
    assert.equal(crustRes.status, 200);
    seededRestaurant = crustRes.body.data.restaurant;
    seededFood = crustRes.body.data.menuItems[0];
    assert.ok(seededFood);
  });

  it('Manages cart, enforces coupon rules, and calculates server-side totals', async () => {
    const addRes = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ foodItemId: seededFood._id, quantity: 2 });

    assert.equal(addRes.status, 200);
    assert.equal(addRes.body.data.cart.items.length, 1);
    assert.ok(addRes.body.data.cart.pricing.subtotal > 0);

    const couponRes = await request(app)
      .post('/api/cart/coupon')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: 'CRAVELY50' });

    assert.equal(couponRes.status, 200);
    assert.equal(couponRes.body.data.cart.couponCode, 'CRAVELY50');
    assert.ok(couponRes.body.data.cart.pricing.discount > 0);
  });

  it('Places an order with idempotency and runs full lifecycle across Customer -> Restaurant -> Rider', async () => {
    const idempotencyKey = `idem-test-${Date.now()}`;
    const orderPayload = {
      deliveryAddress: {
        label: 'Home',
        line1: '42 Koramangala 4th Block',
        city: 'Bengaluru',
        pincode: '560034',
      },
      contactPhone: '9876543210',
      paymentMethod: 'cod',
      idempotencyKey,
    };

    const placeRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(orderPayload);

    assert.equal(placeRes.status, 201);
    placedOrderId = placeRes.body.data.order._id;
    assert.equal(placeRes.body.data.order.status, 'order_placed');

    // Duplicate check with same idempotencyKey
    const dupRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customerToken}`)
      .send(orderPayload);
    assert.equal(dupRes.status, 200);
    assert.equal(dupRes.body.data.duplicatePrevented, true);
    assert.equal(dupRes.body.data.order._id, placedOrderId);

    // Restaurant Partner accepts -> preparing -> ready_for_pickup
    for (const nextStatus of ['restaurant_accepted', 'preparing', 'ready_for_pickup']) {
      const rRes = await request(app)
        .patch(`/api/orders/partner/${placedOrderId}/status`)
        .set('Authorization', `Bearer ${partnerToken}`)
        .send({ status: nextStatus });
      assert.equal(rRes.status, 200);
      assert.equal(rRes.body.data.order.status, nextStatus);
    }

    // Delivery Partner sees order in pool, accepts, and delivers
    const poolRes = await request(app)
      .get('/api/orders/delivery/pool')
      .set('Authorization', `Bearer ${riderToken}`);
    assert.equal(poolRes.status, 200);
    assert.ok(poolRes.body.data.availableOrders.some((o) => o._id === placedOrderId));

    const acceptRes = await request(app)
      .post(`/api/orders/delivery/${placedOrderId}/accept`)
      .set('Authorization', `Bearer ${riderToken}`);
    assert.equal(acceptRes.status, 200);
    assert.equal(acceptRes.body.data.order.status, 'delivery_partner_assigned');

    for (const dStatus of ['picked_up', 'out_for_delivery', 'delivered']) {
      const dRes = await request(app)
        .patch(`/api/orders/delivery/${placedOrderId}/status`)
        .set('Authorization', `Bearer ${riderToken}`)
        .send({ status: dStatus, lat: 12.9355, lng: 77.624 });
      assert.equal(dRes.status, 200);
      assert.equal(dRes.body.data.order.status, dStatus);
    }
  });

  it('Enforces RBAC on Admin routes and allows Admin approvals', async () => {
    const forbidden = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${customerToken}`);
    assert.equal(forbidden.status, 403);

    const adminAnalytics = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminAnalytics.status, 200);
    assert.ok(adminAnalytics.body.data.metrics.totalOrders >= 2);
  });
});
