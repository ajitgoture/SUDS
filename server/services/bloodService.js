const mongoose = require('mongoose');
const { BloodRequest, BloodBankInventory } = require('../models/Donation');
const { transitionStatus } = require('./statusMachine');
const { AuditLog } = require('../models/Auxiliary');

/**
 * Performs atomic blood bank inventory check and reservation.
 * Follows Phase 5 rules for Case A, B, C.
 */
async function performBloodBankCheck(bloodRequestId, actor) {
  const request = await BloodRequest.findById(bloodRequestId);
  if (!request) throw new Error('BloodRequest not found');

  if (request.status !== 'VERIFIED') {
    throw new Error('BloodRequest must be VERIFIED before Blood Bank Check');
  }

  await transitionStatus(request, 'BloodRequest', 'BLOOD_BANK_CHECK', actor, 'Starting inventory verification');
  await request.save();

  const required = request.unitsRequired - request.reservedUnits - request.fulfilledUnits;
  if (required <= 0) return request;

  let reservedCount = 0;

  try {
    // Fetch potential candidates
    const availableUnits = await BloodBankInventory.find({
      bloodGroup: request.bloodGroup,
      status: 'AVAILABLE',
      expiryDate: { $gt: new Date() }
    }).limit(required).lean().exec();

    // Atomically try to reserve each candidate
    for (let unit of availableUnits) {
      const updated = await BloodBankInventory.findOneAndUpdate(
        { _id: unit._id, status: 'AVAILABLE' },
        { $set: { status: 'RESERVED', reservedFor: request._id } },
        { new: true }
      );
      
      if (updated) {
        reservedCount++;
        await AuditLog.create({
          actor: actor._id, role: actor.role, action: 'INVENTORY_RESERVED',
          entityType: 'BloodBankInventory', entityId: unit._id,
          reason: `Reserved for BloodRequest ${request.publicId}`
        });
      }
    }

    request.reservedUnits += reservedCount;

    if (request.reservedUnits + request.fulfilledUnits >= request.unitsRequired) {
      // Case A: Sufficient Inventory
      await request.save();
    } else {
      // Case B or C: Partial or No Inventory
      await request.save();
      // Transition to DONOR_MATCHING
      await transitionStatus(request, 'BloodRequest', 'DONOR_MATCHING', actor, `Matching for remaining ${request.unitsRequired - request.reservedUnits} units`);
      await request.save();
      
      // Here we trigger matchingService to notify donors
      const matchingService = require('./matchingService');
      await matchingService.rankBloodMatches(request); 
    }
  } catch (err) {
    console.error('Blood Bank Check Failed:', err);
    throw err;
  }

  return request;
}

module.exports = {
  performBloodBankCheck
};
