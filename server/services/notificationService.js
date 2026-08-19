const Notification = require('../models/Notification');
const socketService = require('./socketService');
const emailService = require('./emailService');
const User = require('../models/User');

let admin = null;
try {
  // Only require firebase-admin if it exists and env vars are present
  if (process.env.FIREBASE_PROJECT_ID) {
    admin = require('firebase-admin');
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          // Replace escaped newlines
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
      });
      console.log('Firebase Admin initialized for push notifications.');
    }
  }
} catch (error) {
  console.warn('Firebase Admin not initialized. Push notifications disabled. Using Socket.IO only.', error.message);
}

/**
 * Creates a notification in DB and emits real-time event.
 * Optionally sends FCM push.
 * @param {Object} data 
 * @param {String} data.recipient UserId
 * @param {String} data.title 
 * @param {String} data.message 
 * @param {String} data.category enum ['food', 'clothes', 'blood', 'system', 'chat']
 * @param {String} data.relatedId ObjectId of the related entity (Donation/Match/etc)
 * @param {String} [data.priority='NORMAL']
 * @param {String} [data.idempotencyKey] Unique key to prevent duplicates
 */
const sendNotification = async (data) => {
  try {
    // 1. Persist to MongoDB
    let notification;
    try {
      notification = await Notification.create({
        recipient: data.recipient,
        title: data.title,
        message: data.message,
        category: data.category,
        relatedId: data.relatedId,
        idempotencyKey: data.idempotencyKey
      });
    } catch (createErr) {
      // If it's a duplicate key error (11000) for idempotencyKey, gracefully ignore
      if (createErr.code === 11000 && data.idempotencyKey) {
        console.log(`Duplicate notification dropped for key: ${data.idempotencyKey}`);
        return null;
      }
      throw createErr;
    }

    // 2. Emit real-time in-app Socket.IO event
    socketService.emitToUser(data.recipient, 'newNotification', notification);

    // Fetch user asynchronously for Push and Email
    User.findById(data.recipient).then(async (userDoc) => {
      if (!userDoc) return;

      // 3. Email Notification
      if (userDoc.email) {
        let subject = `SUDS Update: ${data.title}`;
        let htmlBody = `
          <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #ea580c;">Smart Unified Donation System</h2>
            <h3>${data.title}</h3>
            <p style="font-size: 16px; color: #333;">${data.message}</p>
            <p style="font-size: 12px; color: #888; mt-4;">Please log in to your dashboard to view more details or take action.</p>
          </div>
        `;
        
        emailService.sendEmail({
          to: userDoc.email,
          subject,
          html: htmlBody
        });
      }

      // 4. Optional: FCM Push Notification
      const token = data.fcmToken || userDoc.fcmToken;
      if (admin && token) {
      const message = {
        notification: {
          title: data.title,
          body: data.message,
        },
        data: {
          category: data.category,
          relatedId: data.relatedId ? data.relatedId.toString() : '',
          priority: data.priority || 'NORMAL'
        },
        token: data.fcmToken
      };

      try {
        await admin.messaging().send(message);
      } catch (fcmErr) {
        console.error('FCM Push failed:', fcmErr.message);
      }
    }
    }).catch(err => console.error("Error fetching user for async notifications:", err));

    return notification;
  } catch (error) {
    console.error('Error sending notification:', error.message);
    throw error;
  }
};

module.exports = {
  sendNotification
};
