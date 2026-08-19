const GoogleStrategy = require('passport-google-oauth20').Strategy;
const mongoose = require('mongoose');
const User = require('../models/User');

module.exports = function(passport) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.log('⚠️  Google OAuth credentials missing. Google Login will be disabled.');
    // Provide a dummy strategy so the app doesn't crash if someone hits the route accidentally
    passport.use(new GoogleStrategy({
      clientID: 'dummy',
      clientSecret: 'dummy',
      callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback'
    }, () => {}));
    return;
  }

  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:5000/api/auth/google/callback',
    proxy: true
  },
  async (accessToken, refreshToken, profile, done) => {
    try {
      if (mongoose.connection.readyState !== 1) {
        return done(null, false, { message: 'Database offline, cannot process Google Login' });
      }

      // Check if user exists
      let user = await User.findOne({ googleId: profile.id });

      if (user) {
        return done(null, user);
      }

      // If not, check if user exists with the same email
      const email = profile.emails && profile.emails[0] ? profile.emails[0].value : null;
      if (email) {
        user = await User.findOne({ email });
        if (user) {
          // Link google id to existing user
          user.googleId = profile.id;
          await user.save();
          return done(null, user);
        }
      }

      // Create new user (defaulting to 'donor' role, they can change profile later)
      user = await User.create({
        googleId: profile.id,
        name: profile.displayName,
        email: email || `${profile.id}@google.oauth`,
        password: Math.random().toString(36).slice(-10) + 'A1!', // Secure random string
        role: 'donor',
        phone: '0000000000', // Dummy phone, user needs to update profile
        address: 'To be updated',
        city: 'To be updated',
        state: 'To be updated',
        pinCode: '000000',
        profilePhoto: profile.photos && profile.photos[0] ? profile.photos[0].value : '',
        isVerified: true,
        emailVerified: true, // Google verifies emails
        qrCode: `suds-verify-donor-${Math.random().toString(36).substring(2, 9)}`
      });

      return done(null, user);
    } catch (err) {
      console.error(err);
      return done(err, false);
    }
  }));

  // Not strictly using sessions in standard sense (using JWT), but passport might need serialize/deserialize
  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id, done) => {
    if (mongoose.connection.readyState !== 1) {
      return done(null, false);
    }
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (err) {
      done(err, null);
    }
  });
};
