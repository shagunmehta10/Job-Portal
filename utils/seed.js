// utils/seed.js
// Creates (or updates) one admin account, since the public registration
// endpoint deliberately refuses to create admins. Run with `npm run seed`.
//
// Configure the admin's credentials via env vars, or it falls back to the
// defaults below (change the password immediately after logging in).

require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../db');
const User = require('../models/User');

async function seed() {
  await connectDB();

  const email = (process.env.ADMIN_EMAIL || 'admin@workboard.dev').toLowerCase();
  const password = process.env.ADMIN_PASSWORD || 'ChangeMe123!';
  const name = process.env.ADMIN_NAME || 'Platform Admin';

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const existing = await User.findOne({ email });

  if (existing) {
    existing.role = 'admin';
    existing.password = hashedPassword;
    await existing.save();
    console.log(`Updated existing user ${email} to admin.`);
  } else {
    await User.create({ name, email, password: hashedPassword, role: 'admin' });
    console.log(`Created admin account: ${email} / ${password}`);
  }

  console.log('Done. Remember to change this password after first login.');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
