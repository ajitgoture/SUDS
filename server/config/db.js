const mongoose = require('mongoose');

const autoSeed = async () => {
  try {
    const User = require('../models/User');
    const count = await User.countDocuments();
    if (count === 0) {
      console.log('Database empty. Auto-seeding default demo accounts...');
      const bcrypt = require('bcryptjs');
      const { FoodDonation, BloodRequest } = require('../models/Donation');
      const salt = await bcrypt.genSalt(10);
      const commonPassword = await bcrypt.hash('admin123', salt);

      const admin = await User.create({
        name: 'SUDS Administrator', email: 'admin@suds.org', password: commonPassword, phone: '9988776655', role: 'admin',
        address: 'Central Secretariat, MG Road', city: 'Bengaluru', state: 'Karnataka', pinCode: '560001',
        location: { type: 'Point', coordinates: [77.5946, 12.9716] }, isVerified: true, qrCode: 'suds-verify-admin-001'
      });

      const ngo = await User.create({
        name: 'Feed The Need NGO Bengaluru', email: 'ngo@suds.org', password: commonPassword, phone: '9876543210', role: 'ngo',
        address: '2nd Block, Koramangala', city: 'Bengaluru', state: 'Karnataka', pinCode: '560034',
        location: { type: 'Point', coordinates: [77.6206, 12.9279] }, isVerified: true,
        ngoProfile: { regNo: 'NGO-2024-BLR-09', categories: ['food', 'clothes', 'blood'], serviceAreas: ['Koramangala', 'Indiranagar'] },
        qrCode: 'suds-verify-ngo-001'
      });

      const donor = await User.create({
        name: 'Rahul Sharma (Donor)', email: 'donor@suds.org', password: commonPassword, phone: '9123456789', role: 'donor',
        address: 'Double Road, Indiranagar', city: 'Bengaluru', state: 'Karnataka', pinCode: '560038',
        location: { type: 'Point', coordinates: [77.6387, 12.9719] }, isVerified: true,
        donorProfile: { bloodGroup: 'O+', isAvailable: true }, qrCode: 'suds-verify-donor-001'
      });

      const receiver = await User.create({
        name: 'Nightingale Orphans Ashram', email: 'receiver@suds.org', password: commonPassword, phone: '6543210987', role: 'receiver',
        address: 'HAL 3rd Stage, Indiranagar', city: 'Bengaluru', state: 'Karnataka', pinCode: '560008',
        location: { type: 'Point', coordinates: [77.6433, 12.9648] }, isVerified: true,
        receiverProfile: { orgType: 'orphanage', needsList: ['food', 'clothes'] }, qrCode: 'suds-verify-rec-001'
      });

      await FoodDonation.create({
        donor: donor._id, foodItems: 'Veg Biryani, Raita & Gulab Jamun', foodType: 'veg', servingsCount: 50,
       preparationTime: new Date(), expiresAt: new Date(Date.now() + 4 * 3600 * 1000), storageCondition: 'Insulated Hot Box',
        pickupLocation: { address: 'Indiranagar Double Road, Bengaluru', coordinates: [77.6387, 12.9719] },
        status: 'ngo_assigned', assignedNgo: ngo._id
      });

      await BloodRequest.create({
        receiver: receiver._id, patientName: 'Karan Malhotra', bloodGroup: 'O+', unitsRequired: 3,
        hospitalName: 'St. Johns Medical College Hospital', hospitalAddress: 'Sarjapur Road, Bengaluru',
        doctorName: 'Dr. Swati Sen', doctorContact: '9001122334', patientCondition: 'Emergency Surgery',
        requiredTime: new Date(Date.now() + 2 * 86400 * 1000), emergencyLevel: 'emergency', status: 'approved'
      });

      console.log('✅ Auto-seeding completed! Standard login accounts created (password: admin123).');
    }
  } catch (err) {
    console.error('Auto-seed check failed:', err.message);
  }
};

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/suds';
  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    await autoSeed();
  } catch (error) {
    console.error(`❌ MongoDB Connection Error (${error.message}). Please start local MongoDB service.`);
  }
};

module.exports = connectDB;
