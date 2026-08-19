const User = require('../models/User');
const { FoodDonation, ClothesDonation, BloodRequest } = require('../models/Donation');
const { AuditLog, Report } = require('../models/Auxiliary');

// @desc    Get dashboard analytics metrics
// @route   GET /api/admin/analytics
// @access  Private/Admin
exports.getAnalytics = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalDonors = await User.countDocuments({ role: 'donor' });
    const totalReceivers = await User.countDocuments({ role: 'receiver' });
    const totalNGOs = await User.countDocuments({ role: 'ngo' });
    const totalHospitals = await User.countDocuments({ role: 'hospital' });
    const totalBloodBanks = await User.countDocuments({ role: 'blood_bank' });

    const totalFood = await FoodDonation.countDocuments();
    const totalClothes = await ClothesDonation.countDocuments();
    const totalBlood = await BloodRequest.countDocuments();

    const activeRequests = await BloodRequest.countDocuments({ status: 'approved' });
    const completedFood = await FoodDonation.countDocuments({ status: 'completed' });
    const completedClothes = await ClothesDonation.countDocuments({ status: 'completed' });

    // Trends calculation for charts (mock aggregated values or monthly summaries)
    const monthlyDonations = [
      { month: 'Jan', food: 12, clothes: 34, blood: 5 },
      { month: 'Feb', food: 19, clothes: 42, blood: 8 },
      { month: 'Mar', food: 32, clothes: 55, blood: 12 },
      { month: 'Apr', food: 45, clothes: 60, blood: 15 },
      { month: 'May', food: 55, clothes: 72, blood: 22 },
      { month: 'Jun', food: 68, clothes: 80, blood: 28 }
    ];

    res.status(200).json({
      success: true,
      metrics: {
        totalUsers,
        totalDonors,
        totalReceivers,
        totalNGOs,
        totalHospitals,
        totalBloodBanks,
        totalFood,
        totalClothes,
        totalBlood,
        activeRequests,
        completedFood,
        completedClothes
      },
      trends: monthlyDonations
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all users list (with filters)
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select('-password -verificationToken -resetPasswordToken -resetPasswordExpire')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve/Verify organization (NGO, hospital, blood_bank, receiver organization)
// @route   PATCH /api/admin/users/:id/verify
// @access  Private/Admin
exports.verifyUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.isVerified = req.body.isVerified !== undefined ? req.body.isVerified : true;
    await user.save();

    await AuditLog.create({
      actor: req.user.id || req.user._id,
      role: req.user.role || 'admin',
      action: 'Verify User',
      entityType: 'User',
      entityId: user._id,
      reason: `Verified status set to ${user.isVerified} for user ${user.email}`
    });

    res.status(200).json({ success: true, message: 'Verification status updated', user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Suspend or Restore User
// @route   PATCH /api/admin/users/:id/status
// @access  Private/Admin
exports.updateUserStatus = async (req, res) => {
  try {
    const { status } = req.body; // active, suspended
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (status === 'suspended') {
      if (String(user._id) === String(req.user.id || req.user._id)) {
        return res.status(400).json({ success: false, message: 'Admins cannot suspend themselves.' });
      }

      if (user.role === 'admin') {
        const activeAdminsCount = await User.countDocuments({ role: 'admin', status: 'active' });
        if (activeAdminsCount <= 1 && user.status === 'active') {
          return res.status(400).json({ success: false, message: 'Cannot suspend the final active admin account.' });
        }
      }
    }

    user.status = status;
    await user.save();

    await AuditLog.create({
      actor: req.user.id || req.user._id,
      role: req.user.role || 'admin',
      action: status === 'suspended' ? 'Suspend User' : 'Restore User',
      entityType: 'User',
      entityId: user._id,
      reason: `User status changed to ${status} for ${user.email}`
    });

    res.status(200).json({ success: true, message: `User status updated to ${status}`, user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get abuse reports
// @route   GET /api/admin/reports
// @access  Private/Admin
exports.getReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate('reporter', 'name email')
      .populate('reportedUser', 'name email status')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, reports });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update report status
// @route   PATCH /api/admin/reports/:id
// @access  Private/Admin
exports.updateReport = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ success: false, message: 'Report not found' });
    }

    report.status = status;
    if (adminNotes) report.adminNotes = adminNotes;
    await report.save();

    res.status(200).json({ success: true, message: 'Report status updated', report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all audit logs
// @route   GET /api/admin/audit-logs
// @access  Private/Admin
exports.getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .populate('actor', 'name email role')
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({ success: true, logs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Export donation data as CSV
// @route   GET /api/admin/export
// @access  Private/Admin
exports.exportCSV = async (req, res) => {
  try {
    const foods = await FoodDonation.find().populate('donor', 'name email').populate('assignedReceiver', 'name');
    const clothes = await ClothesDonation.find().populate('donor', 'name email').populate('assignedReceiver', 'name');

    let csvContent = 'Donation ID,Donor Name,Donor Email,Category,Status,Quantity/Servings,Receiver,Date Created\n';

    foods.forEach(f => {
      csvContent += `${f._id},"${f.donor ? f.donor.name : 'Unknown'}","${f.donor ? f.donor.email : 'Unknown'}",Food,${f.status},${f.servingsCount},"${f.assignedReceiver ? f.assignedReceiver.name : 'N/A'}",${f.createdAt.toISOString()}\n`;
    });

    clothes.forEach(c => {
      csvContent += `${c._id},"${c.donor ? c.donor.name : 'Unknown'}","${c.donor ? c.donor.email : 'Unknown'}",Clothes,${c.status},${c.quantity},"${c.assignedReceiver ? c.assignedReceiver.name : 'N/A'}",${c.createdAt.toISOString()}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=SUDS-Donation-Report.csv');
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get food donations for admin oversight
// @route   GET /api/admin/donations/food
// @access  Private/Admin
exports.getFoodDonations = async (req, res) => {
  try {
    const donations = await FoodDonation.find()
      .populate('donor', 'name email role')
      .populate('assignedReceiver', 'name')
      .populate('assignedNgo', 'name') // Fixed from assignedTo
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, donations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get clothes donations for admin oversight
// @route   GET /api/admin/donations/clothes
// @access  Private/Admin
exports.getClothesDonations = async (req, res) => {
  try {
    const donations = await ClothesDonation.find()
      .populate('donor', 'name email role')
      .populate('assignedReceiver', 'name')
      .populate('assignedNgo', 'name') // Fixed from assignedTo
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, donations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get blood requests for admin oversight
// @route   GET /api/admin/requests/blood
// @access  Private/Admin
exports.getBloodRequests = async (req, res) => {
  try {
    const requests = await BloodRequest.find()
      .populate('receiver', 'name email') // Fixed from hospital
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get matches for admin oversight (Phase 14 tracking)
// @route   GET /api/admin/matches
// @access  Private/Admin
exports.getMatches = async (req, res) => {
  try {
    const { DonationMatch } = require('../models/Donation');
    const matches = await DonationMatch.find()
      .populate('donor', 'name email')
      .populate('receiver', 'name email role')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, matches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Admin explicitly verify donation/request
// @route   PATCH /api/admin/verify/:type/:id
// @access  Private/Admin
exports.verifyDonation = async (req, res) => {
  try {
    const { type, id } = req.params;
    const { transitionStatus } = require('../services/statusMachine');
    
    let document, entityType;
    if (type === 'food') {
      document = await FoodDonation.findById(id);
      entityType = 'FoodDonation';
    } else if (type === 'clothes') {
      document = await ClothesDonation.findById(id);
      entityType = 'ClothesDonation';
    } else if (type === 'blood') {
      document = await BloodRequest.findById(id);
      entityType = 'BloodRequest';
    } else {
      return res.status(400).json({ success: false, message: 'Invalid entity type for verification' });
    }

    if (!document) {
      return res.status(404).json({ success: false, message: 'Resource not found' });
    }

    const oldStatus = document.status;
    let nextStatus = 'VERIFIED';
    
    // Check current state validity
    if ((type === 'food' || type === 'clothes') && oldStatus !== 'VERIFICATION_PENDING') {
      return res.status(400).json({ success: false, message: 'Donation is not in VERIFICATION_PENDING state.' });
    }
    if (type === 'blood' && oldStatus !== 'DOCUMENT_VERIFICATION') {
      return res.status(400).json({ success: false, message: 'Request is not in DOCUMENT_VERIFICATION state.' });
    }

    await transitionStatus(document, entityType, nextStatus, req.user, 'Administrative Verification by Admin');
    await document.save();
    
    await AuditLog.create({
      actor: req.user.id || req.user._id,
      role: req.user.role || 'admin',
      action: 'Verify Donation/Request',
      entityType: entityType,
      entityId: document._id,
      reason: `Admin verified ${entityType} ${id} (was ${oldStatus})`
    });

    res.status(200).json({ success: true, message: 'Successfully verified.', document });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
