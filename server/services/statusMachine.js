const { AuditLog } = require('../models/Auxiliary');

/**
 * Define valid status transitions for different entities.
 * The key is the CURRENT state, the value is an array of ALLOWED NEXT states.
 */
const TRANSITIONS = {
  FoodDonation: {
    CREATED: ['VERIFICATION_PENDING', 'CANCELLED'],
    VERIFICATION_PENDING: ['VERIFIED', 'REJECTED', 'CANCELLED', 'EXPIRED'],
    VERIFIED: ['MATCHING', 'CANCELLED', 'EXPIRED'],
    MATCHING: ['ASSIGNED', 'VERIFIED', 'CANCELLED', 'EXPIRED'],
    ASSIGNED: ['ACCEPTED', 'MATCHING', 'CANCELLED', 'EXPIRED'], // MATCHING if unassigned
    ACCEPTED: ['IN_PROGRESS', 'ASSIGNED', 'CANCELLED'], // ASSIGNED if dropped
    IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
    COMPLETED: [],
    EXPIRED: [],
    REJECTED: [],
    CANCELLED: []
  },
  FoodRequest: {
    REQUESTED: ['VERIFICATION_PENDING', 'CANCELLED'],
    VERIFICATION_PENDING: ['ACTIVE', 'REJECTED', 'CANCELLED'],
    ACTIVE: ['MATCHED', 'CANCELLED', 'EXPIRED'],
    MATCHED: ['FULFILLED', 'ACTIVE', 'CANCELLED'],
    FULFILLED: ['COMPLETED'],
    COMPLETED: [],
    CANCELLED: [],
    EXPIRED: [],
    REJECTED: []
  },
  ClothesDonation: {
    CREATED: ['VERIFICATION_PENDING', 'CANCELLED'],
    VERIFICATION_PENDING: ['VERIFIED', 'REJECTED', 'CANCELLED'],
    VERIFIED: ['MATCHING', 'CANCELLED'],
    MATCHING: ['MATCHED', 'VERIFIED', 'CANCELLED'],
    MATCHED: ['ASSIGNED', 'MATCHING', 'CANCELLED'],
    ASSIGNED: ['PICKUP_PENDING', 'MATCHED', 'CANCELLED'],
    PICKUP_PENDING: ['IN_TRANSIT', 'CANCELLED'],
    IN_TRANSIT: ['DELIVERED', 'CANCELLED'],
    DELIVERED: ['RECEIVER_CONFIRMED'],
    RECEIVER_CONFIRMED: ['COMPLETED'],
    COMPLETED: [],
    REJECTED: [],
    CANCELLED: []
  },
  ClothesRequest: {
    REQUESTED: ['VERIFICATION_PENDING', 'CANCELLED'],
    VERIFICATION_PENDING: ['ACTIVE', 'REJECTED', 'CANCELLED'],
    ACTIVE: ['MATCHED', 'CANCELLED'],
    MATCHED: ['FULFILLED', 'ACTIVE', 'CANCELLED'],
    FULFILLED: ['COMPLETED'],
    COMPLETED: [],
    CANCELLED: [],
    REJECTED: []
  },
  BloodRequest: {
    CREATED: ['DOCUMENT_VERIFICATION', 'CANCELLED'],
    DOCUMENT_VERIFICATION: ['VERIFIED', 'REJECTED', 'CANCELLED'],
    VERIFIED: ['BLOOD_BANK_CHECK', 'CANCELLED'],
    BLOOD_BANK_CHECK: ['DONOR_MATCHING', 'FULFILLED', 'REQUEST_COMPLETED', 'CANCELLED'],
    DONOR_MATCHING: ['DONOR_RESPONDED', 'CANCELLED', 'EXPIRED'],
    DONOR_RESPONDED: ['HOSPITAL_REVIEW', 'DONOR_MATCHING', 'CANCELLED'],
    HOSPITAL_REVIEW: ['SCREENING_PENDING', 'DONOR_RESPONDED', 'CANCELLED'],
    SCREENING_PENDING: ['DONATION_SCHEDULED', 'CANCELLED', 'NOT_FULFILLED'],
    DONATION_SCHEDULED: ['DONATION_IN_PROGRESS', 'CANCELLED', 'NOT_FULFILLED'],
    DONATION_IN_PROGRESS: ['DONATION_COLLECTED', 'CANCELLED'],
    DONATION_COLLECTED: ['BLOOD_BANK_PROCESSING', 'FULFILLED', 'REQUEST_COMPLETED'],
    BLOOD_BANK_PROCESSING: ['FULFILLED', 'REQUEST_COMPLETED'],
    FULFILLED: ['REQUEST_COMPLETED'],
    REQUEST_COMPLETED: [],
    REJECTED: [],
    CANCELLED: [],
    EXPIRED: [],
    NOT_FULFILLED: []
  },
  BloodBankInventory: {
    AVAILABLE: ['RESERVED', 'ISSUED', 'USED', 'EXPIRED', 'QUARANTINED'],
    RESERVED: ['AVAILABLE', 'ISSUED', 'USED', 'EXPIRED'],
    ISSUED: ['USED', 'AVAILABLE'],
    USED: [],
    EXPIRED: [],
    QUARANTINED: ['AVAILABLE', 'EXPIRED']
  },
  BloodDonorResponse: {
    PENDING: ['HOSPITAL_REVIEW', 'DECLINED', 'EXPIRED'],
    HOSPITAL_REVIEW: ['HOSPITAL_ACCEPTED', 'HOSPITAL_REJECTED', 'CANCELLED'],
    HOSPITAL_ACCEPTED: ['SCREENING_PENDING', 'CANCELLED'],
    HOSPITAL_REJECTED: [],
    SCREENING_PENDING: ['DONATION_SCHEDULED', 'SCREENING_FAILED', 'CANCELLED'],
    SCREENING_FAILED: [],
    DONATION_SCHEDULED: ['DONATION_IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
    DONATION_IN_PROGRESS: ['DONATION_COLLECTED', 'CANCELLED'],
    DONATION_COLLECTED: [],
    NO_SHOW: [],
    DECLINED: [],
    CANCELLED: [],
    EXPIRED: []
  }
};

/**
 * Validates and applies a status transition.
 * @param {Object} document - The Mongoose document
 * @param {String} entityType - E.g., 'FoodDonation', 'BloodRequest'
 * @param {String} newStatus - The target status
 * @param {Object} actor - The user object triggering the transition
 * @param {String} reason - Optional reason for transition
 * @returns {Boolean} true if successful, throws Error if invalid
 */
async function transitionStatus(document, entityType, newStatus, actor, reason = '') {
  const currentStatus = document.status;

  const validTransitions = TRANSITIONS[entityType];
  if (!validTransitions) {
    throw new Error(`Invalid entity type for status transition: ${entityType}`);
  }

  const allowedNext = validTransitions[currentStatus];
  if (!allowedNext) {
    throw new Error(`Unknown current status '${currentStatus}' for entity ${entityType}`);
  }

  if (!allowedNext.includes(newStatus)) {
    throw new Error(`Invalid status transition for ${entityType}: Cannot change from ${currentStatus} to ${newStatus}`);
  }

  // Update document
  document.status = newStatus;
  
  if (!document.statusHistory) {
    document.statusHistory = [];
  }

  document.statusHistory.push({
    status: newStatus,
    changedBy: actor._id,
    timestamp: new Date(),
    reason: reason
  });

  // Log in AuditLog
  await AuditLog.create({
    actor: actor._id,
    role: actor.role || 'system',
    action: `STATUS_CHANGE_${newStatus}`,
    entityType: entityType,
    entityId: document._id,
    reason: reason,
    metadata: {
      previousStatus: currentStatus,
      newStatus: newStatus
    }
  });

  try {
    const socketService = require('./socketService');
    const notificationService = require('./notificationService');
    
    const eventPayload = {
      donationId: document._id,
      publicId: document.publicId || '',
      previousStatus: currentStatus,
      newStatus: newStatus,
      changedBy: { id: actor._id, name: actor.name, role: actor.role },
      timestamp: new Date()
    };

    // Emit to tracking room
    socketService.emitToRoom(`tracking:${document._id}`, 'donation_status_updated', eventPayload);

    // Also notify donor directly
    if (document.donor) {
      const donorId = document.donor._id ? document.donor._id.toString() : document.donor.toString();
      socketService.emitToUser(donorId, 'donation_status_updated', eventPayload);
      
      // We only send explicit "push" notification records for critical jumps, not every minor state
      if (['VERIFIED', 'ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'IN_TRANSIT', 'COMPLETED'].includes(newStatus)) {
        await notificationService.sendNotification({
          recipient: donorId,
          title: `Donation Update`,
          message: `Your donation is now ${newStatus.replace('_', ' ')}.`,
          category: entityType.toLowerCase().includes('food') ? 'food' : 'clothes',
          relatedId: document._id,
          priority: newStatus === 'COMPLETED' ? 'HIGH' : 'NORMAL',
          idempotencyKey: `${document._id}-status-${newStatus}-${donorId}`
        });
      }
    }

    // Notify assigned NGO if applicable
    if (document.assignedTo) {
      const ngoId = document.assignedTo._id ? document.assignedTo._id.toString() : document.assignedTo.toString();
      socketService.emitToUser(ngoId, 'donation_status_updated', eventPayload);
    }
  } catch(e) {
    console.error('Failed to dispatch status notifications:', e.message);
  }

  return true;
}

module.exports = {
  TRANSITIONS,
  transitionStatus
};
