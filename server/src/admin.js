import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { z } from 'zod/v3';
import { User } from './models.js';

const email = z.string().trim().toLowerCase().email().parse(process.env.ADMIN_EMAIL);
const password = z.string().min(12).refine((value) => Buffer.byteLength(value) <= 72).parse(process.env.ADMIN_PASSWORD);
try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  await User.init();
  const user = await User.findOne({ email }).select('+passwordHash');
  if (user) {
    if (!(await bcrypt.compare(password, user.passwordHash))) throw new Error('Use the existing account password.');
    user.role = 'kitchen';
    await user.save();
  } else {
    await User.create({ email, name: 'DishDash Kitchen', role: 'kitchen', passwordHash: await bcrypt.hash(password, 12) });
  }
  console.log('Kitchen account is ready.');
} finally {
  await mongoose.disconnect();
}
