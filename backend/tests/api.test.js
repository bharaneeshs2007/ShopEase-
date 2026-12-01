import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import env from '../src/config/env.js';

if (!env.jwtSecret) {
  env.jwtSecret = 'test-jwt-secret-key-for-automated-integration-suite-32chars';
}

import { connectDB, disconnectDB } from '../src/config/db.js';
import app from '../src/app.js';
import User from '../src/models/User.js';
import Category from '../src/models/Category.js';
import Product from '../src/models/Product.js';
import Cart from '../src/models/Cart.js';
import Wishlist from '../src/models/Wishlist.js';
import Order from '../src/models/Order.js';
import { seedDatabase } from '../src/seed/seedData.js';

const TEST_MONGO_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/shopease_test';

let server;
let baseUrl;
let customerToken;
let customerId;
let adminToken;
let seededProduct;
let seededCategory;
let createdProductId;
let createdOrderId;
let uploadedFilePath;

async function api(routePath, { method = 'GET', body, token, isFormData = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isFormData && body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${routePath}`, {
    method,
    headers,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });
  const data = await res.json();
  return { status: res.status, data };
}

describe('ShopEase E-Commerce Full API Integration Tests', () => {
  before(async () => {
    await connectDB(TEST_MONGO_URI);
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Cart.deleteMany({}),
      Wishlist.deleteMany({}),
      Order.deleteMany({}),
    ]);

    await seedDatabase({ reset: true });

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}/api`;
  });

  after(async () => {
    if (uploadedFilePath && fs.existsSync(uploadedFilePath)) {
      fs.unlinkSync(uploadedFilePath);
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.connection.dropDatabase();
    await disconnectDB();
  });

  it('GET /api/health reports connected database', async () => {
    const { status, data } = await api('/health');
    assert.equal(status, 200);
    assert.equal(data.success, true);
    assert.equal(data.database, 'connected');
  });

  it('GET /api/categories and /api/products return seeded catalog', async () => {
    const catRes = await api('/categories');
    assert.equal(catRes.status, 200);
    assert.equal(catRes.data.categories.length, 8);
    seededCategory = catRes.data.categories[0];

    const prodRes = await api('/products?limit=48');
    assert.equal(prodRes.status, 200);
    assert.equal(prodRes.data.products.length, 48);
    assert.ok(prodRes.data.pagination.total >= 100);
    assert.ok(
      prodRes.data.products.every((p) => p.images?.[0]?.url?.endsWith('.webp')),
      'All seeded storefront products should use real .webp photos, not SVG illustrations'
    );
    seededProduct = prodRes.data.products[0];

    const lumixCheck = await api('/products?search=LUMIX+S5II');
    assert.ok(lumixCheck.data.products.length >= 1);
    assert.equal(
      lumixCheck.data.products[0].images[0].url,
      '/uploads/products/seed-camera-lumix.webp'
    );

    const ssdCheck = await api('/products?search=990+PRO+2TB');
    assert.ok(ssdCheck.data.products.length >= 1);
    assert.equal(
      ssdCheck.data.products[0].images[0].url,
      '/uploads/products/seed-ssd-2tb.webp'
    );

    const laptopCheck = await api('/products?search=HP+Pavilion+14+OLED');
    assert.ok(laptopCheck.data.products.length >= 1);
    assert.equal(
      laptopCheck.data.products[0].images[0].url,
      '/uploads/products/seed-laptop-pro.webp'
    );

    const phoneCheck = await api('/products?search=Cosmic+Orange');
    assert.ok(phoneCheck.data.products.length >= 1);
    assert.equal(
      phoneCheck.data.products[0].images[0].url,
      '/uploads/products/seed-smartphone-pro.webp'
    );

    const cricketCheck = await api('/products?search=SF+Blaster+5000');
    assert.ok(cricketCheck.data.products.length >= 1);
    assert.equal(
      cricketCheck.data.products[0].images[0].url,
      '/uploads/products/seed-cricket-bat.webp'
    );

    const monitorCheck = await api('/products?search=Zebronics+34');
    assert.ok(monitorCheck.data.products.length >= 1);
    assert.equal(
      monitorCheck.data.products[0].images[0].url,
      '/uploads/products/seed-monitor-curved.webp'
    );
  });

  it('GET /api/products filters by search, price, rating, discount, and category', async () => {
    const searchRes = await api('/products?search=AeroPulse');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.data.products.length >= 1);
    assert.ok(
      searchRes.data.products.every(
        (p) => p.name.includes('AeroPulse') || p.brand.includes('AeroPulse')
      )
    );

    const priceRes = await api('/products?minPrice=2000&maxPrice=10000');
    assert.equal(priceRes.status, 200);
    assert.ok(priceRes.data.products.length >= 1);
    assert.ok(priceRes.data.products.every((p) => p.price >= 2000 && p.price <= 10000));

    const discountRes = await api('/products?discount=true&minRating=4');
    assert.equal(discountRes.status, 200);
    assert.ok(
      discountRes.data.products.every((p) => p.discountPercent > 0 && p.ratingsAverage >= 4)
    );

    const catFilterRes = await api(`/products?category=${seededCategory.slug}`);
    assert.equal(catFilterRes.status, 200);
    assert.ok(catFilterRes.data.products.length >= 1);
  });

  it('POST /api/auth/register enforces customer role even if admin requested', async () => {
    const { status, data } = await api('/auth/register', {
      method: 'POST',
      body: {
        name: 'Jane Shopper',
        email: 'jane.shopper@example.com',
        password: 'Password123!',
        role: 'admin',
      },
    });
    assert.equal(status, 201);
    assert.equal(data.user.role, 'customer');
    assert.ok(data.token);
    customerToken = data.token;
    customerId = data.user._id;
  });

  it('POST /api/auth/login and profile/address CRUD work persistently', async () => {
    const bad = await api('/auth/login', {
      method: 'POST',
      body: { email: 'jane.shopper@example.com', password: 'wrong' },
    });
    assert.equal(bad.status, 401);

    const good = await api('/auth/login', {
      method: 'POST',
      body: { email: 'jane.shopper@example.com', password: 'Password123!' },
    });
    assert.equal(good.status, 200);

    const addAddr = await api('/auth/addresses', {
      method: 'POST',
      token: customerToken,
      body: {
        label: 'Work',
        fullName: 'Jane Shopper',
        phone: '555-0100',
        street: '100 Congress Ave',
        city: 'Austin',
        state: 'TX',
        postalCode: '78701',
      },
    });
    assert.equal(addAddr.status, 201);
    assert.equal(addAddr.data.addresses.length, 1);

    const meRes = await api('/auth/me', { token: customerToken });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.user.addresses.length, 1);
  });

  it('Cart, Wishlist, and Product Reviews persist to MongoDB', async () => {
    const addCart = await api('/cart', {
      method: 'POST',
      token: customerToken,
      body: { productId: seededProduct._id, quantity: 2 },
    });
    assert.equal(addCart.status, 200);
    assert.equal(addCart.data.cart.summary.itemCount, 2);

    const updCart = await api(`/cart/${seededProduct._id}`, {
      method: 'PUT',
      token: customerToken,
      body: { quantity: 1 },
    });
    assert.equal(updCart.status, 200);
    assert.equal(updCart.data.cart.summary.itemCount, 1);

    const toggleWish = await api('/wishlist/toggle', {
      method: 'POST',
      token: customerToken,
      body: { productId: seededProduct._id },
    });
    assert.equal(toggleWish.status, 200);
    assert.equal(toggleWish.data.inWishlist, true);
    assert.equal(toggleWish.data.products.length, 1);

    const revRes = await api(`/products/${seededProduct._id}/reviews`, {
      method: 'POST',
      token: customerToken,
      body: { rating: 5, comment: 'Verified automated review: excellent build quality!' },
    });
    assert.equal(revRes.status, 201);
    assert.ok(revRes.data.product.reviews.some((r) => r.name === 'Jane Shopper'));
  });

  it('POST /api/orders creates Demo Payment order, deducts stock, and clears MongoDB cart', async () => {
    const initialStock = seededProduct.stock;

    const orderRes = await api('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        shippingAddress: {
          fullName: 'Jane Shopper',
          phone: '555-0199',
          street: '742 Evergreen Terrace',
          city: 'Austin',
          state: 'TX',
          postalCode: '78701',
          country: 'United States',
        },
        paymentMethod: 'DEMO_CARD',
        demoPaymentInfo: { cardLast4: '4242' },
        saveAddress: true,
      },
    });

    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.data.order.paymentStatus, 'Paid (Demo)');
    assert.equal(orderRes.data.order.paymentDetails.isDemoTransaction, true);
    assert.equal(orderRes.data.order.orderStatus, 'Confirmed');
    createdOrderId = orderRes.data.order._id;

    const cartAfter = await api('/cart', { token: customerToken });
    assert.equal(cartAfter.data.cart.items.length, 0);

    const prodAfter = await api(`/products/${seededProduct.slug}`);
    assert.equal(prodAfter.data.product.stock, initialStock - 1);
  });

  it('Cash on Delivery order + customer cancellation restores stock in MongoDB', async () => {
    const beforeProd = await api(`/products/${seededProduct.slug}`);
    const stockBeforeCod = beforeProd.data.product.stock;

    await api('/cart', {
      method: 'POST',
      token: customerToken,
      body: { productId: seededProduct._id, quantity: 2 },
    });

    const codOrder = await api('/orders', {
      method: 'POST',
      token: customerToken,
      body: {
        shippingAddress: {
          fullName: 'Jane Shopper',
          phone: '555-0199',
          street: '742 Evergreen Terrace',
          city: 'Austin',
          state: 'TX',
          postalCode: '78701',
        },
        paymentMethod: 'COD',
      },
    });
    assert.equal(codOrder.status, 201);
    assert.equal(codOrder.data.order.paymentStatus, 'Pending');
    assert.equal(codOrder.data.order.paymentDetails.isDemoTransaction, false);
    assert.equal(codOrder.data.order.orderStatus, 'Pending');

    const cancelRes = await api(`/orders/${codOrder.data.order._id}/cancel`, {
      method: 'PUT',
      token: customerToken,
      body: { reason: 'Changed mind' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.order.orderStatus, 'Cancelled');

    const afterCancelProd = await api(`/products/${seededProduct.slug}`);
    assert.equal(afterCancelProd.data.product.stock, stockBeforeCod);
  });

  it('Customer cannot access Admin endpoints (403 Forbidden)', async () => {
    const res = await api('/admin/stats', { token: customerToken });
    assert.equal(res.status, 403);
  });

  it('Admin can upload images, create/update/delete products, update order status, and manage users', async () => {
    const adminUser = await User.create({
      name: 'Store Admin',
      email: 'admin.test@shopease.local',
      password: 'AdminStrongPassword123!',
      role: 'admin',
    });

    const loginAdmin = await api('/auth/login', {
      method: 'POST',
      body: { email: adminUser.email, password: 'AdminStrongPassword123!' },
    });
    assert.equal(loginAdmin.status, 200);
    adminToken = loginAdmin.data.token;

    // 1x1 valid PNG binary upload via Multer multipart/form-data
    const tinyPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    );
    const fd = new FormData();
    fd.append('name', 'Test Studio Lamp Pro');
    fd.append('description', 'Automated test product created by admin with uploaded PNG');
    fd.append('price', '4000');
    fd.append('originalPrice', '5000');
    fd.append('category', seededCategory._id);
    fd.append('stock', '12');
    fd.append('images', new Blob([tinyPng], { type: 'image/png' }), 'tiny-lamp.png');

    const createProd = await api('/products', {
      method: 'POST',
      token: adminToken,
      body: fd,
      isFormData: true,
    });
    assert.equal(createProd.status, 201);
    assert.equal(createProd.data.product.discountPercent, 20);
    assert.ok(createProd.data.product.images[0].url.startsWith('/uploads/products/'));
    createdProductId = createProd.data.product._id;
    uploadedFilePath = path.resolve(
      'uploads',
      'products',
      path.basename(createProd.data.product.images[0].url)
    );
    assert.ok(fs.existsSync(uploadedFilePath), 'Uploaded image must exist on disk');

    const updOrder = await api(`/admin/orders/${createdOrderId}/status`, {
      method: 'PUT',
      token: adminToken,
      body: { orderStatus: 'Shipped', note: 'Dispatched via Express' },
    });
    assert.equal(updOrder.status, 200);
    assert.equal(updOrder.data.order.orderStatus, 'Shipped');

    const usersRes = await api('/admin/users', { token: adminToken });
    assert.equal(usersRes.status, 200);
    assert.ok(usersRes.data.users.some((u) => u._id === customerId));

    const statsRes = await api('/admin/stats', { token: adminToken });
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.data.stats.totalOrders, 2);
    assert.ok(statsRes.data.stats.totalRevenue > 0);

    const delProd = await api(`/products/${createdProductId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delProd.status, 200);
  });
});
