require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

async function resetAdminPassword() {
  await mongoose.connect(process.env.MONGO_URI);
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('admin123', salt);
  
  const result = await User.updateOne(
    { email: 'admin@suds.org' },
    { $set: { password: hashedPassword } }
  );
  
  console.log('Password reset result:', result);
  process.exit();
}
resetAdminPassword();
