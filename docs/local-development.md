# Local Development & Setup Guide

This guide explains how to run the SUDS application locally on your machine.

## Prerequisites
- **Node.js** (v18+)
- **MongoDB** (Local instance or Atlas cluster)

## 1. Environment Variables
1. Navigate to the `server/` directory.
2. Copy `.env.example` to `.env`.
   ```bash
   cd server
   cp .env.example .env
   ```
3. Update `.env` with your `MONGO_URI` and `JWT_SECRET`. 

## 2. Running the Backend Server
The backend runs on Express and Socket.IO.
Open Terminal 1:
```bash
cd server
npm install
npm run dev
```
The API will start at `http://localhost:5000`.

## 3. Running the Frontend Client
The frontend is built with React, Vite, and Tailwind CSS.
Open Terminal 2:
```bash
cd client
npm install
npm run dev
```
The Client will start at `http://localhost:5173`.

## 4. Creating the Development Admin
Admin users cannot register through the normal public interface. You must seed the first admin account via the terminal.

1. Ensure your MongoDB connection is running.
2. Ensure you are NOT running in `NODE_ENV=production` (the script blocks execution in production).
3. From the `server` directory, run:
```bash
npm run seed:admin
```
4. The script will output a secure credential pair. **Copy this down**, as the password is hashed immediately and cannot be recovered.
5. Log in at `http://localhost:5173/` using the generated credentials to access the Admin Dashboard.
