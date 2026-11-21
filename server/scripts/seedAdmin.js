require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

(async () => {
  try {
    const { ADMIN_NAME = 'Boutique Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first');
    }
    if (ADMIN_PASSWORD.length < 8) throw new Error('ADMIN_PASSWORD must be at least 8 characters');
    await connectDB();

    const email = ADMIN_EMAIL.toLowerCase().trim();
    let user = await User.findOne({ email });
    if (user) {
      user.role = 'admin';
      user.name = ADMIN_NAME;
      user.password = ADMIN_PASSWORD; // re-hashed by pre-save hook
      await user.save();
      console.log(`Updated existing user as admin: ${email}`);
    } else {
      await User.create({ name: ADMIN_NAME, email, password: ADMIN_PASSWORD, role: 'admin' });
      console.log(`Admin created: ${email}`);
    }
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
