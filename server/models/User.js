const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please add a valid email'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    minlength: 6,
    select: false
  },
  phone: {
    type: String,
    required: [true, 'Please add a phone number'],
    match: [/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number']
  },
  role: {
    type: String,
    enum: ['donor', 'receiver', 'ngo', 'hospital', 'blood_bank', 'admin'],
    required: true
  },
  address: {
    type: String,
    required: [true, 'Please add an address']
  },
  city: {
    type: String,
    required: [true, 'Please add a city']
  },
  state: {
    type: String,
    required: [true, 'Please add a state']
  },
  pinCode: {
    type: String,
    required: [true, 'Please add a PIN code'],
    match: [/^\d{6}$/, 'Please add a valid 6-digit PIN code']
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    enum: ['active', 'suspended'],
    default: 'active',
    index: true
  },
  isVerified: {
    type: Boolean,
    default: false,
    index: true
  },
  qrCode: {
    type: String,
    default: ''
  },
  // Sub-profile for Receiver organizations
  receiverProfile: {
    orgType: {
      type: String,
      enum: ['orphanage', 'old_age_home', 'ashram', 'shelter', 'community_center', 'individual', 'hospital_patient', 'other']
    },
    documentUrl: String,
    needsList: [String],
    capacity: Number
  },
  // Sub-profile for NGOs
  ngoProfile: {
    regNo: String,
    serviceAreas: [String],
    categories: [String], // food, clothes, blood
    operatingRadius: { type: Number, default: 25 }, // in km
    availability: { type: String, enum: ['ONLINE', 'AVAILABLE', 'BUSY', 'OFFLINE'], default: 'AVAILABLE' },
    maxActiveAssignments: { type: Number, default: 5 },
    currentWorkload: { type: Number, default: 0 }, // Dynamically calculated when queried
    rating: { type: Number, default: 5 }
  },
  // Sub-profile for Blood Banks
  bloodBankProfile: {
    licenseNo: String,
    inventory: {
      'A+': { type: Number, default: 0 },
      'A-': { type: Number, default: 0 },
      'B+': { type: Number, default: 0 },
      'B-': { type: Number, default: 0 },
      'AB+': { type: Number, default: 0 },
      'AB-': { type: Number, default: 0 },
      'O+': { type: Number, default: 0 },
      'O-': { type: Number, default: 0 }
    }
  },
  // Sub-profile for Hospitals
  hospitalProfile: {
    licenseNo: String,
    contactPerson: String
  },
  // Donor specific attributes
  donorProfile: {
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''],
      default: '',
      index: true
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true
    },
    lastDonationDate: Date,
    rating: { type: Number, default: 5 }
  },
  onlineStatus: {
    type: String,
    enum: ['online', 'offline'],
    default: 'offline'
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  googleId: {
    type: String,
    sparse: true,
    unique: true
  },
  emailVerified: {
    type: Boolean,
    default: false,
    index: true
  },
  verificationToken: String,
  verificationTokenExpire: Date,
  resetPasswordToken: String,
  resetPasswordExpire: Date
}, {
  timestamps: true
});

// Create 2dsphere index for location-based query
UserSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('User', UserSchema);
