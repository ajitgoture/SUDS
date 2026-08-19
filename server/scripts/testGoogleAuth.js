require('dotenv').config();

console.log('====================================');
console.log('   Google OAuth Configuration Test  ');
console.log('====================================\n');

let allPassed = true;

// 1. Check required environment variables
const requiredVars = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_CALLBACK_URL'];
requiredVars.forEach(v => {
  if (!process.env[v]) {
    console.error(`❌ Missing environment variable: ${v}`);
    allPassed = false;
  } else if (process.env[v].includes('your-actual')) {
    console.error(`❌ Environment variable ${v} is using a placeholder value.`);
    allPassed = false;
  } else {
    // Only print partial for security
    const secureVal = v === 'GOOGLE_CLIENT_SECRET' ? '********' : process.env[v].substring(0, 15) + '...';
    console.log(`✅ ${v} is configured: ${secureVal}`);
  }
});

if (process.env.GOOGLE_CALLBACK_URL && !process.env.GOOGLE_CALLBACK_URL.startsWith('http')) {
  console.error('❌ GOOGLE_CALLBACK_URL must be an absolute URL starting with http:// or https://');
  allPassed = false;
}

if (process.env.GOOGLE_CALLBACK_URL && process.env.GOOGLE_CALLBACK_URL.endsWith('/')) {
  console.error('❌ GOOGLE_CALLBACK_URL must not have a trailing slash.');
  allPassed = false;
}

console.log('\n====================================');
if (allPassed) {
  console.log('✅ Local configuration appears correct!');
  console.log('\nNext steps:');
  console.log('1. Ensure Google Cloud Console Authorized JavaScript origins has: http://localhost:5173');
  console.log('2. Ensure Google Cloud Console Authorized redirect URIs has exactly: ' + process.env.GOOGLE_CALLBACK_URL);
  console.log('3. Run the application and test the frontend login button with a real Google account.');
} else {
  console.log('❌ Configuration issues found. Please fix the above errors in your .env file.');
  console.log('Do NOT commit your actual secrets. Reference docs/google-oauth-setup.md for help.');
}
console.log('====================================\n');
process.exit(allPassed ? 0 : 1);
