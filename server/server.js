const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const connectDB = require('./config/db');
require('dotenv').config();

// Initialize Express App
const app = express();
const server = http.createServer(app);

// Connect to Database
connectDB();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Passport config & init
const passport = require('passport');
require('./config/passport')(passport);
app.use(passport.initialize());

// Enable CORS for client port
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));

// Helmet security configuration
app.use(helmet({
  contentSecurityPolicy: false // Allow Leaflet.js tiles mapping and CDNs in development
}));

// Rate limiter for Auth API
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 100, // max 100 requests per IP
  message: 'Too many requests from this IP, please try again after 15 minutes.'
});
app.use('/api/auth', authLimiter);

// Ensure uploads folder exists locally
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}
// Serve static uploads
app.use('/uploads', express.static(uploadsDir));

// API Routes
app.use('/api', require('./routes/api'));

// Root Status Check Route
app.get('/', (req, res) => {
  res.json({ status: 'running', message: 'Smart Unified Donation System API Server' });
});

// Configure Socket.IO
const io = socketio(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});
const socketService = require('./services/socketService');
socketService.initialize(io);
require('./sockets/socketHandler')(io);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`SUDS API Server running on port ${PORT}`);
  
  // Start background services
  const { startFreshnessCron } = require('./services/foodFreshnessService');
  startFreshnessCron();
});
