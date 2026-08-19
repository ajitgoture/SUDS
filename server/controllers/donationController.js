const { FoodDonation, ClothesDonation, FoodRequest, ClothesRequest, BloodRequest, BloodDonorResponse, BloodBankInventory } = require('../models/Donation');
const User = require('../models/User');
const { AuditLog } = require('../models/Auxiliary');
const { transitionStatus } = require('../services/statusMachine');
const { enforceFreshness } = require('../services/foodFreshnessService');
const matchingService = require('../services/matchingService');
const mongoose = require('mongoose');

// Utility to strip sensitive info
const stripSensitiveInfo = (userObj) => {
  if (!userObj) return userObj;
  const safeObj = { ...userObj.toObject ? userObj.toObject() : userObj };
  delete safeObj.phone;
  delete safeObj.email;
  if (safeObj.location) {
    delete safeObj.location.coordinates;
  }
  return safeObj;
};

// Strict coordinate validation
const parseAndValidateCoords = (longitude, latitude) => {
  if (longitude === undefined || longitude === null || latitude === undefined || latitude === null) return null;
  const parsedLng = parseFloat(longitude);
  const parsedLat = parseFloat(latitude);
  if (
    isNaN(parsedLng) || isNaN(parsedLat) ||
    !isFinite(parsedLng) || !isFinite(parsedLat) ||
    parsedLng < -180 || parsedLng > 180 ||
    parsedLat < -90 || parsedLat > 90
  ) {
    throw new Error('Invalid coordinates. Latitude must be between -90 and 90, and longitude between -180 and 180.');
  }
  return [parsedLng, parsedLat];
};

// In-Memory Fallbacks for Development Only
const inMemoryFoodDonations = [];
const inMemoryClothesDonations = [];
const inMemoryBloodRequests = [];

function checkDb(res) {
  if (mongoose.connection.readyState !== 1) {
    if (process.env.NODE_ENV === 'production') {
      res.status(503).json({ success: false, message: 'Production Database connection unavailable.' });
      return false;
    } else {
      console.warn('[DEV] Using in-memory fallback due to missing DB connection.');
      return 'fallback';
    }
  }
  return 'db';
}

// ==========================================
// FOOD DONATION & REQUEST
// ==========================================
exports.donateFood = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { foodItems, foodType, servingsCount, preparationTime, expiryTime, storageCondition, address, longitude, latitude, photos } = req.body;
    let coords;
    try {
      coords = parseAndValidateCoords(longitude, latitude);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (dbState === 'db') {
      const donation = new FoodDonation({
        donor: req.user.id || req.user._id,
        foodItems, foodType, servingsCount, preparationTime, expiresAt: expiryTime,
        storageCondition,
        pickupLocation: {
          address,
          coordinates: coords || undefined
        },
        photos: photos || []
      });
      await donation.save();
      await transitionStatus(donation, 'FoodDonation', 'VERIFICATION_PENDING', req.user, 'Initial submission');
      await donation.save();
      return res.status(201).json({ success: true, donation });
    }

    const mockId = 'FOOD-DEV-' + Date.now();
    const donation = { _id: mockId, publicId: mockId, status: 'VERIFICATION_PENDING', donor: req.user, foodItems, foodType, servingsCount, expiresAt: expiryTime, createdAt: new Date() };
    inMemoryFoodDonations.unshift(donation);
    res.status(201).json({ success: true, donation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFoodDonations = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      let query = {};
      const userId = req.user.id || req.user._id;
      if (req.user.role === 'donor') query.donor = userId;
      
      let donations = await FoodDonation.find(query).populate('donor', 'name phone email location').sort({ createdAt: -1 });
      
      // Enforce freshness on-the-fly
      for (let don of donations) {
        await enforceFreshness(don, { _id: userId, role: 'system' });
      }

      if (req.user.role !== 'admin') {
        donations = donations.map(d => {
          const doc = d.toObject();
          if (String(doc.donor._id) !== String(userId)) {
            doc.donor = stripSensitiveInfo(doc.donor);
            // Hide exact pickup coordinates if not assigned
            if (doc.pickupLocation && (!doc.assignedNgo || String(doc.assignedNgo) !== String(userId))) {
               delete doc.pickupLocation.coordinates;
            }
          }
          return doc;
        });
      }

      return res.status(200).json({ success: true, donations });
    }
    let filtered = inMemoryFoodDonations;
    if (req.user.role === 'donor') filtered = filtered.filter(d => d.donor?.id === (req.user.id || req.user._id));
    res.status(200).json({ success: true, donations: filtered });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.requestFood = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { servingsNeeded, foodType, preferredTime, urgency, address, longitude, latitude } = req.body;
    let coords;
    try {
      coords = parseAndValidateCoords(longitude, latitude) || [];
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (dbState === 'db') {
      const request = new FoodRequest({
        receiver: req.user.id || req.user._id, servingsNeeded, foodType, preferredTime, urgency,
        location: { address, coordinates: coords }
      });
      await request.save();
      await transitionStatus(request, 'FoodRequest', 'VERIFICATION_PENDING', req.user, 'Initial submission');
      await request.save();
      return res.status(201).json({ success: true, request });
    }

    const mockId = 'FREQ-DEV-' + Date.now();
    res.status(201).json({ success: true, request: { _id: mockId, publicId: mockId, status: 'VERIFICATION_PENDING', receiver: req.user, servingsNeeded, foodType } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getFoodRequests = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      let requests = await FoodRequest.find({ ...(req.user.role === 'receiver' ? { receiver: req.user.id || req.user._id } : {}) })
        .populate('receiver', 'name phone email location').sort({ createdAt: -1 });
      
      if (req.user.role !== 'admin') {
        const userId = String(req.user.id || req.user._id);
        requests = requests.map(r => {
          const doc = r.toObject();
          if (String(doc.receiver._id) !== userId) {
            doc.receiver = stripSensitiveInfo(doc.receiver);
            if (doc.location) delete doc.location.coordinates;
          }
          return doc;
        });
      }
        
      return res.status(200).json({ success: true, requests });
    }
    res.status(200).json({ success: true, requests: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// CLOTHES DONATION & REQUEST
// ==========================================
exports.donateClothes = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { category, genderType, quantity, sizes, condition, description, address, longitude, latitude, photos } = req.body;
    if (quantity < 4) return res.status(400).json({ success: false, message: 'Minimum 4 items required.' });
    
    let coords;
    try {
      coords = parseAndValidateCoords(longitude, latitude);
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (dbState === 'db') {
      const donation = new ClothesDonation({
        donor: req.user.id || req.user._id, category, genderType, quantity, sizes: sizes || [],
        condition, description, photos: photos || [], pickupLocation: { address, coordinates: coords }
      });
      await donation.save();
      await transitionStatus(donation, 'ClothesDonation', 'VERIFICATION_PENDING', req.user, 'Initial submission');
      await donation.save();
      return res.status(201).json({ success: true, donation });
    }
    
    const mockId = 'CLOTH-DEV-' + Date.now();
    const donation = { _id: mockId, publicId: mockId, status: 'VERIFICATION_PENDING', donor: req.user, category, genderType, quantity, createdAt: new Date() };
    inMemoryClothesDonations.unshift(donation);
    res.status(201).json({ success: true, donation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getClothesDonations = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      let query = {};
      const userId = req.user.id || req.user._id;
      if (req.user.role === 'donor') query.donor = userId;
      let donations = await ClothesDonation.find(query).populate('donor', 'name phone email location').sort({ createdAt: -1 });
      if (req.user.role !== 'admin') {
        const userId = String(req.user.id || req.user._id);
        donations = donations.map(d => {
          const doc = d.toObject();
          if (String(doc.donor._id) !== userId) {
            doc.donor = stripSensitiveInfo(doc.donor);
            if (doc.pickupLocation && (!doc.assignedNgo || String(doc.assignedNgo) !== userId)) {
               delete doc.pickupLocation.coordinates;
            }
          }
          return doc;
        });
      }
      return res.status(200).json({ success: true, donations });
    }
    let filtered = inMemoryClothesDonations;
    if (req.user.role === 'donor') filtered = filtered.filter(d => d.donor?.id === (req.user.id || req.user._id));
    res.status(200).json({ success: true, donations: filtered });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.requestClothes = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { quantityNeeded, genderType, sizesNeeded, urgency, address, longitude, latitude } = req.body;
    let coords;
    try {
      coords = parseAndValidateCoords(longitude, latitude) || [];
    } catch (err) {
      return res.status(400).json({ success: false, message: err.message });
    }

    if (dbState === 'db') {
      const request = new ClothesRequest({
        receiver: req.user.id || req.user._id, quantityNeeded, genderType, sizesNeeded, urgency,
        location: { address, coordinates: coords }
      });
      await request.save();
      await transitionStatus(request, 'ClothesRequest', 'VERIFICATION_PENDING', req.user, 'Initial submission');
      await request.save();
      return res.status(201).json({ success: true, request });
    }

    const mockId = 'CREQ-DEV-' + Date.now();
    res.status(201).json({ success: true, request: { _id: mockId, publicId: mockId, status: 'VERIFICATION_PENDING', receiver: req.user, quantityNeeded, genderType } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getClothesRequests = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      let requests = await ClothesRequest.find({ ...(req.user.role === 'receiver' ? { receiver: req.user.id || req.user._id } : {}) })
        .populate('receiver', 'name phone email location').sort({ createdAt: -1 });
      
      if (req.user.role !== 'admin') {
        const userId = String(req.user.id || req.user._id);
        requests = requests.map(r => {
          const doc = r.toObject();
          if (String(doc.receiver._id) !== userId) {
            doc.receiver = stripSensitiveInfo(doc.receiver);
            if (doc.location) delete doc.location.coordinates;
          }
          return doc;
        });
      }
      return res.status(200).json({ success: true, requests });
    }
    res.status(200).json({ success: true, requests: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// BLOOD WORKFLOWS
// ==========================================
exports.requestBlood = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { patientName, bloodGroup, unitsRequired, hospitalName, hospitalAddress, doctorName, doctorContact, requiredTime, emergencyLevel, verificationDocument } = req.body;

    if (dbState === 'db') {
      const request = new BloodRequest({
        receiver: req.user.id || req.user._id, patientName, bloodGroup, unitsRequired, hospitalName, hospitalAddress,
        doctorName, doctorContact, requiredTime, emergencyLevel, verificationDocument
      });
      await request.save();
      await transitionStatus(request, 'BloodRequest', 'DOCUMENT_VERIFICATION', req.user, 'Initial request');
      await request.save();
      
      // Removed auto-check here. Verification must happen first before Blood Bank Check.
      return res.status(201).json({ success: true, request });
    }

    const mockId = 'BLOOD-DEV-' + Date.now();
    const request = { _id: mockId, publicId: mockId, status: 'DOCUMENT_VERIFICATION', receiver: req.user, patientName, bloodGroup, unitsRequired, hospitalName, createdAt: new Date() };
    inMemoryBloodRequests.unshift(request);
    res.status(201).json({ success: true, request });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBloodRequests = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      let query = {};
      const userId = req.user.id || req.user._id;
      if (req.user.role === 'receiver') query.receiver = userId;
      if (req.user.role === 'hospital') query.receiver = userId; // Hospitals can view their requests
      // High emergency sorted first
      let requests = await BloodRequest.find(query).populate('receiver', 'name phone email location').sort({ emergencyLevel: -1, createdAt: -1 });
      
      if (req.user.role !== 'admin') {
        const userId = String(req.user.id || req.user._id);
        requests = requests.map(r => {
          const doc = r.toObject();
          if (String(doc.receiver._id) !== userId) {
            doc.receiver = stripSensitiveInfo(doc.receiver);
          }
          return doc;
        });
      }
      return res.status(200).json({ success: true, requests });
    }
    res.status(200).json({ success: true, requests: inMemoryBloodRequests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBloodEmergencyFeed = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      // Find all DONOR_MATCHING requests
      const requests = await BloodRequest.find({ status: 'DONOR_MATCHING' })
        .populate('receiver', 'name') // Do NOT populate phone for privacy
        .select('-doctorContact -hospitalAddress') // Strip sensitive info from public feed
        .sort({ emergencyLevel: -1, createdAt: -1 });
      return res.status(200).json({ success: true, requests });
    }
    res.status(200).json({ success: true, requests: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.respondToBloodRequest = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      const { id } = req.params; // Blood request ID
      const { availability, idempotencyKey } = req.body;
      
      const request = await BloodRequest.findById(id);
      if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

      // Idempotency check
      if (idempotencyKey) {
        const existing = await BloodDonorResponse.findOne({ bloodRequest: id, donor: req.user.id || req.user._id });
        if (existing) return res.status(200).json({ success: true, response: existing, message: 'Already responded' });
      }

      // Create donor response
      const response = new BloodDonorResponse({
        bloodRequest: id,
        donor: req.user.id || req.user._id,
        availability,
        hospitalReviewStatus: 'PENDING'
      });
      await response.save();
      
      const notificationService = require('../services/notificationService');
      await notificationService.sendNotification({
        recipient: request.receiver,
        category: 'blood',
        title: 'New Blood Donor Response',
        message: 'A potential donor has responded to your blood request. Please review their details and accept/decline.',
        relatedId: request._id,
        idempotencyKey: `blood_response_${response._id}`
      });

      return res.status(201).json({ success: true, response });
    }
    res.status(201).json({ success: true, message: 'Fallback OK' });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'You have already responded to this request.' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getDonorResponses = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { id } = req.params; // request id
    if (dbState === 'db') {
      const request = await BloodRequest.findById(id);
      if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
      
      const isAuthorized = request.receiver.toString() === (req.user.id || req.user._id).toString() || req.user.role === 'admin';
      
      let responses = await BloodDonorResponse.find({ bloodRequest: id }).populate('donor', 'name phone location donorProfile email');

      if (!isAuthorized) {
        return res.status(403).json({ success: false, message: 'Not authorized to view these responses' });
      }

      // Strip sensitive information if not yet ACCEPTED by hospital
      const safeResponses = responses.map(r => {
        const doc = r.toObject();
        if (doc.hospitalReviewStatus !== 'ACCEPTED') {
          if (doc.donor) {
            delete doc.donor.phone;
            delete doc.donor.email;
            // Provide approximate distance logic later if needed, for now strip exact coords
            if (doc.donor.location) delete doc.donor.location.coordinates;
          }
        }
        return doc;
      });

      return res.status(200).json({ success: true, responses: safeResponses });
    }
    res.status(200).json({ success: true, responses: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.reviewDonorResponse = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { responseId } = req.params;
    const { action, reason } = req.body; // 'ACCEPT' or 'REJECT'
    
    if (dbState === 'db') {
      const response = await BloodDonorResponse.findById(responseId).populate('bloodRequest');
      if (!response) return res.status(404).json({ success: false, message: 'Response not found' });
      
      if (response.bloodRequest.receiver.toString() !== (req.user.id || req.user._id).toString() && req.user.role !== 'admin') {
         return res.status(403).json({ success: false, message: 'Unauthorized' });
      }

      if (action === 'ACCEPT') {
        response.hospitalReviewStatus = 'ACCEPTED';
        response.status = 'SCREENING_PENDING';
      } else if (action === 'REJECT') {
        if (!reason) return res.status(400).json({ success: false, message: 'Rejection reason is required' });
        response.hospitalReviewStatus = 'REJECTED';
        response.status = 'REJECTED';
      } else {
        return res.status(400).json({ success: false, message: 'Invalid action' });
      }

      await response.save();
      
      const { AuditLog } = require('../models/Auxiliary');
      await AuditLog.create({ actor: req.user.id || req.user._id, role: req.user.role, action: `DONOR_RESPONSE_${action}`, entityType: 'BloodDonorResponse', entityId: response._id, reason });

      const notificationService = require('../services/notificationService');
      await notificationService.sendNotification({
        recipient: response.donor,
        category: 'blood',
        title: 'Blood Donor Response Reviewed',
        message: `The hospital has ${action.toLowerCase()} your response. ${action === 'ACCEPT' ? 'Please log in to see authorized contact info.' : ''}`,
        relatedId: response._id,
        idempotencyKey: `blood_review_${response._id}_${action}`
      });

      return res.status(200).json({ success: true, response });
    }
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.scheduleDonation = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { responseId } = req.params;
    const { appointmentDate } = req.body;
    
    if (dbState === 'db') {
      const response = await BloodDonorResponse.findById(responseId);
      if (!response) return res.status(404).json({ success: false, message: 'Response not found' });
      
      if (response.hospitalReviewStatus !== 'ACCEPTED') {
         return res.status(400).json({ success: false, message: 'Donor must be accepted first' });
      }
      
      if (response.status === 'REJECTED') {
         return res.status(400).json({ success: false, message: 'Cannot schedule a rejected donor' });
      }

      response.status = 'DONATION_SCHEDULED';
      response.appointmentDate = new Date(appointmentDate);
      await response.save();

      const notificationService = require('../services/notificationService');
      await notificationService.sendNotification({
        recipient: response.donor,
        category: 'blood',
        title: 'Blood Donation Scheduled',
        message: `Your blood donation appointment has been scheduled for ${new Date(response.appointmentDate).toLocaleDateString()}.`,
        relatedId: response._id,
        idempotencyKey: `blood_scheduled_${response._id}`
      });

      return res.status(200).json({ success: true, response });
    }
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.collectDonation = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { responseId } = req.params;
    
    if (dbState === 'db') {
      const response = await BloodDonorResponse.findById(responseId).populate('bloodRequest');
      if (!response) return res.status(404).json({ success: false, message: 'Response not found' });
      
      if (response.status !== 'DONATION_SCHEDULED' && response.status !== 'SCREENING_PENDING') {
         return res.status(400).json({ success: false, message: 'Invalid status for collection' });
      }

      // Ensure we don't double count fulfilledUnits
      const request = response.bloodRequest;
      if (request.fulfilledUnits < request.unitsRequired) {
        request.fulfilledUnits += 1;
        await request.save();
      }

      // Transition the response properly using the state machine
      await transitionStatus(response, 'BloodDonorResponse', 'DONATION_COLLECTED', req.user, 'Blood unit collected successfully');
      await response.save();

      // If requirements are met, transition the main BloodRequest properly
      if (request.fulfilledUnits + request.reservedUnits >= request.unitsRequired && request.status !== 'REQUEST_COMPLETED') {
         await transitionStatus(request, 'BloodRequest', 'REQUEST_COMPLETED', req.user, 'All required blood units collected');
         await request.save();
      }

      return res.status(200).json({ success: true, response, request });
    }
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Document Verification Endpoint (Admin only)
exports.verifyBloodRequest = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { id } = req.params;
    const { isVerified, rejectionReason } = req.body;
    
    const request = await BloodRequest.findById(id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    
    // Only Admin or Authorized Hospital Role
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (isVerified) {
      await transitionStatus(request, 'BloodRequest', 'VERIFIED', req.user, 'Document Verification Passed');
      await request.save();

      // Proceed to Blood Bank Check
      const bloodService = require('../services/bloodService');
      await bloodService.performBloodBankCheck(request._id, req.user);
    } else {
      await transitionStatus(request, 'BloodRequest', 'REJECTED', req.user, rejectionReason || 'Verification Failed');
      await request.save();
    }
    
    return res.status(200).json({ success: true, message: isVerified ? 'Verified and Bank Checked' : 'Rejected' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// CENTRAL STATUS UPDATER (Using Status Machine)
// ==========================================
exports.updateStatus = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { type, id } = req.params; // type: foodDonation, foodRequest, clothesDonation, bloodRequest
    const { newStatus, reason } = req.body;
    
    if (dbState === 'db') {
      let document, entityType;
      if (type === 'foodDonation') { document = await FoodDonation.findById(id); entityType = 'FoodDonation'; }
      else if (type === 'foodRequest') { document = await FoodRequest.findById(id); entityType = 'FoodRequest'; }
      else if (type === 'clothesDonation') { document = await ClothesDonation.findById(id); entityType = 'ClothesDonation'; }
      else if (type === 'bloodRequest') { document = await BloodRequest.findById(id); entityType = 'BloodRequest'; }
      else if (type === 'bloodResponse') { document = await BloodDonorResponse.findById(id); entityType = 'BloodDonorResponse'; }
      
      if (!document) return res.status(404).json({ success: false, message: 'Document not found' });

      // STRICT RESOURCE & ACTION LEVEL AUTHORIZATION
      let isAuthorized = false;
      const userId = String(req.user.id || req.user._id);
      const role = req.user.role;

      if (role === 'admin') {
        isAuthorized = true; // Admin can override
      } else if (entityType === 'FoodDonation' || entityType === 'ClothesDonation') {
        if (role === 'donor' && String(document.donor) === userId) isAuthorized = true;
        if (role === 'ngo' && document.assignedTo && String(document.assignedTo) === userId) isAuthorized = true;
      } else if (entityType === 'FoodRequest' || entityType === 'ClothesRequest') {
        if (role === 'receiver' && String(document.receiver) === userId) isAuthorized = true;
        if (role === 'ngo' && document.assignedTo && String(document.assignedTo) === userId) isAuthorized = true;
      } else if (entityType === 'BloodRequest') {
        if (role === 'receiver' && String(document.receiver) === userId) isAuthorized = true;
        if (role === 'hospital' || role === 'blood_bank') isAuthorized = true; // Authorized reviewers
      } else if (entityType === 'BloodDonorResponse') {
         if (role === 'donor' && String(document.donor) === userId) isAuthorized = true;
         if (role === 'hospital') isAuthorized = true;
      }

      if (!isAuthorized) {
        return res.status(403).json({ success: false, message: 'Unauthorized to modify this specific resource.' });
      }

      await transitionStatus(document, entityType, newStatus, req.user, reason);
      await document.save();

      return res.status(200).json({ success: true, document });
    }

    res.status(200).json({ success: true, message: `Fallback status updated to ${newStatus}` });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message }); // 400 for invalid transitions
  }
};

exports.getMatches = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { type, id } = req.query; // type: food, clothes, blood
    if (dbState === 'db') {
      if (type === 'food') {
        const reqDoc = await FoodRequest.findById(id);
        let matches = await matchingService.rankFoodMatches(reqDoc);
        matches = matches.map(m => {
          const mObj = m.donation.toObject ? m.donation.toObject() : m.donation;
          if (mObj.donor) mObj.donor = stripSensitiveInfo(mObj.donor);
          if (mObj.pickupLocation) delete mObj.pickupLocation.coordinates;
          return { ...m, donation: mObj };
        });
        return res.status(200).json({ success: true, matches });
      } else if (type === 'clothes') {
        const reqDoc = await ClothesRequest.findById(id);
        let matches = await matchingService.rankClothesMatches(reqDoc);
        matches = matches.map(m => {
          const mObj = m.donation.toObject ? m.donation.toObject() : m.donation;
          if (mObj.donor) mObj.donor = stripSensitiveInfo(mObj.donor);
          if (mObj.pickupLocation) delete mObj.pickupLocation.coordinates;
          return { ...m, donation: mObj };
        });
        return res.status(200).json({ success: true, matches });
      } else if (type === 'blood') {
        const reqDoc = await BloodRequest.findById(id);
        let matchData = await matchingService.rankBloodMatches(reqDoc);
        if (matchData.donors) {
          matchData.donors = matchData.donors.map(d => {
            const dObj = d.donor.toObject ? d.donor.toObject() : d.donor;
            const stripped = stripSensitiveInfo(dObj);
            return { ...d, donor: stripped };
          });
        }
        return res.status(200).json({ success: true, matchData });
      } else if (type === 'ngo') {
        const { donationType } = req.query; // 'FOOD' or 'CLOTHES'
        const reqDoc = donationType === 'FOOD' ? await FoodDonation.findById(id) : await ClothesDonation.findById(id);
        if (!reqDoc) return res.status(404).json({ success: false, message: 'Donation not found' });
        const matchData = await matchingService.rankNgoMatches(reqDoc, donationType);
        return res.status(200).json({ success: true, ...matchData });
      } else if (type === 'receiver') {
        // Direct Donor -> Receiver Fallback
        const { donationType } = req.query; // 'FOOD' or 'CLOTHES'
        const reqDoc = donationType === 'FOOD' ? await FoodDonation.findById(id) : await ClothesDonation.findById(id);
        if (!reqDoc) return res.status(404).json({ success: false, message: 'Donation not found' });
        
        // Authorization
        if (req.user.role !== 'donor' || String(reqDoc.donor) !== String(req.user.id || req.user._id)) {
           return res.status(403).json({ success: false, message: 'Unauthorized' });
        }

        // Verify NGO is genuinely unavailable before allowing receiver fallback
        const ngoCheck = await matchingService.rankNgoMatches(reqDoc, donationType);
        if (!ngoCheck.requiresAdminEscalation) {
           return res.status(400).json({ success: false, message: 'NGO logistics are available. Cannot use direct fallback.' });
        }
        
        let matches = await matchingService.rankReceiverMatchesForDonation(reqDoc, donationType);
        matches = matches.map(m => {
           const mObj = m.request.toObject ? m.request.toObject() : m.request;
           if (mObj.receiver) mObj.receiver = stripSensitiveInfo(mObj.receiver);
           if (mObj.location) delete mObj.location.coordinates;
           return { ...m, request: mObj };
        });
        return res.status(200).json({ success: true, matches });
      }
    }
    res.status(200).json({ success: true, matches: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// DIRECT DONOR -> RECEIVER OFFER SYSTEM
// ==========================================
exports.offerReceiver = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { type, id } = req.params; // type: foodDonation, clothesDonation
    const { requestId } = req.body;
    
    if (dbState === 'db') {
      const { FoodDonation, ClothesDonation, FoodRequest, ClothesRequest, DonationMatch } = require('../models/Donation');
      let donation, request, entityType;
      
      if (type === 'foodDonation') {
        donation = await FoodDonation.findById(id);
        request = await FoodRequest.findById(requestId);
        entityType = 'FoodDonation';
        
        // Freshness Check
        const { calculateFreshness } = require('../services/foodFreshnessService');
        const freshnessStatus = calculateFreshness(donation);
        if (freshnessStatus === 'EXPIRED') {
          return res.status(400).json({ success: false, message: 'This food donation has expired and cannot be offered.' });
        }
      } else if (type === 'clothesDonation') {
        donation = await ClothesDonation.findById(id);
        request = await ClothesRequest.findById(requestId);
        entityType = 'ClothesDonation';
      }

      if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
      if (!request) return res.status(404).json({ success: false, message: 'Request not found' });

      // Auth Check: Only the donor can offer it
      if (req.user.role !== 'donor' || String(donation.donor) !== String(req.user.id || req.user._id)) {
        return res.status(403).json({ success: false, message: 'Only the donor can directly offer this donation.' });
      }

      // Check Donation Status (Must be VERIFIED)
      if (donation.status !== 'VERIFIED') {
        return res.status(400).json({ success: false, message: `Donation must be VERIFIED to offer. Current status is ${donation.status}.` });
      }

      // Recheck NGO availability to prevent race condition
      const matchingService = require('../services/matchingService');
      const ngoCheck = await matchingService.rankNgoMatches(donation, entityType.replace('Donation', '').toUpperCase());
      if (!ngoCheck.requiresAdminEscalation) {
        return res.status(400).json({ success: false, message: 'NGO logistics are now available. Please use the normal NGO flow.' });
      }

      // Check Request Status
      if (request.status !== 'ACTIVE') {
        return res.status(400).json({ success: false, message: 'Receiver request is no longer ACTIVE.' });
      }

      // Idempotency / Duplicate Check & Concurrency Lock
      const existingMatch = await DonationMatch.findOne({
        donationId: donation._id,
        status: { $in: ['PROPOSED', 'ACCEPTED', 'ASSIGNED', 'COMPLETED'] }
      });
      if (existingMatch) {
        return res.status(409).json({ success: false, message: 'This donation is already matched or has a pending offer.' });
      }

      // Atomic lock on Donation to prevent race conditions
      let updateRes;
      if (type === 'foodDonation') {
        updateRes = await FoodDonation.updateOne({ _id: donation._id, status: 'VERIFIED' }, { $set: { status: 'MATCHING' } });
      } else {
        updateRes = await ClothesDonation.updateOne({ _id: donation._id, status: 'VERIFIED' }, { $set: { status: 'MATCHING' } });
      }
      
      if (updateRes.modifiedCount === 0) {
        return res.status(409).json({ success: false, message: 'This donation is currently being matched by another process.' });
      }
      
      // Revert in-memory status so transitionStatus works
      donation.status = 'VERIFIED';

      // 1. Create PROPOSED Match
      const match = await DonationMatch.create({
        donationType: entityType.replace('Donation', '').toUpperCase(),
        donationId: donation._id,
        requestId: request._id,
        donor: donation.donor,
        receiver: request.receiver,
        assignedBy: req.user.id || req.user._id,
        status: 'PROPOSED'
      });

      // 2. Transition Donation Status to MATCHING
      await transitionStatus(donation, entityType, 'MATCHING', req.user, 'Donor sent offer directly to Receiver');
      await donation.save();

      // 3. Notify Receiver
      const notificationService = require('../services/notificationService');
      await notificationService.sendNotification({
        recipient: request.receiver,
        category: entityType.replace('Donation', '').toLowerCase(),
        title: 'Donation Offer Received',
        message: 'A donor has offered a donation that matches your request.',
        relatedId: donation._id,
        idempotencyKey: `receiver_offer_${match._id}`
      });

      return res.status(200).json({ success: true, message: 'Donation offer sent successfully.', match });
    }

    return res.status(200).json({ success: true, message: 'Fallback offer sent' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.respondToReceiverOffer = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { matchId } = req.params;
    const { response } = req.body; // 'ACCEPT' or 'DECLINE'
    
    if (dbState === 'db') {
      const { DonationMatch, FoodDonation, ClothesDonation, FoodRequest, ClothesRequest } = require('../models/Donation');
      const match = await DonationMatch.findById(matchId);
      if (!match) return res.status(404).json({ success: false, message: 'Match not found.' });
      
      // Security Check
      if (req.user.role !== 'receiver' || String(match.receiver) !== String(req.user.id || req.user._id)) {
        return res.status(403).json({ success: false, message: 'Only the designated receiver can respond to this offer.' });
      }

      if (match.status !== 'PROPOSED') {
        return res.status(400).json({ success: false, message: `Match is not in PROPOSED state (Current: ${match.status}).` });
      }

      const entityType = match.donationType === 'FOOD' ? 'FoodDonation' : 'ClothesDonation';
      const requestType = match.donationType === 'FOOD' ? 'FoodRequest' : 'ClothesRequest';
      const donation = match.donationType === 'FOOD' ? await FoodDonation.findById(match.donationId) : await ClothesDonation.findById(match.donationId);
      const request = match.donationType === 'FOOD' ? await FoodRequest.findById(match.requestId) : await ClothesRequest.findById(match.requestId);

      if (!donation || !request) return res.status(404).json({ success: false, message: 'Related records not found.' });

      if (response === 'ACCEPT') {
        // Atomic Verify: Make sure donation hasn't been assigned elsewhere
        if (donation.status !== 'MATCHING' && donation.status !== 'VERIFIED') {
          return res.status(409).json({ success: false, message: 'Donation is no longer available.' });
        }

        // 1. Mark match ACCEPTED
        match.status = 'ACCEPTED';
        match.acceptedAt = new Date();
        await match.save();

        // 2. Clear any other PROPOSED matches for this donation to prevent duplicate acceptances
        await DonationMatch.updateMany(
          { donationId: donation._id, status: 'PROPOSED', _id: { $ne: match._id } },
          { $set: { status: 'CANCELLED' } }
        );

        // 3. Update Donation
        donation.assignedReceiver = match.receiver;
        await transitionStatus(donation, entityType, 'ASSIGNED', req.user, 'Receiver accepted direct offer');
        await donation.save();

        // 4. Update Request
        await transitionStatus(request, requestType, 'MATCHED', req.user, 'Matched directly with Donor');
        await request.save();

        // 5. Notify Donor
        const notificationService = require('../services/notificationService');
        await notificationService.sendNotification({
          recipient: donation.donor,
          category: match.donationType.toLowerCase(),
          title: 'Offer Accepted',
          message: 'The receiver accepted your donation. Please coordinate the handover.',
          relatedId: donation._id,
          idempotencyKey: `receiver_offer_accepted_${match._id}`
        });

        return res.status(200).json({ success: true, message: 'Donation accepted successfully.', match });

      } else if (response === 'DECLINE') {
        match.status = 'REJECTED';
        match.rejectedAt = new Date();
        await match.save();

        // Only revert donation to VERIFIED if no other PROPOSED matches exist
        const pendingOffers = await DonationMatch.countDocuments({ donationId: donation._id, status: 'PROPOSED' });
        if (pendingOffers === 0 && donation.status === 'MATCHING') {
           await transitionStatus(donation, entityType, 'VERIFIED', req.user, 'Receiver declined offer, returned to verified pool');
           await donation.save();
        }

        // Notify Donor
        const notificationService = require('../services/notificationService');
        await notificationService.sendNotification({
          recipient: donation.donor,
          category: match.donationType.toLowerCase(),
          title: 'Offer Declined',
          message: 'The receiver declined the donation.',
          relatedId: donation._id,
          idempotencyKey: `receiver_offer_rejected_${match._id}`
        });

        return res.status(200).json({ success: true, message: 'Donation declined.' });
      }
      
      return res.status(400).json({ success: false, message: 'Invalid response action.' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPendingOffers = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      const { DonationMatch } = require('../models/Donation');
      const offers = await DonationMatch.find({
        receiver: req.user.id || req.user._id,
        status: 'PROPOSED'
      }).populate('donationId');
      
      return res.status(200).json({ success: true, offers });
    }
    return res.status(200).json({ success: true, offers: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// BLOOD BANK INVENTORY API
// ==========================================
exports.getInventory = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    if (dbState === 'db') {
      const inventory = await BloodBankInventory.find().populate('bloodBank', 'name');
      return res.status(200).json({ success: true, inventory });
    }
    res.status(200).json({ success: true, inventory: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.addInventory = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { bloodGroup, unitId, collectionDate, expiryDate } = req.body;
    if (dbState === 'db') {
      let finalExpiryDate = new Date(expiryDate);
      finalExpiryDate.setHours(23, 59, 59, 999);

      const unit = new BloodBankInventory({ bloodBank: req.user.id || req.user._id, bloodGroup, unitId, collectionDate, expiryDate: finalExpiryDate });
      await unit.save();
      
      const { AuditLog } = require('../models/Auxiliary');
      await AuditLog.create({ actor: req.user.id || req.user._id, role: req.user.role, action: 'INVENTORY_CREATED', entityType: 'BloodBankInventory', entityId: unit._id });
      
      return res.status(201).json({ success: true, unit });
    }
    res.status(201).json({ success: true, message: 'Fallback inventory added' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.issueInventory = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { id } = req.params;
    if (dbState === 'db') {
      const unit = await BloodBankInventory.findById(id);
      if (!unit) return res.status(404).json({ success: false, message: 'Unit not found' });
      
      if (unit.status !== 'RESERVED') {
        return res.status(400).json({ success: false, message: 'Unit must be RESERVED before issuance' });
      }

      unit.status = 'ISSUED';
      unit.issuedAt = new Date();
      await unit.save();

      const { AuditLog } = require('../models/Auxiliary');
      await AuditLog.create({ actor: req.user.id || req.user._id, role: req.user.role, action: 'INVENTORY_ISSUED', entityType: 'BloodBankInventory', entityId: unit._id, reason: `Issued for BloodRequest ${unit.reservedFor}` });
      
      const socketService = require('../services/socketService');
      socketService.emitToRoom('hospital', 'blood_unit_issued', { unit });
      socketService.emitToRoom('blood_bank', 'blood_unit_issued', { unit });

      return res.status(200).json({ success: true, unit });
    }
    res.status(200).json({ success: true, message: 'Fallback issued' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.useInventory = async (req, res) => {
  const dbState = checkDb(res);
  if (!dbState) return;
  try {
    const { id } = req.params;
    if (dbState === 'db') {
      const unit = await BloodBankInventory.findById(id);
      if (!unit) return res.status(404).json({ success: false, message: 'Unit not found' });
      
      if (unit.status !== 'ISSUED') {
        return res.status(400).json({ success: false, message: 'Unit must be ISSUED before it can be marked USED' });
      }

      unit.status = 'USED';
      unit.usedAt = new Date();
      await unit.save();

      const { AuditLog } = require('../models/Auxiliary');
      await AuditLog.create({ actor: req.user.id || req.user._id, role: req.user.role, action: 'INVENTORY_USED', entityType: 'BloodBankInventory', entityId: unit._id });

      const socketService = require('../services/socketService');
      socketService.emitToRoom('hospital', 'blood_unit_used', { unit });
      socketService.emitToRoom('blood_bank', 'blood_unit_used', { unit });

      return res.status(200).json({ success: true, unit });
    }
    res.status(200).json({ success: true, message: 'Fallback used' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
