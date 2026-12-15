import mongoose from 'mongoose';

const { Schema, model } = mongoose;
export const statuses = ['received', 'preparing', 'out for delivery', 'delivered'];

export const Dish = model('Dish', new Schema({
  slug: { type: String, unique: true }, name: String, category: String,
  price: Number, image: String, description: String, active: { type: Boolean, default: true }, deleted: { type: Boolean, default: false },
}));

export const User = model('User', new Schema({
  name: String, email: { type: String, unique: true }, passwordHash: { type: String, select: false },
  role: { type: String, enum: ['customer', 'kitchen'], default: 'customer' },
}, { timestamps: true }));

const orderSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  requestId: String,
  items: [{ _id: false, name: String, unitPrice: Number, quantity: Number }],
  address: { name: String, line: String, city: String, pin: String },
  subtotal: Number, delivery: Number, total: Number,
  payment: { type: String, default: 'demo' },
  status: { type: String, enum: statuses, default: 'received' },
}, { timestamps: true });
orderSchema.index({ user: 1, requestId: 1 }, { unique: true });
export const Order = model('Order', orderSchema);
