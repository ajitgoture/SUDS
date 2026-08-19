require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

mongoose.connect(process.env.MONGO_URI).then(async () => {
  const User = require('./models/User');
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash('admin', salt);
  await User.updateOne({ email: 'admin@suds.org' }, { $set: { password: hash } });
  console.log('Password reset to admin');
  process.exit(0);
});
