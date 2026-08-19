const { FoodDonation } = require('../models/Donation');
const { transitionStatus } = require('./statusMachine');

/**
 * Calculates the freshness status of a food donation purely in-memory.
 * @param {Object} donation - The FoodDonation document
 * @returns {String} 'FRESH', 'EXPIRING_SOON', or 'EXPIRED'
 */
function calculateFreshness(donation) {
  if (!donation.expiresAt) return 'EXPIRED';

  const now = new Date();
  const expiresAt = new Date(donation.expiresAt);
  const timeRemainingMs = expiresAt - now;

  if (timeRemainingMs <= 0) {
    return 'EXPIRED';
  }

  // If less than 2 hours remaining, mark as expiring soon
  const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
  if (timeRemainingMs <= TWO_HOURS_MS) {
    return 'EXPIRING_SOON';
  }

  return 'FRESH';
}

/**
 * Checks a donation and forces it to EXPIRED status in the DB if it has expired.
 * This should be called before matching or assigning.
 * @param {Object} donation - The FoodDonation document
 * @param {Object} systemActor - System actor for AuditLog
 * @returns {Boolean} true if the item was expired and updated, false otherwise.
 */
async function enforceFreshness(donation, systemActor) {
  const freshness = calculateFreshness(donation);
  
  if (freshness === 'EXPIRED' && donation.status !== 'EXPIRED' && donation.status !== 'COMPLETED' && donation.status !== 'CANCELLED') {
    await transitionStatus(donation, 'FoodDonation', 'EXPIRED', systemActor, 'System detected expiry time passed');
    await donation.save();
    return true;
  }
  
  return false;
}

/**
 * Lightweight scheduled background job to clean up expired food globally.
 * Checks all active food donations.
 */
async function runFreshnessCron() {
  try {
    const activeDonations = await FoodDonation.find({
      status: { $nin: ['EXPIRED', 'COMPLETED', 'CANCELLED', 'REJECTED'] },
      expiresAt: { $lte: new Date() }
    });

    if (activeDonations.length > 0) {
      console.log(`[FreshnessCron] Found ${activeDonations.length} expired food donations. Marking them as EXPIRED...`);
      
      const systemActor = { _id: null, role: 'system' }; // Representing background system
      
      for (const donation of activeDonations) {
        await transitionStatus(donation, 'FoodDonation', 'EXPIRED', systemActor, 'Background cron detected expiry time passed');
        await donation.save();
      }
    }
  } catch (error) {
    console.error('[FreshnessCron] Error running cleanup job:', error);
  }
}

/**
 * Start the background freshness cron job
 */
function startFreshnessCron() {
  const intervalMinutes = process.env.FRESHNESS_CRON_MINUTES || 15;
  const intervalMs = intervalMinutes * 60 * 1000;
  
  console.log(`[FreshnessCron] Started. Running every ${intervalMinutes} minutes.`);
  setInterval(runFreshnessCron, intervalMs);
}

module.exports = {
  calculateFreshness,
  enforceFreshness,
  startFreshnessCron
};
