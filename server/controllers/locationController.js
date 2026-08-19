const User = require('../models/User');
const mongoose = require('mongoose');

// ==========================================
// GET NEARBY USERS
// ==========================================
exports.getNearby = async (req, res) => {
  try {
    const { longitude, latitude, radius = 10, type } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({ success: false, message: 'Longitude and latitude are required' });
    }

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

    if (mongoose.connection.readyState !== 1) {
      if (process.env.NODE_ENV === 'production') {
        return res.status(503).json({ success: false, message: 'Database temporarily unavailable. Please try again later.' });
      }
      // Return a dummy list for development if DB is disconnected
      return res.status(200).json({ success: true, count: 2, users: [
        { _id: 'ngo-1', name: 'City Hope NGO', role: 'ngo', city: 'Bangalore', location: { coordinates: [parsedLng + 0.01, parsedLat + 0.01] } },
        { _id: 'donor-1', role: 'donor', city: 'Bangalore', location: { coordinates: [parsedLng - 0.01, parsedLat - 0.01] } }
      ]});
    }

    const coords = [parsedLng, parsedLat];
    const radiusInMeters = parseFloat(radius) * 1000;

    let query = {
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: coords
          },
          $maxDistance: radiusInMeters
        }
      }
    };

    if (type) {
      query.role = type; // 'ngo', 'donor', 'receiver', 'hospital', 'blood_bank'
    } else {
      query.role = { $in: ['ngo', 'donor', 'receiver', 'hospital', 'blood_bank'] }; // exclude admin
    }

    // Do not expose exact donor location. Send approximate data.
    const users = await User.find(query).select('name role city state profilePhoto ngoProfile receiverProfile bloodBankProfile hospitalProfile donorProfile.bloodGroup donorProfile.isAvailable donorProfile.rating location status isVerified onlineStatus');

    // Format output to blur donor exact locations to general areas
    const formattedUsers = users.map(user => {
      const u = user.toObject();
      if (u.role === 'donor') {
        // Blur coordinates randomly by +/- 0.005 degrees (roughly 500m)
        if (u.location && u.location.coordinates) {
          u.location.coordinates[0] += (Math.random() - 0.5) * 0.01;
          u.location.coordinates[1] += (Math.random() - 0.5) * 0.01;
        }
      }
      return u;
    });

    res.status(200).json({ success: true, count: formattedUsers.length, users: formattedUsers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
