# Environment Setup Guide

## Local Development
1. Copy `.env.example` to `.env` inside the `server/` directory.
2. MongoDB requires a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster. Add your current IP to the Network Access whitelist.
3. Replace the placeholder `MONGO_URI` with your cluster's connection string.
4. For local testing, leave `EMAIL_HOST` empty to automatically use the Ethereal Mock Email service.

## Production
1. Do **NOT** use `.env` files in production environments unless explicitly required by your VM host.
2. Enter the variables directly into your Hosting Provider's dashboard (e.g., Render Environment Variables, Vercel Environment Variables).
3. Generate a secure `JWT_SECRET` using a tool like `openssl rand -hex 64`.
4. Replace `CLIENT_URL` with your exact frontend domain, including `https://`. Do not include a trailing slash.

## Security Practices
- Never commit `.env` files.
- Never share your database credentials.
- Rotate credentials immediately if they are ever pushed to a public repository.
