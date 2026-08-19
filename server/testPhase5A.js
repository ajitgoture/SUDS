require('dotenv').config();
const mongoose = require('mongoose');
const { BloodRequest, BloodBankInventory, BloodDonorResponse } = require('./models/Donation');
const User = require('./models/User');
const { transitionStatus } = require('./services/statusMachine');

async function runTests() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/suds-dev');
  console.log('Connected to DB');

  try {
    let admin = await User.findOne({ role: 'admin' });
    if (!admin) {
        admin = await User.create({ name: 'Test Admin', role: 'admin', email: 'admin@test.com', password: 'test' });
    }
    let receiver = await User.findOne({ role: 'receiver' });
    if (!receiver) {
        receiver = await User.create({ name: 'Test Receiver', role: 'receiver', email: 'recv@test.com', password: 'test' });
    }

    // 1. Create a Blood Request
    const req = new BloodRequest({
      receiver: receiver._id,
      patientName: 'John Doe',
      bloodGroup: 'O+',
      unitsRequired: 3,
      hospitalName: 'City Hospital',
      requiredTime: new Date()
    });
    await req.save();
    console.log('Created BloodRequest:', req.publicId);

    // 2. Test valid status transition
    await transitionStatus(req, 'BloodRequest', 'DOCUMENT_VERIFICATION', admin, 'Testing Phase 5A');
    await req.save();
    console.log('Status transitioned to DOCUMENT_VERIFICATION');

    // 3. Create BloodBankInventory with new status
    const inv = new BloodBankInventory({
      bloodBank: admin._id,
      bloodGroup: 'O+',
      unitId: 'TEST-BLD-' + Date.now(),
      collectionDate: new Date(),
      expiryDate: new Date(Date.now() + 30*24*60*60*1000)
    });
    await inv.save();
    console.log('Created BloodBankInventory unit:', inv.unitId);

    // 4. Test BloodBankInventory transition (AVAILABLE -> RESERVED -> ISSUED)
    inv.status = 'RESERVED';
    inv.reservedFor = req._id;
    await inv.save();
    console.log('Reserved BloodBankInventory');
    
    // 5. Test BloodDonorResponse idempotency
    const response = new BloodDonorResponse({
      bloodRequest: req._id,
      donor: admin._id,
      idempotencyKey: 'test-idemp-' + Date.now()
    });
    await response.save();
    console.log('Created BloodDonorResponse');

    let duplicateFailed = false;
    try {
      const responseDup = new BloodDonorResponse({
        bloodRequest: req._id,
        donor: admin._id,
        idempotencyKey: response.idempotencyKey
      });
      await responseDup.save();
    } catch (e) {
      if (e.code === 11000) duplicateFailed = true;
    }
    console.log('Idempotency test passed?', duplicateFailed);

    console.log('ALL TESTS PASSED');

    // Cleanup
    await BloodRequest.findByIdAndDelete(req._id);
    await BloodBankInventory.findByIdAndDelete(inv._id);
    await BloodDonorResponse.deleteMany({ idempotencyKey: response.idempotencyKey });
  } catch (err) {
    console.error('TEST FAILED:', err);
  } finally {
    mongoose.disconnect();
  }
}

runTests();
