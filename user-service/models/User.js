import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  address: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  roleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Role', required: true },
});

const roleSchema = new mongoose.Schema({
  name: { type: String, required: true },
});

export const User = mongoose.model('User', userSchema);
export const Role = mongoose.model('Role', roleSchema);

