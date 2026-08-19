const axios = require('axios');
const mongoose = require('mongoose');

const MONGO_URI = 'mongodb+srv://suds_user:Ajit1699@cluster0.hahyxek.mongodb.net/suds?retryWrites=true&w=majority&appName=Cluster0';

const api = axios.create({ baseURL: 'http://localhost:5000/api' });

let donorToken, ngoToken, receiver1Token, receiver2Token;
let donor, ngo, receiver1, receiver2;

async function setup() {
  await mongoose.connect(MONGO_URI);
  const User = require('c:/Users/hp/OneDrive/Desktop/MP/server/models/User');

  const randomStr = Math.random().toString(36).substring(7);
  donor = await User.create({ name: 'Test Donor', email: `donor_${randomStr}@test.com`, password: 'password123', role: 'donor', emailVerified: true });
  ngo = await User.create({ name: 'Test NGO', email: `ngo_${randomStr}@test.com`, password: 'password123', role: 'ngo', emailVerified: true, isVerified: true, ngoProfile: { categories: ['food', 'clothes'], availability: 'ONLINE', operatingRadius: 50, serviceAreas: [] }, location: { coordinates: [0, 0] } });
  receiver1 = await User.create({ name: 'Test Receiver 1', email: `rcv1_${randomStr}@test.com`, password: 'password123', role: 'receiver', emailVerified: true });
  receiver2 = await User.create({ name: 'Test Receiver 2', email: `rcv2_${randomStr}@test.com`, password: 'password123', role: 'receiver', emailVerified: true });

  const getLogins = await Promise.all([
    api.post('/auth/login', { email: donor.email, password: 'password123' }),
    api.post('/auth/login', { email: ngo.email, password: 'password123' }),
    api.post('/auth/login', { email: receiver1.email, password: 'password123' }),
    api.post('/auth/login', { email: receiver2.email, password: 'password123' })
  ]);

  donorToken = getLogins[0].data.token;
  ngoToken = getLogins[1].data.token;
  receiver1Token = getLogins[2].data.token;
  receiver2Token = getLogins[3].data.token;
  console.log('Setup complete.');
}

async function cleanup() {
  const User = require('c:/Users/hp/OneDrive/Desktop/MP/server/models/User');
  await User.deleteMany({ _id: { $in: [donor._id, ngo._id, receiver1._id, receiver2._id] } });
  await mongoose.disconnect();
}

async function runTests() {
  await setup();
  const { FoodDonation, FoodRequest, DonationMatch } = require('c:/Users/hp/OneDrive/Desktop/MP/server/models/Donation');

  try {
    // ---------------------------------------------------------
    // TEST 1: Normal NGO Flow (NGO Available -> No Fallback)
    // ---------------------------------------------------------
    console.log('\\n--- TEST 1: Normal NGO Flow ---');
    let donation1 = await FoodDonation.create({
      donor: donor._id, foodItems: 'Test Food 1', servingsCount: 50, foodType: 'veg', status: 'VERIFIED', pickupLocation: { coordinates: [0, 0] }
    });

    try {
      const getMatchesRes = await api.get(`/matches?type=receiver&id=${donation1._id}&donationType=FOOD`, { headers: { Authorization: `Bearer ${donorToken}` } });
      console.log('FAIL: Donor fetched receiver matches but NGO is available.');
    } catch (err) {
      if (err.response?.status === 400 && err.response.data.message.includes('NGO logistics are available')) {
        console.log('PASS: Fallback blocked because NGO is available');
      } else {
        console.log('FAIL: Did not get expected 400 error. Got:', err.response?.status);
      }
    }

    // ---------------------------------------------------------
    // TEST 2: NGO Unavailable Fallback
    // ---------------------------------------------------------
    console.log('\\n--- TEST 2: NGO Unavailable Fallback ---');
    // Make NGO unavailable
    const User = require('c:/Users/hp/OneDrive/Desktop/MP/server/models/User');
    await User.findByIdAndUpdate(ngo._id, { 'ngoProfile.availability': 'OFFLINE' });
    
    let req1 = await FoodRequest.create({
      receiver: receiver1._id, servingsNeeded: 20, foodType: 'any', urgency: 'high', status: 'ACTIVE', location: { coordinates: [0, 0] }
    });

    const getMatchesRes2 = await api.get(`/matches?type=receiver&id=${donation1._id}&donationType=FOOD`, { headers: { Authorization: `Bearer ${donorToken}` } });
    if (getMatchesRes2.data.matches.length > 0) {
       console.log('PASS: Receivers found when NGO unavailable.');
    } else {
       console.log('FAIL: No receivers returned.');
    }

    // ---------------------------------------------------------
    // TEST 3: NGO Race Condition
    // ---------------------------------------------------------
    console.log('\\n--- TEST 3: NGO Race Condition ---');
    // NGO suddenly comes online
    await User.findByIdAndUpdate(ngo._id, { 'ngoProfile.availability': 'ONLINE' });
    
    try {
      await api.post(`/donations/foodDonation/${donation1._id}/offer-receiver`, { requestId: req1._id }, { headers: { Authorization: `Bearer ${donorToken}` } });
      console.log('FAIL: Offer succeeded despite NGO coming online.');
    } catch (err) {
      if (err.response?.status === 400 && err.response.data.message.includes('NGO logistics are now available')) {
         console.log('PASS: Race condition blocked. NGO is available.');
      } else {
         console.log('FAIL: Unexpected response for race condition.');
      }
    }

    // ---------------------------------------------------------
    // TEST 4 & 5: Offer State & Receiver Acceptance
    // ---------------------------------------------------------
    console.log('\\n--- TEST 4 & 5: Offer State & Receiver Acceptance ---');
    await User.findByIdAndUpdate(ngo._id, { 'ngoProfile.availability': 'OFFLINE' });
    const offerRes = await api.post(`/donations/foodDonation/${donation1._id}/offer-receiver`, { requestId: req1._id }, { headers: { Authorization: `Bearer ${donorToken}` } });
    
    let dCheck = await FoodDonation.findById(donation1._id);
    let mCheck = await DonationMatch.findById(offerRes.data.match._id);
    if (dCheck.status === 'MATCHING' && mCheck.status === 'PROPOSED') {
       console.log('PASS: Status is MATCHING/PROPOSED');
    } else {
       console.log('FAIL: Wrong intermediate status:', dCheck.status, mCheck.status);
    }

    const acceptRes = await api.post(`/donations/matches/${mCheck._id}/respond`, { response: 'ACCEPT' }, { headers: { Authorization: `Bearer ${receiver1Token}` } });
    dCheck = await FoodDonation.findById(donation1._id);
    mCheck = await DonationMatch.findById(mCheck._id);
    let rCheck = await FoodRequest.findById(req1._id);
    if (dCheck.status === 'ASSIGNED' && mCheck.status === 'ACCEPTED' && rCheck.status === 'MATCHED') {
       console.log('PASS: Receiver Acceptance updated statuses to ASSIGNED/ACCEPTED/MATCHED');
    } else {
       console.log('FAIL: Acceptance statuses incorrect:', dCheck.status, mCheck.status, rCheck.status);
    }

    // ---------------------------------------------------------
    // TEST 6: Receiver Rejection
    // ---------------------------------------------------------
    console.log('\\n--- TEST 6: Receiver Rejection ---');
    let donation2 = await FoodDonation.create({
      donor: donor._id, foodItems: 'Test Food 2', servingsCount: 50, foodType: 'veg', status: 'VERIFIED', pickupLocation: { coordinates: [0, 0] }
    });
    let req2 = await FoodRequest.create({
      receiver: receiver2._id, servingsNeeded: 20, foodType: 'any', urgency: 'high', status: 'ACTIVE', location: { coordinates: [0, 0] }
    });
    const offer2Res = await api.post(`/donations/foodDonation/${donation2._id}/offer-receiver`, { requestId: req2._id }, { headers: { Authorization: `Bearer ${donorToken}` } });
    await api.post(`/donations/matches/${offer2Res.data.match._id}/respond`, { response: 'DECLINE' }, { headers: { Authorization: `Bearer ${receiver2Token}` } });
    dCheck = await FoodDonation.findById(donation2._id);
    if (dCheck.status === 'VERIFIED') {
       console.log('PASS: Donation reset to VERIFIED upon single rejection.');
    } else {
       console.log('FAIL: Donation not reset to VERIFIED.');
    }

    // ---------------------------------------------------------
    // TEST 7: Multiple Receiver Acceptance Race
    // ---------------------------------------------------------
    console.log('\\n--- TEST 7: Multiple Acceptance Race ---');
    let req3 = await FoodRequest.create({
      receiver: receiver1._id, servingsNeeded: 20, foodType: 'any', urgency: 'high', status: 'ACTIVE', location: { coordinates: [0, 0] }
    });
    let req4 = await FoodRequest.create({
      receiver: receiver2._id, servingsNeeded: 20, foodType: 'any', urgency: 'high', status: 'ACTIVE', location: { coordinates: [0, 0] }
    });
    
    // Create multiple offers (bypassing the strict idempotency just for the test by direct DB creation)
    const m1 = await DonationMatch.create({ donationType: 'FOOD', donationId: donation2._id, requestId: req3._id, donor: donor._id, receiver: receiver1._id, status: 'PROPOSED' });
    const m2 = await DonationMatch.create({ donationType: 'FOOD', donationId: donation2._id, requestId: req4._id, donor: donor._id, receiver: receiver2._id, status: 'PROPOSED' });
    donation2.status = 'MATCHING';
    await donation2.save();

    const [res1, res2] = await Promise.allSettled([
       api.post(`/donations/matches/${m1._id}/respond`, { response: 'ACCEPT' }, { headers: { Authorization: `Bearer ${receiver1Token}` } }),
       api.post(`/donations/matches/${m2._id}/respond`, { response: 'ACCEPT' }, { headers: { Authorization: `Bearer ${receiver2Token}` } })
    ]);

    let successCount = 0;
    let failCount = 0;
    if (res1.status === 'fulfilled' && res1.value.status === 200) successCount++;
    if (res1.status === 'rejected' && res1.reason.response?.status === 409) failCount++;
    if (res2.status === 'fulfilled' && res2.value.status === 200) successCount++;
    if (res2.status === 'rejected' && res2.reason.response?.status === 409) failCount++;

    if (successCount === 1 && failCount === 1) {
       console.log('PASS: Multiple acceptance race prevented. Exactly one succeeded.');
    } else {
       console.log(`FAIL: Race prevention failed. Successes: ${successCount}, Failures: ${failCount}`);
    }

    // ---------------------------------------------------------
    // TEST 8: Duplicate Offer
    // ---------------------------------------------------------
    console.log('\\n--- TEST 8: Duplicate Offer ---');
    let donation3 = await FoodDonation.create({
      donor: donor._id, foodItems: 'Test Food 3', servingsCount: 50, foodType: 'veg', status: 'VERIFIED', pickupLocation: { coordinates: [0, 0] }
    });
    let req5 = await FoodRequest.create({
      receiver: receiver1._id, servingsNeeded: 20, foodType: 'any', urgency: 'high', status: 'ACTIVE', location: { coordinates: [0, 0] }
    });
    const dupOffers = await Promise.allSettled([
       api.post(`/donations/foodDonation/${donation3._id}/offer-receiver`, { requestId: req5._id }, { headers: { Authorization: `Bearer ${donorToken}` } }),
       api.post(`/donations/foodDonation/${donation3._id}/offer-receiver`, { requestId: req5._id }, { headers: { Authorization: `Bearer ${donorToken}` } })
    ]);
    successCount = 0;
    failCount = 0;
    dupOffers.forEach(res => {
       if (res.status === 'fulfilled') successCount++;
       if (res.status === 'rejected' && res.reason.response?.status === 409) failCount++;
    });
    if (successCount === 1 && failCount === 1) {
       console.log('PASS: Duplicate offer prevented. Exactly one succeeded.');
    } else {
       console.log(`FAIL: Duplicate offer prevention failed. Successes: ${successCount}, Failures: ${failCount}`);
    }

    // ---------------------------------------------------------
    // TEST 9 & 10: Donor/Receiver Ownership Checks
    // ---------------------------------------------------------
    console.log('\\n--- TEST 9 & 10: Ownership Checks ---');
    try {
      await api.post(`/donations/foodDonation/${donation3._id}/offer-receiver`, { requestId: req5._id }, { headers: { Authorization: `Bearer ${receiver1Token}` } }); // Receiver trying to offer
      console.log('FAIL: Receiver allowed to offer donor donation.');
    } catch(err) {
      if (err.response?.status === 403) console.log('PASS: Ownership blocked non-donor.');
      else console.log('FAIL: Expected 403, got', err.response?.status);
    }
    
    // Find the successful PROPOSED match from Test 8
    const m3 = await DonationMatch.findOne({ donationId: donation3._id, status: 'PROPOSED' });
    try {
       await api.post(`/donations/matches/${m3._id}/respond`, { response: 'ACCEPT' }, { headers: { Authorization: `Bearer ${receiver2Token}` } }); // Receiver 2 trying to accept Receiver 1's offer
       console.log('FAIL: Receiver 2 allowed to accept Receiver 1 offer.');
    } catch(err) {
      if (err.response?.status === 403) console.log('PASS: Receiver ownership blocked unrelated receiver.');
      else console.log('FAIL: Expected 403, got', err.response?.status);
    }

    // ---------------------------------------------------------
    // TEST 11: Expired Food
    // ---------------------------------------------------------
    console.log('\\n--- TEST 11: Expired Food ---');
    let donation4 = await FoodDonation.create({
      donor: donor._id, foodItems: 'Expired Food', servingsCount: 50, foodType: 'veg', status: 'VERIFIED', pickupLocation: { coordinates: [0, 0] },
      createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000) // 72 hours ago
    });
    let req6 = await FoodRequest.create({
      receiver: receiver1._id, servingsNeeded: 20, foodType: 'any', urgency: 'high', status: 'ACTIVE', location: { coordinates: [0, 0] }
    });
    try {
       await api.post(`/donations/foodDonation/${donation4._id}/offer-receiver`, { requestId: req6._id }, { headers: { Authorization: `Bearer ${donorToken}` } });
       console.log('FAIL: Expired food offer succeeded.');
    } catch (err) {
       if (err.response?.status === 400 && err.response.data.message.includes('expired')) {
          console.log('PASS: Expired food offer rejected.');
       } else {
          console.log('FAIL: Unexpected error for expired food:', err.response?.data?.message);
       }
    }

  } catch (err) {
    console.error('Fatal Test Error:', err);
  } finally {
    await cleanup();
  }
}

runTests();
