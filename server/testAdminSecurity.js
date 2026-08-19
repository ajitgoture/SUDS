const axios = require('axios');
const mongoose = require('mongoose');

async function testAdminSecurity() {
  try {
    await mongoose.connect('mongodb+srv://suds_user:Ajit1699@cluster0.hahyxek.mongodb.net/?appName=Cluster0');
    console.log('Connected to DB');

    // Fetch an admin token (since we ran seedAdmin)
    const User = require('./models/User');
    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      console.log('No admin found, run seed:admin first');
      return;
    }

    const adminToken = require('jsonwebtoken').sign({ id: admin._id }, 'suds_super_secret_jwt_key_2024', { expiresIn: '1d' });

    // Fetch a donor token
    const donor = await User.findOne({ role: 'donor' });
    const donorToken = donor ? require('jsonwebtoken').sign({ id: donor._id }, 'suds_super_secret_jwt_key_2024', { expiresIn: '1d' }) : null;

    console.log('Testing Admin Analytics (Donor Token):');
    if (donorToken) {
      try {
        await axios.get('http://localhost:5000/api/admin/analytics', {
          headers: { Authorization: `Bearer ${donorToken}` }
        });
        console.log('❌ FAIL: Donor was able to access Admin analytics');
      } catch (e) {
        console.log(`✅ PASS: Donor blocked (${e.response?.status})`);
      }
    }

    console.log('Testing Admin Analytics (Admin Token):');
    try {
      const res = await axios.get('http://localhost:5000/api/admin/analytics', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log(`✅ PASS: Admin accessed successfully (${res.status})`);
    } catch (e) {
      console.log(`❌ FAIL: Admin blocked (${e.response?.status})`, e.message);
    }

    console.log('Testing Food Oversight (Admin Token):');
    try {
      const res = await axios.get('http://localhost:5000/api/admin/donations/food', {
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      console.log(`✅ PASS: Admin accessed food oversight (${res.status}), fetched ${res.data.donations?.length} items`);
    } catch (e) {
      console.log(`❌ FAIL: Admin blocked (${e.response?.status})`, e.message);
    }
  } catch (err) {
    console.error(err);
  } finally {
    mongoose.connection.close();
  }
}

testAdminSecurity();
