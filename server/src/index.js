import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod/v3';
import { Dish, Order, User, statuses } from './models.js';
import { dishes } from './menu.js';

const config = z.object({
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  CLIENT_URL: z.string().url(),
}).parse(process.env);
const app = express();
const delivery = 3900;
const text = (length) => z.string().trim().min(1).max(length);
const id = z.string().regex(/^[a-f0-9]{24}$/i);
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).refine((value) => Buffer.byteLength(value) <= 72),
});
const checkout = z.object({
  requestId: z.string().uuid(),
  items: z.array(z.object({ slug: text(80), quantity: z.number().int().min(1).max(10) })).min(1).max(30)
    .refine((items) => new Set(items.map(({ slug }) => slug)).size === items.length, 'Duplicate dishes.'),
  address: z.object({ name: text(80), line: text(200), city: text(80), pin: z.string().trim().regex(/^\d{6}$/, 'Enter a six-digit PIN code.') }),
});
const dishInput = z.object({
  name: text(100), category: text(50), description: text(500),
  price: z.number().int().min(1).max(10000000),
  image: z.string().trim().max(2048).refine(value => {
    if (!value) return true;
    try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
  }, 'Enter a valid HTTP or HTTPS image URL.'),
  active: z.boolean(),
});
const authLimit = rateLimit({ windowMs: 900000, limit: 35, message: { error: 'Too many attempts. Try again later.' } });

app.disable('x-powered-by');
if (process.env.RENDER === 'true') app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: new URL(config.CLIENT_URL).origin }));
app.use(express.json({ limit: '32kb' }));
app.use('/api', rateLimit({ windowMs: 60000, limit: 180, message: { error: 'Too many requests. Try again shortly.' } }));

function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

function sendSession(res, user, status = 200) {
  const token = jwt.sign({}, config.JWT_SECRET, { issuer: 'dishdash', subject: user.id, expiresIn: '4h', algorithm: 'HS256' });
  res.status(status).json({ token, user: { id: user.id, name: user.name, role: user.role } });
}

async function authenticate(req, res, next) {
  const authorization = req.get('authorization') || '';
  let info;
  try {
    if (!authorization.startsWith('Bearer ')) fail(401, 'Sign in to continue.');
    info = jwt.verify(authorization.slice(7), config.JWT_SECRET, { issuer: 'dishdash', algorithms: ['HS256'] });
  } catch {
    fail(401, 'Sign in to continue.');
  }
  req.user = await User.findById(info.sub);
  if (!req.user) fail(401, 'Sign in to continue.');
  next();
}

function kitchenOnly(req, res, next) {
  if (req.user.role !== 'kitchen') fail(403, 'Kitchen access required.');
  next();
}

app.get('/api/health', async (req, res) => {
  await mongoose.connection.db.admin().ping();
  res.json({ status: 'ok' });
});
app.get('/api/menu', async (req, res) => {
  res.json({ dishes: await Dish.find({ active: true, deleted: { $ne: true } }).sort('slug').lean(), delivery });
});
app.post('/api/auth/register', authLimit, async (req, res) => {
  const { name, email, password } = credentials.extend({ name: text(80) }).parse(req.body);
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  sendSession(res, user, 201);
});
app.post('/api/auth/login', authLimit, async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) fail(401, 'Email or password is incorrect.');
  sendSession(res, user);
});
app.post('/api/orders', authenticate, async (req, res) => {
  const input = checkout.parse(req.body);
  const key = { user: req.user.id, requestId: input.requestId };
  const existing = await Order.findOne(key);
  if (existing) return res.json(existing);
  const menu = await Dish.find({ slug: { $in: input.items.map((item) => item.slug) }, active: true, deleted: { $ne: true } }).lean();
  const bySlug = new Map(menu.map((dish) => [dish.slug, dish]));
  const items = input.items.map(({ slug, quantity }) => {
    const dish = bySlug.get(slug);
    if (!dish) fail(409, 'A dish in your bag is unavailable. Remove it and try again.');
    return { name: dish.name, unitPrice: dish.price, quantity };
  });
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  try {
    const order = await Order.create({ ...key, items, address: input.address, subtotal, delivery, total: subtotal + delivery });
    res.status(201).json(order);
  } catch (error) {
    if (error.code !== 11000) throw error;
    res.json(await Order.findOne(key));
  }
});
app.get('/api/orders', authenticate, async (req, res) => {
  res.json(await Order.find({ user: req.user.id }).sort('-createdAt').limit(100).lean());
});
// Only authenticated kitchen accounts can manage menu entries.
app.get('/api/kitchen/menu', authenticate, kitchenOnly, async (req, res) => {
  res.json(await Dish.find({ deleted: { $ne: true } }).sort({ category: 1, name: 1 }).lean());
});
app.post('/api/kitchen/menu', authenticate, kitchenOnly, async (req, res) => {
  const input = dishInput.parse(req.body);
  // A stable, unique slug keeps cart references valid when a name changes.
  const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'dish';
  res.status(201).json(await Dish.create({ ...input, slug: `${slug}-${randomUUID()}` }));
});
app.patch('/api/kitchen/menu/:id', authenticate, kitchenOnly, async (req, res) => {
  const dishId = id.parse(req.params.id);
  const input = dishInput.partial().refine(value => Object.keys(value).length > 0, 'No changes provided.').parse(req.body);
  const dish = await Dish.findOneAndUpdate({ _id: dishId, deleted: { $ne: true } }, { $set: input }, { new: true, runValidators: true });
  if (!dish) fail(404, 'Dish not found.');
  res.json(dish);
});
app.delete('/api/kitchen/menu/:id', authenticate, kitchenOnly, async (req, res) => {
  const dishId = id.parse(req.params.id);
  // Preserve a tombstone so starter dishes are not restored on server restart.
  const dish = await Dish.findOneAndUpdate({ _id: dishId, deleted: { $ne: true } }, { $set: { active: false, deleted: true } });
  if (!dish) fail(404, 'Dish not found.');
  res.json({ success: true });
});
app.get('/api/kitchen/orders', authenticate, kitchenOnly, async (req, res) => {
  res.json(await Order.find().sort('-createdAt').limit(100).lean());
});
app.patch('/api/kitchen/orders/:id', authenticate, kitchenOnly, async (req, res) => {
  const orderId = id.parse(req.params.id);
  const { status } = z.object({ status: z.enum(statuses.slice(1)) }).parse(req.body);
  const previous = statuses[statuses.indexOf(status) - 1];
  const order = await Order.findOneAndUpdate({ _id: orderId, status: previous }, { status }, { new: true });
  if (!order) fail(409, 'This order has changed. Refresh the queue.');
  res.json(order);
});
app.use((req, res) => res.status(404).json({ error: 'Route unavailable.' }));
app.use((error, req, res, next) => {
  if (error instanceof z.ZodError) return res.status(400).json({ error: error.issues[0].message });
  if (error.code === 11000) return res.status(409).json({ error: 'That account already exists.' });
  if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ error: error.message });
  console.error(error.name, error.code ?? '');
  res.status(503).json({ error: 'DishDash is temporarily unavailable.' });
});

try {
  await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await Promise.all([Dish.init(), User.init(), Order.init()]);
  await Dish.bulkWrite(dishes.map((dish) => ({
    updateOne: { filter: { slug: dish.slug }, update: { $setOnInsert: dish }, upsert: true },
  })));
  const port = Number(process.env.PORT || 4001);
  app.listen(port, '0.0.0.0', () => console.log('DishDash API listening on port ' + port));
} catch (error) {
  console.error('DishDash startup failed:', error.codeName || error.name);
  await mongoose.disconnect();
  process.exitCode = 1;
}
