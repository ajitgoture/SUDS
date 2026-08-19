const { FoodDonation, ClothesDonation, BloodRequest, BloodBankInventory } = require('../models/Donation');
const User = require('../models/User');

/**
 * Calculates the great-circle distance between two points on the Earth.
 * @param {Number} lat1 
 * @param {Number} lon1 
 * @param {Number} lat2 
 * @param {Number} lon2 
 * @returns {Number} Distance in kilometers
 */
function calculateDistance(lat1, lon1, lat2, lon2) {
  if (!lat1 || !lon1 || !lat2 || !lon2) return Number.MAX_VALUE;

  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1); 
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * 
    Math.sin(dLon/2) * Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  const d = R * c; 
  return d;
}

function deg2rad(deg) {
  return deg * (Math.PI/180);
}

/**
 * Ranks available food donations for a given food request.
 * @param {Object} foodRequest 
 * @returns {Array} Sorted list of matched donations with scores
 */
async function rankFoodMatches(foodRequest) {
  // 1. Fetch available donations
  const availableDonations = await FoodDonation.find({
    status: { $in: ['VERIFIED', 'AVAILABLE'] },
    expiresAt: { $gt: new Date() } // Must not be expired
  }).populate('donor', 'name location');

  const matches = [];

  for (const donation of availableDonations) {
    // Basic category filter (if request is not 'any', must match veg/non-veg)
    if (foodRequest.foodType !== 'any' && donation.foodType !== foodRequest.foodType) {
      continue;
    }

    let score = 0;

    // Quantity Match
    if (donation.servingsCount >= foodRequest.servingsNeeded) {
      score += 30; // Perfect or excess quantity
    } else if (donation.servingsCount >= foodRequest.servingsNeeded * 0.5) {
      score += 15; // Covers at least half
    }

    // Distance Calculation
    let distance = Number.MAX_VALUE;
    if (foodRequest.location?.coordinates?.length === 2 && donation.pickupLocation?.coordinates?.length === 2) {
      distance = calculateDistance(
        foodRequest.location.coordinates[1], foodRequest.location.coordinates[0],
        donation.pickupLocation.coordinates[1], donation.pickupLocation.coordinates[0]
      );
      
      if (distance < 5) score += 40;
      else if (distance < 15) score += 20;
      else if (distance < 50) score += 5;
    }

    // Urgency
    if (foodRequest.urgency === 'emergency') score += 20;
    else if (foodRequest.urgency === 'high') score += 10;

    // Freshness/Expiry proximity (give priority to food expiring sooner so it doesn't waste)
    const timeToExpiryHrs = (new Date(donation.expiresAt) - new Date()) / (1000 * 60 * 60);
    if (timeToExpiryHrs < 4) score += 10;

    matches.push({
      donation,
      distance: distance === Number.MAX_VALUE ? null : distance.toFixed(2),
      score
    });
  }

  // Sort descending by score
  matches.sort((a, b) => b.score - a.score);
  return matches;
}

/**
 * Ranks available clothes donations for a given clothes request.
 * @param {Object} clothesRequest 
 * @returns {Array} Sorted list of matches
 */
async function rankClothesMatches(clothesRequest) {
  const availableDonations = await ClothesDonation.find({
    status: { $in: ['VERIFIED', 'AVAILABLE'] }
  });

  const matches = [];

  for (const donation of availableDonations) {
    // Strict gender check
    if (clothesRequest.genderType !== 'mixed' && donation.genderType !== 'mixed' && clothesRequest.genderType !== donation.genderType) {
      continue;
    }

    let score = 0;

    // Size Match
    const reqSizes = clothesRequest.sizesNeeded || [];
    const donSizes = donation.sizes || [];
    const intersectingSizes = reqSizes.filter(s => donSizes.includes(s));
    
    if (intersectingSizes.length > 0) score += 20;

    // Quantity
    if (donation.quantity >= clothesRequest.quantityNeeded) score += 30;
    else if (donation.quantity >= clothesRequest.quantityNeeded * 0.5) score += 15;

    // Distance
    let distance = Number.MAX_VALUE;
    if (clothesRequest.location?.coordinates?.length === 2 && donation.pickupLocation?.coordinates?.length === 2) {
      distance = calculateDistance(
        clothesRequest.location.coordinates[1], clothesRequest.location.coordinates[0],
        donation.pickupLocation.coordinates[1], donation.pickupLocation.coordinates[0]
      );
      
      if (distance < 10) score += 30;
      else if (distance < 30) score += 15;
    }

    // Urgency
    if (clothesRequest.urgency === 'emergency') score += 20;
    else if (clothesRequest.urgency === 'high') score += 10;

    matches.push({
      donation,
      distance: distance === Number.MAX_VALUE ? null : distance.toFixed(2),
      score
    });
  }

  matches.sort((a, b) => b.score - a.score);
  return matches;
}

/**
 * Checks Blood Bank availability first, then searches potential donors.
 * @param {Object} bloodRequest 
 * @returns {Object} { bankUnits: [...], potentialDonors: [...] }
 */
async function rankBloodMatches(bloodRequest) {
  // 1. Check Blood Bank Inventory First Priority
  const availableBankUnits = await BloodBankInventory.find({
    bloodGroup: bloodRequest.bloodGroup,
    status: 'AVAILABLE',
    expiryDate: { $gt: new Date() }
  }).populate('bloodBank', 'name location');

  // If Bank has enough, return immediately, no need to contact donors.
  if (availableBankUnits.length >= bloodRequest.unitsRequired) {
    return {
      source: 'BLOOD_BANK',
      message: 'Sufficient blood units available in registered blood banks.',
      units: availableBankUnits.slice(0, bloodRequest.unitsRequired)
    };
  }

  // 2. Insufficient bank units, search for eligible donors
  // Rules: Same blood group (for now strict match, can expand to compatible O- etc), Verified role, distance
  const potentialDonors = await User.find({
    role: 'donor',
    bloodGroup: bloodRequest.bloodGroup,
    emailVerified: true
  }).select('name bloodGroup location lastDonationDate');

  const matches = [];
  const requiredUnits = bloodRequest.unitsRequired - availableBankUnits.length;

  for (const donor of potentialDonors) {
    // Basic medical interval check (usually 90 days between donations)
    if (donor.lastDonationDate) {
      const daysSinceDonation = (new Date() - new Date(donor.lastDonationDate)) / (1000 * 60 * 60 * 24);
      if (daysSinceDonation < 90) continue; // Ineligible due to recency
    }

    let score = 0;
    let distance = Number.MAX_VALUE;

    if (bloodRequest.hospitalCoordinates?.length === 2 && donor.location?.coordinates?.length === 2) {
      distance = calculateDistance(
        bloodRequest.hospitalCoordinates[1], bloodRequest.hospitalCoordinates[0],
        donor.location.coordinates[1], donor.location.coordinates[0]
      );
      
      if (distance < 5) score += 50;
      else if (distance < 15) score += 30;
      else if (distance < 50) score += 10;
    }

    matches.push({
      donor,
      distance: distance === Number.MAX_VALUE ? null : distance.toFixed(2),
      score
    });
  }

  matches.sort((a, b) => b.score - a.score);

  return {
    source: 'DONOR_MATCHING',
    message: `Blood bank had ${availableBankUnits.length} units. Contacting potential donors for remaining ${requiredUnits} units. Final donor eligibility and transfusion compatibility must be confirmed by qualified medical professionals.`,
    bankUnitsAvailable: availableBankUnits,
    potentialDonors: matches
  };
}

/**
 * Ranks available NGOs for a given donation pickup.
 * @param {Object} donation 
 * @param {String} donationType 'FOOD' or 'CLOTHES'
 * @returns {Array} Sorted list of NGO matches
 */
async function rankNgoMatches(donation, donationType) {
  // Find verified NGOs supporting this category, who are ONLINE or AVAILABLE
  const ngos = await User.find({
    role: 'ngo',
    status: 'active',
    isVerified: true,
    'ngoProfile.categories': donationType.toLowerCase(),
    'ngoProfile.availability': { $in: ['ONLINE', 'AVAILABLE'] }
  });

  const matches = [];

  for (const ngo of ngos) {
    let score = 0;
    
    // Calculate Active Workload dynamically
    const activeAssignments = await require('../models/Donation').DonationMatch.countDocuments({
      ngo: ngo._id,
      status: { $in: ['ASSIGNED', 'ACCEPTED'] } // In-transit logic can map to ACCEPTED or active donation status
    });

    // Skip if max capacity reached
    if (activeAssignments >= (ngo.ngoProfile.maxActiveAssignments || 5)) continue;

    // Distance calculation
    let distance = Number.MAX_VALUE;
    if (donation.pickupLocation?.coordinates?.length === 2 && ngo.location?.coordinates?.length === 2) {
      distance = calculateDistance(
        donation.pickupLocation.coordinates[1], donation.pickupLocation.coordinates[0],
        ngo.location.coordinates[1], ngo.location.coordinates[0]
      );
      
      // Skip if outside operating radius
      if (distance > (ngo.ngoProfile.operatingRadius || 25)) continue;

      if (distance < 5) score += 40;
      else if (distance < 15) score += 20;
      else score += 5;
    }

    // Workload scoring (favor less busy NGOs)
    if (activeAssignments === 0) score += 30;
    else if (activeAssignments < 3) score += 15;

    // Availability scoring
    if (ngo.ngoProfile.availability === 'ONLINE') score += 10;

    // Rating scoring
    score += (ngo.ngoProfile.rating || 5) * 2;

    matches.push({
      ngo: {
        _id: ngo._id,
        name: ngo.name,
        availability: ngo.ngoProfile.availability,
        workload: activeAssignments,
        rating: ngo.ngoProfile.rating,
        serviceAreas: ngo.ngoProfile.serviceAreas
      },
      distance: distance === Number.MAX_VALUE ? null : distance.toFixed(2),
      score
    });
  }

  matches.sort((a, b) => b.score - a.score);

  if (matches.length === 0) {
    // Escalate: find any NGO regardless of radius or workload constraints
    for (const ngo of ngos) {
      matches.push({
        ngo: {
          _id: ngo._id,
          name: ngo.name,
          availability: ngo.ngoProfile.availability,
          workload: 'Escalated',
          rating: ngo.ngoProfile.rating,
          serviceAreas: ngo.ngoProfile.serviceAreas
        },
        distance: null, // Expanded radius
        score: -1
      });
    }
    return { matches, requiresAdminEscalation: true, expandedRadius: true };
  }

  return { matches, requiresAdminEscalation: false, expandedRadius: false };
}

/**
 * Ranks receiver matches for direct fallback (when NGO is unavailable)
 * @param {Object} donation 
 * @param {String} donationType 'FOOD' or 'CLOTHES'
 * @returns {Array} Sorted list of receiver requests
 */
async function rankReceiverMatchesForDonation(donation, donationType) {
  const User = require('../models/User');
  const { FoodRequest, ClothesRequest } = require('../models/Donation');
  const matches = [];

  if (donationType === 'FOOD') {
    const activeRequests = await FoodRequest.find({
      status: 'ACTIVE'
    }).populate('receiver', 'name isVerified organizationName');
    
    for (const req of activeRequests) {
      // Basic quantity filter: only match if donor provides at least 50% of needed, or request is small
      if (donation.servingsCount < (req.servingsNeeded * 0.5) && req.servingsNeeded > 10) continue;

      let score = 0;
      let distance = Number.MAX_VALUE;

      if (donation.pickupLocation?.coordinates?.length === 2 && req.location?.coordinates?.length === 2) {
        distance = calculateDistance(
          donation.pickupLocation.coordinates[1], donation.pickupLocation.coordinates[0],
          req.location.coordinates[1], req.location.coordinates[0]
        );
        if (distance > 30) continue; // Skip if too far for direct donor handoff
        if (distance < 5) score += 40;
        else if (distance < 10) score += 20;
        else score += 5;
      }

      if (req.urgency === 'emergency') score += 50;
      else if (req.urgency === 'high') score += 20;

      matches.push({
        request: {
          _id: req._id,
          receiverName: req.receiver.organizationName || req.receiver.name,
          needs: `${req.servingsNeeded} servings`,
          urgency: req.urgency,
          isVerified: req.receiver.isVerified
        },
        distance: distance === Number.MAX_VALUE ? null : distance.toFixed(2),
        score
      });
    }
  } else if (donationType === 'CLOTHES') {
    const activeRequests = await ClothesRequest.find({
      status: 'ACTIVE'
    }).populate('receiver', 'name isVerified organizationName');

    for (const req of activeRequests) {
      if (donation.category !== req.genderType && req.genderType !== 'mixed') continue;
      
      // Clothes Quantity Check: donor provides at least some
      if (donation.quantity < (req.quantityNeeded * 0.3) && req.quantityNeeded > 10) continue;
      
      let score = 0;
      let distance = Number.MAX_VALUE;

      if (donation.pickupLocation?.coordinates?.length === 2 && req.location?.coordinates?.length === 2) {
        distance = calculateDistance(
          donation.pickupLocation.coordinates[1], donation.pickupLocation.coordinates[0],
          req.location.coordinates[1], req.location.coordinates[0]
        );
        if (distance > 30) continue; 
        if (distance < 5) score += 40;
        else if (distance < 10) score += 20;
        else score += 5;
      }

      if (req.urgency === 'emergency') score += 50;
      else if (req.urgency === 'high') score += 20;

      matches.push({
        request: {
          _id: req._id,
          receiverName: req.receiver.organizationName || req.receiver.name,
          needs: `${req.quantityNeeded} items`,
          urgency: req.urgency,
          isVerified: req.receiver.isVerified
        },
        distance: distance === Number.MAX_VALUE ? null : distance.toFixed(2),
        score
      });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return matches;
}

module.exports = {
  rankFoodMatches,
  rankClothesMatches,
  rankBloodMatches,
  rankNgoMatches,
  calculateDistance
};
