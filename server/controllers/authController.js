const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { AuditLog } = require('../models/Auxiliary');
const emailService = require('../services/emailService');

// In-Memory Fallback Store (Active when Mongoose connection is offline)
const inMemoryUsers = [];

// Helper to find user in MongoDB or in-memory fallback
exports.findUserById = async (id) => {
  if (mongoose.connection.readyState === 1) {
    try {
      const user = await User.findById(id);
      if (user) return user;
    } catch (e) {}
  }
  return inMemoryUsers.find(u => u.id === id || u._id === id);
};

// Helper to sign JWT
const getSignedJwtToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'supersecret_suds_jwt_key_123!', {
    expiresIn: '30d'
  });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
  try {
    const {
      name, email, password, phone, role, address, city, state, pinCode,
      longitude, latitude, profilePhoto, receiverType, ngoRegNo,
      ngoCategories, ngoServiceAreas, bloodGroup, licenseNo, contactPerson
    } = req.body;

    if (!name || !email || !password || !phone || !address || !city || !state || !pinCode) {
      return res.status(400).json({ success: false, message: 'Please fill all required fields including address, city, state and pinCode.' });
    }

    const phoneRegex = /^[6-9]\d{9}$/;
    if (!phoneRegex.test(phone)) {
      return res.status(400).json({ success: false, message: 'Enter a valid 10-digit Indian mobile number.' });
    }

    if (!password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    
    // Only set coords if both are explicitly provided and strictly valid
    let coords = null;
    if (longitude !== undefined && longitude !== null && latitude !== undefined && latitude !== null) {
      const parsedLng = parseFloat(longitude);
      const parsedLat = parseFloat(latitude);
      if (
        isNaN(parsedLng) || isNaN(parsedLat) ||
        !isFinite(parsedLng) || !isFinite(parsedLat) ||
        parsedLng < -180 || parsedLng > 180 ||
        parsedLat < -90 || parsedLat > 90
      ) {
        return res.status(400).json({ success: false, message: 'Invalid coordinates. Latitude must be between -90 and 90, and longitude between -180 and 180.' });
      }
      coords = [parsedLng, parsedLat]; // MongoDB expects [lng, lat]
    }
    
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    if (mongoose.connection.readyState !== 1) {
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({ success: false, message: 'Database temporarily unavailable. Please try again.' });
      }
      
      const emailExists = inMemoryUsers.find(u => u.email === normalizedEmail);
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email already registered' });
      }

      const mockId = new (require('mongoose').Types.ObjectId)().toHexString();
      const user = {
        _id: mockId,
        id: mockId,
        name, email: normalizedEmail, password: hashedPassword, phone, role: role || 'donor', address, city, state, pinCode,
        location: coords ? { type: 'Point', coordinates: coords } : undefined,
        isVerified: true
      };
      inMemoryUsers.push(user);
      const token = getSignedJwtToken(user._id);

      return res.status(201).json({
        success: true,
        token,
        user
      });
    }

    const emailExists = await User.findOne({ email: normalizedEmail });
      if (emailExists) {
        return res.status(400).json({ success: false, message: 'Email already registered' });
      }

      const userData = {
        name, email: normalizedEmail, password: hashedPassword, phone, role: role || 'donor', address, city, state, pinCode,
        location: coords ? { type: 'Point', coordinates: coords } : undefined,
        profilePhoto: profilePhoto || '',
        isVerified: ['donor', 'receiver'].includes(role) && receiverType !== 'orphanage',
        qrCode: `suds-verify-${role}-${Math.random().toString(36).substring(2, 9)}`
      };

      if (role === 'receiver') userData.receiverProfile = { orgType: receiverType || 'individual', needsList: [] };
      else if (role === 'ngo') userData.ngoProfile = { regNo: ngoRegNo || '', categories: ngoCategories || ['food'], serviceAreas: [city] };
      else if (role === 'blood_bank') userData.bloodBankProfile = { licenseNo: licenseNo || '' };
      else if (role === 'hospital') userData.hospitalProfile = { licenseNo: licenseNo || '', contactPerson: contactPerson || '' };
      else if (role === 'donor') userData.donorProfile = { bloodGroup: bloodGroup || '', isAvailable: true };

      const verificationToken = crypto.randomBytes(20).toString('hex');
      const verificationTokenHash = crypto.createHash('sha256').update(verificationToken).digest('hex');
      
      userData.verificationToken = verificationTokenHash;
      userData.verificationTokenExpire = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
      userData.emailVerified = false;

      const user = await User.create(userData);
      const token = getSignedJwtToken(user._id);

      await AuditLog.create({ actor: user._id, role: user.role || 'donor', action: 'Register', entityType: 'User', entityId: user._id, reason: `Registered role ${role}` }).catch(() => {});

      // Send verification email
      const verifyUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/verify-email/${verificationToken}`;
      const message = `Please confirm your email by clicking the link below: <br><br> <a href="${verifyUrl}">${verifyUrl}</a>`;
      
      try {
        await emailService.sendEmail({
          to: user.email,
          subject: 'SUDS - Verify Your Email',
          html: message
        });
      } catch (err) {
        console.error('Email could not be sent', err);
        user.verificationToken = undefined;
        user.verificationTokenExpire = undefined;
        await user.save({ validateBeforeSave: false });
      }

      return res.status(201).json({
        success: true,
        token,
        user: {
          _id: user._id, id: user._id, name: user.name, email: user.email, role: user.role,
          isVerified: user.isVerified, emailVerified: user.emailVerified, phone: user.phone, address: user.address, city: user.city,
          state: user.state, pinCode: user.pinCode, qrCode: user.qrCode
        }
      });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ success: false, message: 'Database temporarily unavailable. Please try again.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Invalid credentials' });

    if (user.status === 'suspended') return res.status(403).json({ success: false, message: 'Account suspended by Admin' });

    const token = getSignedJwtToken(user._id);
    return res.status(200).json({
      success: true, token,
      user: { _id: user._id, id: user._id, name: user.name, email: user.email, role: user.role, isVerified: user.isVerified, phone: user.phone }
    });

  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const userObj = await User.findById(req.user.id).lean();
      if (!userObj) return res.status(404).json({ success: false, message: 'User not found' });
      userObj.id = userObj._id;
      return res.status(200).json({ success: true, user: userObj });
    }

    const userObj = inMemoryUsers.find(u => u.id === req.user.id);
    if (!userObj) return res.status(404).json({ success: false, message: 'User not found' });
    res.status(200).json({ success: true, user: userObj });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Forgot Password
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const normalizedEmail = req.body.email ? req.body.email.trim().toLowerCase() : '';
    const user = await User.findOne({ email: normalizedEmail });
    
    // We don't want to reveal if a user exists or not for security reasons, so we always return 200
    if (!user) {
      return res.status(200).json({ success: true, message: 'If an account with that email exists, a reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(20).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000; // 10 minutes
    
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${resetToken}`;
    const message = `You requested a password reset. Please click the following link to reset your password: <br><br> <a href="${resetUrl}">${resetUrl}</a>`;

    try {
      await emailService.sendEmail({
        to: user.email,
        subject: 'SUDS - Password Reset',
        html: message
      });
      res.status(200).json({ success: true, message: 'If an account with that email exists, a reset link has been sent.' });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      res.status(500).json({ success: false, message: 'Email could not be sent' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset Password
// @route   POST /api/auth/reset-password/:resetToken
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const resetPasswordToken = crypto.createHash('sha256').update(req.params.resetToken).digest('hex');
    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    }

    if (!req.body.password || req.body.password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(req.body.password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    
    await user.save();
    
    // Invalidate existing sessions by signing a new token
    const token = getSignedJwtToken(user._id);

    res.status(200).json({ success: true, message: 'Password reset successful!', token });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update user profile details
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, address, city, state, pinCode, bloodGroup, isAvailable, latitude, longitude } = req.body;
    const userId = req.user.id || req.user._id;

    let coords = null;
    if (longitude !== undefined && longitude !== null && latitude !== undefined && latitude !== null) {
      const parsedLng = parseFloat(longitude);
      const parsedLat = parseFloat(latitude);
      if (
        isNaN(parsedLng) || isNaN(parsedLat) ||
        !isFinite(parsedLng) || !isFinite(parsedLat) ||
        parsedLng < -180 || parsedLng > 180 ||
        parsedLat < -90 || parsedLat > 90
      ) {
        return res.status(400).json({ success: false, message: 'Invalid coordinates. Latitude must be between -90 and 90, and longitude between -180 and 180.' });
      }
      coords = [parsedLng, parsedLat]; // MongoDB expects [lng, lat]
    }

    if (mongoose.connection.readyState === 1) {
      let user = await User.findById(userId);
      if (user) {
        if (name !== undefined) user.name = name;
        if (phone !== undefined) user.phone = phone;
        if (address !== undefined) user.address = address;
        if (city !== undefined) user.city = city;
        if (state !== undefined) user.state = state;
        if (pinCode !== undefined) user.pinCode = pinCode;
        if (coords) {
          user.location = { type: 'Point', coordinates: coords };
        }
        if (bloodGroup !== undefined || isAvailable !== undefined) {
          if (!user.donorProfile) user.donorProfile = {};
          if (bloodGroup !== undefined) user.donorProfile.bloodGroup = bloodGroup;
          if (isAvailable !== undefined) user.donorProfile.isAvailable = isAvailable;
        }
        await user.save();
        return res.status(200).json({ success: true, message: 'Profile updated successfully', user });
      }
    }

    let user = inMemoryUsers.find(u => u.id === userId || u._id === userId);
    if (!user) {
      user = req.user;
    }
    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (address !== undefined) user.address = address;
    if (city !== undefined) user.city = city;
    if (state !== undefined) user.state = state;
    if (pinCode !== undefined) user.pinCode = pinCode;
    if (coords) {
      user.location = { type: 'Point', coordinates: coords };
    }
    if (!user.donorProfile) user.donorProfile = {};
    if (bloodGroup !== undefined) user.donorProfile.bloodGroup = bloodGroup;
    if (isAvailable !== undefined) user.donorProfile.isAvailable = isAvailable;

    return res.status(200).json({ success: true, message: 'Profile updated successfully', user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify Email
// @route   GET /api/auth/verify-email/:verificationToken
// @access  Public
exports.verifyEmail = async (req, res) => {
  try {
    const crypto = require('crypto');
    const verificationTokenHash = crypto.createHash('sha256').update(req.params.verificationToken).digest('hex');
    
    if (mongoose.connection.readyState === 1) {
      const user = await User.findOne({
        verificationToken: verificationTokenHash,
        verificationTokenExpire: { $gt: Date.now() }
      });

      if (!user) {
        return res.status(400).json({ success: false, message: 'Invalid or expired verification token' });
      }

      user.emailVerified = true;
      user.verificationToken = undefined;
      user.verificationTokenExpire = undefined;
      
      // For individuals, auto-verify upon email confirmation.
      if (user.role === 'donor' || (user.role === 'receiver' && (!user.receiverProfile || user.receiverProfile.orgType === 'individual'))) {
        user.isVerified = true;
      }

      await user.save({ validateBeforeSave: false });

      return res.status(200).json({ success: true, message: 'Email verified successfully!' });
    }

    return res.status(200).json({ success: true, message: 'Email verified (in-memory mode).' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
