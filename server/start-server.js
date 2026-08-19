const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
const dbPath = path.join(dataDir, 'db');
const logFile = path.join(dataDir, 'mongod.log');

if (!fs.existsSync(dbPath)) {
  fs.mkdirSync(dbPath, { recursive: true });
}

const mongodPath = "C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe";

if (fs.existsSync(mongodPath)) {
  try {
    console.log('Starting local MongoDB daemon process...');
    // Launch mongod asynchronously
    const child = spawn(mongodPath, [
      '--dbpath', dbPath,
      '--port', '27017',
      '--bind_ip', '127.0.0.1',
      '--logpath', logFile,
      '--logappend'
    ], {
      detached: true,
      stdio: 'ignore'
    });
    child.unref();
    console.log('MongoDB daemon spawned cleanly.');
  } catch (e) {
    console.warn('Could not spawn mongod directly:', e.message);
  }
}

// Start Express Server after 2 seconds to let mongod open port 27017
setTimeout(() => {
  console.log('Starting Express API Server...');
  require('./server.js');
}, 2000);
