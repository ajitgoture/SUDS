require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const User = require('../models/User');

const seedAdmin = async () => {
  if (process.env.NODE_ENV === 'production') {
    console.error('❌ Refusing to run Admin seed script in PRODUCTION environment.');
    process.exit(1);
  }

  const ADMIN_EMAIL = process.env.ADMIN_SEED_EMAIL || 'admin@suds.example.com';
  const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD || 'AdminPassword123!';

  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/suds';
    console.log(`Connecting to database at ${mongoUri}...`);
    await mongoose.connect(mongoUri);

    // Check if any admin already exists
    const existingAdminCount = await User.countDocuments({ role: 'admin' });
    if (existingAdminCount > 0) {
      console.log(`⚠️ An Admin user already exists. Seed script aborted to prevent duplicates.`);
      console.log(`ℹ️ You can log in with your existing Admin credentials.`);
      process.exit(0);
    }

    // Check if the specific email is taken by a non-admin
    const emailExists = await User.findOne({ email: ADMIN_EMAIL.trim().toLowerCase() });
    if (emailExists) {
      console.error(`❌ The email ${ADMIN_EMAIL} is already in use by another role. Aborting.`);
      process.exit(1);
    }

    console.log(`Creating Admin user with email: ${ADMIN_EMAIL.trim().toLowerCase()}`);
    
    // Hash password using identical mechanism from authController
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(ADMIN_PASSWORD, salt);

    // Generate verified token hashes
    const verificationToken = crypto.randomBytes(20).toString('hex');
    const verificationTokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');

    const adminUser = new User({
      name: 'System Administrator',
      email: ADMIN_EMAIL.trim().toLowerCase(),
      password: hashedPassword,
      phone: '9999999999', // Placeholder Indian number
      role: 'admin',
      address: 'SUDS HQ',
      city: 'Delhi',
      state: 'Delhi',
      pinCode: '110001',
      location: { type: 'Point', coordinates: [77.2090, 28.6139] },
      isVerified: true, // Admins don't need manual verification
      emailVerified: true,
      verificationToken: verificationTokenHash,
      verificationTokenExpire: Date.now() + 24 * 60 * 60 * 1000,
      qrCode: `suds-verify-admin-${Math.random().toString(36).substring(2, 9)}`
    });

    await adminUser.save();
    console.log('✅ Admin user successfully seeded!');
    console.log(`📧 Email: ${adminUser.email}`);
    console.log(`🔑 Password: [ HIDDEN - Set via environment variable ADMIN_SEED_PASSWORD or default ]`);
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Failed to seed Admin:', error.message);
    process.exit(1);
  }
};

seedAdmin();
