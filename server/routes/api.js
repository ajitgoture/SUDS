const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

// Controllers
const authController = require('../controllers/authController');
const donationController = require('../controllers/donationController');
const chatController = require('../controllers/chatController');
const adminController = require('../controllers/adminController');
const locationController = require('../controllers/locationController');
const logisticsController = require('../controllers/logisticsController');

// Middlewares
const { protect, authorize } = require('../middleware/auth');
const Notification = require('../models/Notification');
const { Schedule } = require('../models/Auxiliary');

const passport = require('passport');
const jwt = require('jsonwebtoken');

// ==========================================
// PRODUCTION DB SAFETY MIDDLEWARE
// ==========================================
const requireDbInProduction = (req, res, next) => {
  if (mongoose.connection.readyState !== 1 && process.env.NODE_ENV === 'production') {
    if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method)) {
      return res.status(503).json({ 
        success: false, 
        message: 'Production Database temporarily unavailable. Please try again.' 
      });
    }
  }
  next();
};

router.use(requireDbInProduction);


// ==========================================
// AUTHENTICATION ROUTES
// ==========================================
router.post('/auth/register', authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/forgot-password', authController.forgotPassword);
router.post('/auth/reset-password/:resetToken', authController.resetPassword);
router.get('/auth/verify-email/:verificationToken', authController.verifyEmail);
router.get('/auth/me', protect, authController.getMe);
router.put('/auth/profile', protect, authController.updateProfile);

// Google OAuth Routes
router.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
router.get('/auth/google/callback', passport.authenticate('google', { failureRedirect: '/login?error=google_failed', session: false }), (req, res) => {
  const token = jwt.sign({ id: req.user._id || req.user.id }, process.env.JWT_SECRET || 'supersecret_suds_jwt_key_123!', { expiresIn: '30d' });
  res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/dashboard?token=${token}`);
});

// ==========================================
// FOOD DONATION & REQUEST ROUTES
// ==========================================
router.post('/food/donate', protect, authorize('donor'), donationController.donateFood);
router.get('/food/donations', protect, donationController.getFoodDonations);
router.post('/food/request', protect, authorize('receiver', 'ngo'), donationController.requestFood);
router.get('/food/requests', protect, donationController.getFoodRequests);

// ==========================================
// CLOTHES DONATION & REQUEST ROUTES
// ==========================================
router.post('/clothes/donate', protect, authorize('donor'), donationController.donateClothes);
router.get('/clothes/donations', protect, donationController.getClothesDonations);
router.post('/clothes/request', protect, authorize('receiver', 'ngo'), donationController.requestClothes);
router.get('/clothes/requests', protect, donationController.getClothesRequests);

// ==========================================
// BLOOD ROUTES
// ==========================================
router.post('/blood/request', protect, authorize('receiver', 'hospital'), donationController.requestBlood);
router.get('/blood/requests', protect, donationController.getBloodRequests);
router.get('/blood/emergency-feed', protect, authorize('donor'), donationController.getBloodEmergencyFeed);
router.post('/blood/requests/:id/respond', protect, authorize('donor'), donationController.respondToBloodRequest);
router.get('/blood/requests/:id/responses', protect, authorize('hospital', 'admin', 'receiver'), donationController.getDonorResponses);
router.patch('/blood/responses/:responseId/review', protect, authorize('hospital', 'admin'), donationController.reviewDonorResponse);
router.patch('/blood/responses/:responseId/schedule', protect, authorize('hospital', 'admin'), donationController.scheduleDonation);
router.patch('/blood/responses/:responseId/collect', protect, authorize('hospital', 'admin', 'blood_bank'), donationController.collectDonation);
router.patch('/blood/requests/:id/verify', protect, authorize('admin'), donationController.verifyBloodRequest);

// ==========================================
// BLOOD BANK ROUTES
// ==========================================
router.get('/blood-bank/inventory', protect, authorize('hospital', 'admin', 'receiver', 'blood_bank'), donationController.getInventory);
router.post('/blood-bank/inventory', protect, authorize('hospital', 'admin', 'blood_bank'), donationController.addInventory);
router.patch('/blood-bank/inventory/:id/issue', protect, authorize('hospital', 'admin', 'blood_bank'), donationController.issueInventory);
router.patch('/blood-bank/inventory/:id/use', protect, authorize('hospital', 'admin', 'blood_bank'), donationController.useInventory);

// ==========================================
// GENERAL DONATION WORKFLOWS & MATCHING
// ==========================================
// Update status using the strict state machine
router.patch('/donations/:type/:id/status', protect, donationController.updateStatus);
// Offer Receiver directly (Phase 14)
router.post('/donations/:type/:id/offer-receiver', protect, authorize('donor'), donationController.offerReceiver);
// Respond to Receiver Offer (Phase 14)
router.post('/donations/matches/:matchId/respond', protect, authorize('receiver'), donationController.respondToReceiverOffer);
// Get Pending Receiver Offers (Phase 14)
router.get('/donations/matches/pending', protect, authorize('receiver'), donationController.getPendingOffers);
// Get dynamic matches
router.get('/matches', protect, authorize('donor', 'ngo', 'admin', 'hospital'), donationController.getMatches);

// ==========================================
// PHASE 3: LOGISTICS & ASSIGNMENT & VERIFICATION
// ==========================================
router.post('/admin/donations/assign', protect, authorize('admin'), logisticsController.adminAssignNgo);
router.get('/ngo/assignments', protect, authorize('ngo'), logisticsController.getAssignments);
router.post('/ngo/assignments/respond', protect, authorize('ngo'), logisticsController.respondToAssignment);
router.post('/ngo/donations/verify', protect, authorize('ngo'), logisticsController.verifyDonationPhysical);

// ==========================================
// PHASE 3: FIND NEARBY LOCATION
// ==========================================
router.get('/location/nearby', protect, locationController.getNearby);

// ==========================================
// CHAT ROUTES
// ==========================================
router.post('/chat/conversation', protect, chatController.getOrCreateConversation);
router.get('/chat', protect, chatController.getChats);
router.get('/chat/:conversationId', protect, chatController.getMessages);
router.post('/chat/message', protect, chatController.sendMessage);

// ==========================================
// ADMIN PANEL ROUTES
// ==========================================
router.get('/admin/analytics', protect, authorize('admin'), adminController.getAnalytics);
router.get('/admin/users', protect, authorize('admin'), adminController.getUsers);
router.patch('/admin/users/:id/verify', protect, authorize('admin'), adminController.verifyUser);
router.patch('/admin/users/:id/status', protect, authorize('admin'), adminController.updateUserStatus);
router.get('/admin/reports', protect, authorize('admin'), adminController.getReports);
router.patch('/admin/reports/:id', protect, authorize('admin'), adminController.updateReport);
router.get('/admin/audit-logs', protect, authorize('admin'), adminController.getAuditLogs);
router.get('/admin/export', protect, authorize('admin'), adminController.exportCSV);

// Admin specific oversight routes
router.get('/admin/donations/food', protect, authorize('admin'), adminController.getFoodDonations);
router.get('/admin/donations/clothes', protect, authorize('admin'), adminController.getClothesDonations);
router.get('/admin/requests/blood', protect, authorize('admin'), adminController.getBloodRequests);
router.get('/admin/matches', protect, authorize('admin'), adminController.getMatches);
router.patch('/admin/verify/:type/:id', protect, authorize('admin'), adminController.verifyDonation);

// ==========================================
// GENERAL USER NOTIFICATION & SCHEDULE ROUTES
// ==========================================
router.get('/notifications', protect, async (req, res) => {
  // Use DB directly or fallback logic. Simplified for brevity as controllers should hold this.
  try {
    const userId = req.user.id || req.user._id;
    if (mongoose.connection.readyState === 1) {
      const notifications = await Notification.find({ recipient: userId }).sort({ createdAt: -1 }).limit(50);
      return res.status(200).json({ success: true, notifications });
    }
    res.status(200).json({ success: true, notifications: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/notifications/:id/read', protect, async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user.id || req.user._id }, { isRead: true });
    }
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get('/schedules', protect, async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    if (mongoose.connection.readyState === 1) {
      const schedules = await Schedule.find({ user: userId }).sort({ date: 1 });
      return res.status(200).json({ success: true, schedules });
    }
    res.status(200).json({ success: true, schedules: [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post('/schedules', protect, async (req, res) => {
  try {
    const { category, date, startTime, endTime, notes, relatedEntity, entityType } = req.body;
    const userId = req.user.id || req.user._id;

    if (mongoose.connection.readyState === 1) {
      const schedule = await Schedule.create({
        user: userId, relatedEntity, entityType, type: category, date, startTime, endTime, notes
      });

      // Emit scheduling notification to admins or related parties if applicable
      const socketService = require('../services/socketService');
      const notificationService = require('../services/notificationService');
      
      socketService.emitToRoom('admin', 'schedule_created', { schedule });
      
      return res.status(201).json({ success: true, schedule });
    }
    res.status(201).json({ success: true, message: "Fallback" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.patch('/schedules/:id', protect, async (req, res) => {
  try {
    const { status, notes, date, startTime, endTime } = req.body;
    if (mongoose.connection.readyState === 1) {
      const schedule = await Schedule.findById(req.params.id);
      if (!schedule) return res.status(404).json({ success: false, message: 'Schedule not found' });
      
      // Update allowed fields
      if (status) schedule.status = status;
      if (notes) schedule.notes = notes;
      if (date) schedule.date = date;
      if (startTime) schedule.startTime = startTime;
      if (endTime) schedule.endTime = endTime;

      await schedule.save();
      return res.status(200).json({ success: true, schedule });
    }
    res.status(200).json({ success: true, message: "Fallback updated" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
