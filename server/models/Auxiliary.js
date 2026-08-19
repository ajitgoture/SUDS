const mongoose = require('mongoose');

// ==========================================
// AUDIT LOG SCHEMA
// ==========================================
const AuditLogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  role: { type: String, required: true },
  action: { type: String, required: true },
  entityType: { type: String, required: true }, // e.g., 'FoodDonation', 'User', 'BloodRequest'
  entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
  reason: String,
  metadata: mongoose.Schema.Types.Mixed, // Storing flexible, non-sensitive context
  ipAddress: String,
  userAgent: String
}, { timestamps: { createdAt: true, updatedAt: false } });

// ==========================================
// RATING & REVIEW SCHEMA
// ==========================================
const ReviewSchema = new mongoose.Schema({
  reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reviewee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  donationId: { type: mongoose.Schema.Types.ObjectId, required: true },
  category: { type: String, enum: ['food', 'clothes', 'blood'], required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: String
}, { timestamps: true });

ReviewSchema.index({ reviewer: 1, donationId: 1 }, { unique: true });

// ==========================================
// SCHEDULE SCHEMA
// ==========================================
const ScheduleSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  relatedEntity: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  entityType: { type: String, enum: ['FoodDonation', 'ClothesDonation', 'BloodRequest'], required: true },
  type: { type: String, enum: ['FOOD_PICKUP', 'CLOTHES_PICKUP', 'BLOOD_DONATION'], required: true },
  date: { type: Date, required: true },
  startTime: { type: String, required: true }, // e.g., "14:00"
  endTime: { type: String, required: true },   // e.g., "15:00"
  status: { type: String, enum: ['SCHEDULED', 'CONFIRMED', 'RESCHEDULED', 'CANCELLED', 'COMPLETED', 'MISSED'], default: 'SCHEDULED', index: true },
  notes: String
}, { timestamps: true });

// ==========================================
// PLATFORM ABUSE REPORT SCHEMA
// ==========================================
const ReportSchema = new mongoose.Schema({
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reportedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  reason: { type: String, required: true },
  details: String,
  status: { type: String, enum: ['pending', 'reviewed', 'resolved'], default: 'pending', index: true },
  adminNotes: String
}, { timestamps: true });

module.exports = {
  AuditLog: mongoose.model('AuditLog', AuditLogSchema),
  Review: mongoose.model('Review', ReviewSchema),
  Schedule: mongoose.model('Schedule', ScheduleSchema),
  Report: mongoose.model('Report', ReportSchema)
};
