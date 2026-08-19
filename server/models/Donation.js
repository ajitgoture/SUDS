const mongoose = require('mongoose');
const crypto = require('crypto');

function generatePublicId(prefix) {
  const year = new Date().getFullYear();
  const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${randomHex}`;
}

const statusHistorySchema = new mongoose.Schema({
  status: { type: String, required: true },
  changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  timestamp: { type: Date, default: Date.now },
  reason: String
}, { _id: false });

// ==========================================
// FOOD DONATION SCHEMA
// ==========================================
const FoodDonationSchema = new mongoose.Schema({
  publicId: { type: String, unique: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  foodItems: { type: String, required: true },
  foodType: { type: String, enum: ['veg', 'non-veg'], required: true },
  servingsCount: { type: Number, required: true },
  preparationTime: { type: Date, required: true },
  expiresAt: { type: Date, required: true }, // Added explicit expiresAt
  storageCondition: { type: String, default: 'Room Temperature' },
  pickupLocation: {
    address: String,
    coordinates: { type: [Number], required: true } // [longitude, latitude]
  },
  photos: [String],
  status: { type: String, default: 'CREATED', index: true },
  statusHistory: [statusHistorySchema],
  assignedNgo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  assignedReceiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  qualityVerification: {
    verifiedAt: Date,
    isApproved: Boolean,
    rejectionReason: String
  }
}, { timestamps: true });

FoodDonationSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
FoodDonationSchema.pre('save', function(next) {
  if (!this.publicId) this.publicId = generatePublicId('FOOD');
  next();
});

// ==========================================
// CLOTHES DONATION SCHEMA
// ==========================================
const ClothesDonationSchema = new mongoose.Schema({
  publicId: { type: String, unique: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  category: { type: String, required: true },
  genderType: { type: String, enum: ['male', 'female', 'kids', 'mixed'], required: true },
  quantity: { type: Number, required: true, min: 4 },
  sizes: [String],
  condition: { type: String, required: true },
  description: String,
  photos: { type: [String] },
  pickupLocation: {
    address: String,
    coordinates: { type: [Number], required: true }
  },
  status: { type: String, default: 'CREATED', index: true },
  statusHistory: [statusHistorySchema],
  assignedNgo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  assignedReceiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
}, { timestamps: true });

ClothesDonationSchema.index({ 'pickupLocation.coordinates': '2dsphere' });
ClothesDonationSchema.pre('save', function(next) {
  if (!this.publicId) this.publicId = generatePublicId('CLOTH');
  next();
});

// ==========================================
// FOOD REQUEST SCHEMA
// ==========================================
const FoodRequestSchema = new mongoose.Schema({
  publicId: { type: String, unique: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  servingsNeeded: { type: Number, required: true },
  foodType: { type: String, enum: ['veg', 'non-veg', 'any'], required: true },
  preferredTime: String,
  urgency: { type: String, enum: ['normal', 'high', 'emergency'], default: 'normal', index: true },
  status: { type: String, default: 'REQUESTED', index: true },
  statusHistory: [statusHistorySchema],
  location: {
    address: String,
    coordinates: { type: [Number] }
  }
}, { timestamps: true });

FoodRequestSchema.pre('save', function(next) {
  if (!this.publicId) this.publicId = generatePublicId('FREQ');
  next();
});

// ==========================================
// CLOTHES REQUEST SCHEMA
// ==========================================
const ClothesRequestSchema = new mongoose.Schema({
  publicId: { type: String, unique: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  quantityNeeded: { type: Number, required: true },
  genderType: { type: String, enum: ['male', 'female', 'kids', 'mixed'], required: true },
  sizesNeeded: [String],
  urgency: { type: String, enum: ['normal', 'high', 'emergency'], default: 'normal', index: true },
  status: { type: String, default: 'REQUESTED', index: true },
  statusHistory: [statusHistorySchema],
  location: {
    address: String,
    coordinates: { type: [Number] }
  }
}, { timestamps: true });

ClothesRequestSchema.pre('save', function(next) {
  if (!this.publicId) this.publicId = generatePublicId('CREQ');
  next();
});

// ==========================================
// BLOOD REQUEST SCHEMA
// ==========================================
const BloodRequestSchema = new mongoose.Schema({
  publicId: { type: String, unique: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  patientName: { type: String, required: true },
  bloodGroup: { type: String, required: true, index: true },
  unitsRequired: { type: Number, required: true },
  reservedUnits: { type: Number, default: 0 },
  fulfilledUnits: { type: Number, default: 0 },
  hospitalName: { type: String, required: true },
  hospitalAddress: { type: String },
  hospitalCoordinates: { type: [Number] },
  doctorName: String,
  doctorContact: String,
  requiredTime: { type: Date, required: true },
  emergencyLevel: { type: String, enum: ['normal', 'high', 'emergency'], default: 'normal', index: true },
  verificationDocument: { type: String }, // Optional to allow initial draft before verification
  status: { type: String, default: 'CREATED', index: true },
  statusHistory: [statusHistorySchema],
  assignedBloodBank: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }
}, { timestamps: true });

BloodRequestSchema.pre('save', function(next) {
  if (!this.publicId) this.publicId = generatePublicId('BLOOD');
  next();
});

// ==========================================
// BLOOD DONOR RESPONSE SCHEMA
// ==========================================
const BloodDonorResponseSchema = new mongoose.Schema({
  bloodRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', required: true, index: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  responseStatus: { type: String, default: 'PENDING', index: true },
  availability: { type: String, default: 'AVAILABLE' },
  hospitalReviewStatus: { type: String, default: 'PENDING' },
  status: { type: String, default: 'PENDING', index: true }, // Add standard status field so we don't crash when state machine updates it
  screeningStatus: { type: String, default: 'PENDING' },
  donationStatus: { type: String, default: 'PENDING' },
  statusHistory: [statusHistorySchema],
  idempotencyKey: { type: String, unique: true, sparse: true }
}, { timestamps: true });

BloodDonorResponseSchema.index({ bloodRequest: 1, donor: 1 }, { unique: true });

// ==========================================
// BLOOD BANK INVENTORY SCHEMA
// ==========================================
const BloodBankInventorySchema = new mongoose.Schema({
  bloodBank: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  bloodGroup: { type: String, required: true, index: true },
  unitId: { type: String, required: true, unique: true },
  collectionDate: { type: Date, required: true },
  expiryDate: { type: Date, required: true },
  status: { type: String, enum: ['AVAILABLE', 'RESERVED', 'ISSUED', 'USED', 'EXPIRED', 'QUARANTINED'], default: 'AVAILABLE', index: true },
  reservedFor: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest' },
  issuedAt: Date,
  usedAt: Date
}, { timestamps: true });

// ==========================================
// DONATION MATCH SCHEMA
// ==========================================
const DonationMatchSchema = new mongoose.Schema({
  donationType: { type: String, enum: ['FOOD', 'CLOTHES'], required: true },
  donationId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  requestId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  receiver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ngo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  matchScore: { type: Number },
  distanceKm: { type: Number },
  status: { type: String, enum: ['PROPOSED', 'ASSIGNED', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'CANCELLED'], default: 'PROPOSED', index: true },
  rejectionReason: String,
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  acceptedAt: Date,
  rejectedAt: Date,
  completedAt: Date
}, { timestamps: true });

module.exports = {
  FoodDonation: mongoose.model('FoodDonation', FoodDonationSchema),
  ClothesDonation: mongoose.model('ClothesDonation', ClothesDonationSchema),
  FoodRequest: mongoose.model('FoodRequest', FoodRequestSchema),
  ClothesRequest: mongoose.model('ClothesRequest', ClothesRequestSchema),
  BloodRequest: mongoose.model('BloodRequest', BloodRequestSchema),
  BloodDonorResponse: mongoose.model('BloodDonorResponse', BloodDonorResponseSchema),
  BloodBankInventory: mongoose.model('BloodBankInventory', BloodBankInventorySchema),
  DonationMatch: mongoose.model('DonationMatch', DonationMatchSchema)
};
