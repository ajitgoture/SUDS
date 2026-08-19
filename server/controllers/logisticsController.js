const { FoodDonation, ClothesDonation, DonationMatch } = require('../models/Donation');
const { AuditLog } = require('../models/Auxiliary');
const { transitionStatus } = require('../services/statusMachine');
const mongoose = require('mongoose');

// Helper to get collection by type
const getModel = (type) => {
  if (type === 'FoodDonation') return FoodDonation;
  if (type === 'ClothesDonation') return ClothesDonation;
  return null;
};

// ==========================================
// ADMIN: ASSIGN NGO
// ==========================================
exports.adminAssignNgo = async (req, res) => {
  try {
    const { donationId, entityType, ngoId, matchScore, distanceKm } = req.body;
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, message: 'Fallback Assignment created', match: { _id: 'DEV', ngo: ngoId, status: 'ASSIGNED' } });
    }
    
    const Model = getModel(entityType);
    if (!Model) return res.status(400).json({ success: false, message: 'Invalid entity type' });

    const donation = await Model.findById(donationId);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });

    // Ensure status is matching or verified before assignment
    if (donation.status === 'VERIFIED') {
      await transitionStatus(donation, entityType, 'MATCHING', req.user, 'System initiating assignment');
    }

    // Assign NGO
    donation.assignedNgo = ngoId;
    await transitionStatus(donation, entityType, 'ASSIGNED', req.user, 'Admin assigned NGO');
    await donation.save();

    // Create DonationMatch Record
    const match = await DonationMatch.create({
      donationType: entityType.replace('Donation', '').toUpperCase(),
      donationId,
      requestId: donationId, // Simplified for direct donation without explicit receiver request
      donor: donation.donor,
      ngo: ngoId,
      assignedBy: req.user._id || req.user.id,
      matchScore: matchScore || 0,
      distanceKm: distanceKm || 0,
      status: 'ASSIGNED'
    });

    res.status(200).json({ success: true, donation, match });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// NGO: RESPOND TO ASSIGNMENT (ACCEPT/REJECT)
// ==========================================
exports.respondToAssignment = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, message: 'Fallback Assignment Responded' });
    }
    const { matchId, response, reason } = req.body; // response: 'ACCEPT' or 'REJECT'
    
    const match = await DonationMatch.findById(matchId);
    if (!match) return res.status(404).json({ success: false, message: 'Match record not found' });

    if (match.ngo.toString() !== (req.user.id || req.user._id).toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const entityType = match.donationType === 'FOOD' ? 'FoodDonation' : 'ClothesDonation';
    const Model = getModel(entityType);
    const donation = await Model.findById(match.donationId);

    if (response === 'ACCEPT') {
      match.status = 'ACCEPTED';
      match.acceptedAt = new Date();
      await match.save();

      if (donation && donation.status === 'ASSIGNED') {
        await transitionStatus(donation, entityType, 'ACCEPTED', req.user, 'NGO accepted assignment');
        await donation.save();
      }

      return res.status(200).json({ success: true, message: 'Assignment accepted', match });
    } else if (response === 'REJECT') {
      if (!reason) return res.status(400).json({ success: false, message: 'Rejection reason is required' });
      
      match.status = 'REJECTED';
      match.rejectedAt = new Date();
      match.rejectionReason = reason;
      await match.save();

      if (donation) {
        // Return donation to MATCHING pool
        donation.assignedNgo = null;
        await transitionStatus(donation, entityType, 'MATCHING', req.user, `NGO rejected: ${reason}`);
        await donation.save();
      }

      return res.status(200).json({ success: true, message: 'Assignment rejected', match });
    }

    res.status(400).json({ success: false, message: 'Invalid response' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// NGO: PHYSICAL VERIFICATION ON PICKUP
// ==========================================
exports.verifyDonationPhysical = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, message: 'Fallback verified' });
    }
    const { donationId, entityType, isApproved, rejectionReason, actualQuantity, condition, freshnessObservation } = req.body;

    const Model = getModel(entityType);
    if (!Model) return res.status(400).json({ success: false, message: 'Invalid entity type' });

    const donation = await Model.findById(donationId);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });

    if (donation.assignedNgo?.toString() !== (req.user.id || req.user._id).toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized. Only assigned NGO can verify.' });
    }

    // Log the physical verification details
    donation.qualityVerification = {
      verifiedAt: new Date(),
      isApproved,
      rejectionReason,
      notes: `Qty: ${actualQuantity}, Cond: ${condition}, Obs: ${freshnessObservation || 'N/A'}`
    };

    if (!isApproved) {
      await transitionStatus(donation, entityType, 'REJECTED', req.user, `Physical verification failed: ${rejectionReason}`);
    }

    await donation.save();

    res.status(200).json({ success: true, donation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ==========================================
// NGO: GET CURRENT ASSIGNMENTS
// ==========================================
exports.getAssignments = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json({ success: true, assignments: [] });
    }
    const matches = await DonationMatch.find({
      ngo: req.user.id || req.user._id,
      status: { $in: ['ASSIGNED', 'ACCEPTED'] }
    }).sort({ createdAt: -1 });
    
    const populatedMatches = await Promise.all(matches.map(async (m) => {
      const matchObj = m.toObject();
      const Model = getModel(m.donationType === 'FOOD' ? 'FoodDonation' : 'ClothesDonation');
      if (Model) {
        matchObj.donationDetails = await Model.findById(m.donationId).populate('donor', 'name phone location');
      }
      return matchObj;
    }));

    res.status(200).json({ success: true, assignments: populatedMatches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
