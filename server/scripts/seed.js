const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { FoodDonation, ClothesDonation, BloodRequest } = require('../models/Donation');
const { AuditLog } = require('../models/Auxiliary');
require('dotenv').config();

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/suds');
    console.log('Connected to Database for seeding...');

    // Clear existing data
    await User.deleteMany();
    await FoodDonation.deleteMany();
    await ClothesDonation.deleteMany();
    await BloodRequest.deleteMany();
    await AuditLog.deleteMany();
    console.log('Cleared existing collections.');

    // Helper password hashing
    const salt = await bcrypt.genSalt(10);
    const commonPassword = await bcrypt.hash('admin123', salt);

    // 1. Create Admin
    const admin = await User.create({
      name: 'SUDS Administrator',
      email: 'admin@suds.org',
      password: commonPassword,
      phone: '9988776655',
      role: 'admin',
      address: 'Central Secretariat, MG Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560001',
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      isVerified: true,
      qrCode: 'suds-verify-admin-001'
    });
    console.log('Seeded Admin account (admin@suds.org / admin123)');

    // 2. Create NGO
    const ngo = await User.create({
      name: 'Feed The Need NGO Bengaluru',
      email: 'ngo@suds.org',
      password: commonPassword,
      phone: '9876543210',
      role: 'ngo',
      address: '2nd Block, Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560034',
      location: { type: 'Point', coordinates: [77.6206, 12.9279] },
      isVerified: true,
      ngoProfile: {
        regNo: 'NGO-2024-BLR-09',
        categories: ['food', 'clothes', 'blood'],
        serviceAreas: ['Koramangala', 'Indiranagar', 'HSR Layout']
      },
      qrCode: 'suds-verify-ngo-001'
    });
    console.log('Seeded NGO account (ngo@suds.org / admin123)');

    // 3. Create Blood Bank
    const bloodBank = await User.create({
      name: 'Rotary Red Cross Blood Bank',
      email: 'bloodbank@suds.org',
      password: commonPassword,
      phone: '8765432109',
      role: 'blood_bank',
      address: 'Vasanth Nagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560052',
      location: { type: 'Point', coordinates: [77.5873, 12.9904] },
      isVerified: true,
      bloodBankProfile: {
        licenseNo: 'BB-LIC-9018-KRN',
        inventory: {
          'A+': 15, 'A-': 5, 'B+': 22, 'B-': 3,
          'AB+': 8, 'AB-': 2, 'O+': 35, 'O-': 12
        }
      },
      qrCode: 'suds-verify-bb-001'
    });
    console.log('Seeded Blood Bank account (bloodbank@suds.org / admin123)');

    // 4. Create Hospital
    const hospital = await User.create({
      name: 'St. John\'s Medical College Hospital',
      email: 'hospital@suds.org',
      password: commonPassword,
      phone: '7654321098',
      role: 'hospital',
      address: 'Sarjapur Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560034',
      location: { type: 'Point', coordinates: [77.6244, 12.9322] },
      isVerified: true,
      hospitalProfile: {
        licenseNo: 'HOSP-LIC-1192-BLR',
        contactPerson: 'Dr. Ramesh Kumar'
      },
      qrCode: 'suds-verify-hosp-001'
    });
    console.log('Seeded Hospital account (hospital@suds.org / admin123)');

    // 5. Create Receiver Org (Orphanage)
    const receiver = await User.create({
      name: 'Nightingale Orphans Ashram',
      email: 'receiver@suds.org',
      password: commonPassword,
      phone: '6543210987',
      role: 'receiver',
      address: 'HAL 3rd Stage, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560008',
      location: { type: 'Point', coordinates: [77.6433, 12.9648] },
      isVerified: true,
      receiverProfile: {
        orgType: 'orphanage',
        needsList: ['food', 'clothes']
      },
      qrCode: 'suds-verify-rec-001'
    });
    console.log('Seeded Receiver Orphanage account (receiver@suds.org / admin123)');

    // 6. Create Donor
    const donor = await User.create({
      name: 'Rahul Sharma (Donor)',
      email: 'donor@suds.org',
      password: commonPassword,
      phone: '9123456789',
      role: 'donor',
      address: 'Double Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pinCode: '560038',
      location: { type: 'Point', coordinates: [77.6387, 12.9719] },
      isVerified: true,
      donorProfile: {
        bloodGroup: 'O+',
        isAvailable: true,
        lastDonationDate: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000) // 100 days ago
      },
      qrCode: 'suds-verify-donor-001'
    });
    console.log('Seeded Donor account (donor@suds.org / admin123)');

    // 7. Seed active donations
    const preptime = new Date();
    const expiry = new Date();
    expiry.setHours(preptime.getHours() + 4); // Expires in 4 hours

    const foodDonation = await FoodDonation.create({
      donor: donor._id,
      foodItems: 'Veg Biryani, Raita & Gulab Jamun',
      foodType: 'veg',
      servingsCount: 50,
      preparationTime: preptime,
      expiryTime: expiry,
      storageCondition: 'Insulated Hot Box Container',
      pickupLocation: {
        address: 'Indiranagar Double Road, Bengaluru',
        coordinates: [77.6387, 12.9719]
      },
      status: 'ngo_assigned',
      assignedNgo: ngo._id
    });
    console.log('Seeded Food Donation.');

    // 8. Seed active Blood request
    const reqTime = new Date();
    reqTime.setDate(reqTime.getDate() + 2); // Required in 2 days

    const bloodRequest = await BloodRequest.create({
      receiver: receiver._id,
      patientName: 'Karan Malhotra',
      bloodGroup: 'O+',
      unitsRequired: 3,
      hospitalName: 'St. John\'s Medical College Hospital',
      hospitalAddress: 'Sarjapur Road, Bengaluru',
      doctorName: 'Dr. Swati Sen',
      doctorContact: '9001122334',
      patientCondition: 'Emergency Open Heart Bypass Surgery',
      requiredTime: reqTime,
      emergencyLevel: 'emergency',
      verificationDocument: '/uploads/request_cert_sample.pdf',
      status: 'approved'
    });
    console.log('Seeded active Blood Request.');

    console.log('Database seeding completed successfully!');
    mongoose.connection.close();
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
};

seedData();
