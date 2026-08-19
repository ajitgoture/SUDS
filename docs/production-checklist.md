# Production Environment Checklist

Use this checklist to provision your production environment variables for the Backend server. **NEVER** commit this file with real values filled in.

- [ ] `NODE_ENV` = `production`
- [ ] `PORT` = (Provided by host, usually `8080` or `5000`)
- [ ] `MONGO_URI` = `[YOUR MONGODB ATLAS PRODUCTION CONNECTION STRING]`
- [ ] `JWT_SECRET` = `[A 64-CHARACTER CRYPTOGRAPHICALLY SECURE RANDOM STRING]`
- [ ] `CLIENT_URL` = `https://www.your-production-frontend-domain.com`

### Google OAuth (Required for SSO)
- [ ] `GOOGLE_CLIENT_ID` = `[YOUR GOOGLE OAUTH CLIENT ID]`
- [ ] `GOOGLE_CLIENT_SECRET` = `[YOUR GOOGLE OAUTH CLIENT SECRET]`
- [ ] `GOOGLE_CALLBACK_URL` = `https://api.your-production-backend-domain.com/api/auth/google/callback`

### Email Delivery (Required for transaction safety)
- [ ] `EMAIL_HOST` = `smtp.your-provider.com`
- [ ] `EMAIL_PORT` = `465` (or `587`)
- [ ] `EMAIL_USER` = `[SMTP USERNAME]`
- [ ] `EMAIL_PASSWORD` = `[SMTP PASSWORD]`

### Firebase Push Notifications (Optional)
- [ ] `FIREBASE_PROJECT_ID` = `[YOUR FIREBASE PROJECT ID]`
- [ ] `FIREBASE_CLIENT_EMAIL` = `[YOUR FIREBASE SERVICE ACCOUNT EMAIL]`
- [ ] `FIREBASE_PRIVATE_KEY` = `[YOUR FIREBASE PRIVATE KEY INCLUDING \n NEWLINES]`

### Admin Provisioning
Run the seed script locally against your production database **once** before launch:
`ADMIN_SEED_EMAIL=admin@yourdomain.com ADMIN_SEED_PASSWORD=SuperSecret123 npm run seed:admin`
