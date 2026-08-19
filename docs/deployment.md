# SUDS Deployment Guide

## Architecture Overview
SUDS is a decoupled MERN stack application requiring:
1. **Frontend:** React + Vite (Static site host)
2. **Backend:** Node.js + Express + Socket.IO (Compute provider)
3. **Database:** MongoDB Atlas (Database provider)

## 1. Prepare Environment Variables
Refer to `docs/environment-setup.md` to collect your production keys.

## 2. Deploy Database (MongoDB Atlas)
1. Ensure your MongoDB Atlas cluster is live.
2. Under **Network Access**, whitelist your Backend server's static IP address (or allow `0.0.0.0/0` if your host dynamically assigns IPs, though VPC peering is preferred).
3. **CRITICAL:** Rotate your database passwords. Never use development credentials in production.

## 3. Deploy Backend (Node.js)
The backend can be hosted on platforms like Render, Railway, AWS App Runner, or DigitalOcean App Platform.
1. Connect your repository to the hosting provider.
2. Set the build command: `cd server && npm install`
3. Set the start command: `node server.js`
4. Enter all environment variables exactly as outlined in `docs/production-checklist.md`.
5. Ensure the platform supports **WebSockets** (Socket.IO).
6. Ensure the service provides an HTTPS endpoint (e.g., `https://api.yourdomain.com`).

## 4. Deploy Frontend (React + Vite)
The frontend can be hosted on platforms like Vercel, Netlify, or Cloudflare Pages.
1. Connect your repository to the hosting provider.
2. Set the Root Directory to `client/`.
3. Set the Build Command to `npm run build`.
4. Set the Output Directory to `dist/`.
5. Add `.env` variables if required by your Vite setup (e.g., `VITE_API_URL` if you choose to hardcode, though the current app dynamically infers it or uses environment variables securely).
6. Enable SPA routing (redirect all 404s to `index.html`).

## 5. Post-Deployment Verification
1. Access the frontend via HTTPS.
2. Register a test user.
3. Attempt Google OAuth login.
4. Verify email delivery.
5. Create a test donation and verify Socket.IO real-time updates.
