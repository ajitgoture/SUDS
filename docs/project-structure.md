# Project Structure

SUDS is divided into a decoupled Monorepo: `client` (React/Vite) and `server` (Node/Express).

## Client Directory (`/client`)

- **`/src/components/`**: Reusable React UI elements (e.g., `Common/Navbar.jsx`, `Notifications/NotificationCenter.jsx`).
- **`/src/context/`**: React Context providers managing global state (`AppContext.jsx`, `SocketContext.jsx`, `AuthContext.jsx`).
- **`/src/pages/`**: Primary route views organized by domain:
  - `/Auth/`: Login, Register.
  - `/Blood/`: Emergency Feed, Request Tracker.
  - `/BloodBank/`: Portal for blood bank inventory.
  - `/Admin/`: Admin dashboard and user management.
  - `/Donations/`: Food, Clothes, Relief requests.
  - `/Chat/`: Real-time messaging.
  - `/Tracking/`: Live logistics tracking (Leaflet).
- **`/src/services/`**: Frontend API wrappers (if isolated).
- **`/src/locales/`**: i18n localization files.

## Server Directory (`/server`)

- **`/config/`**: Database and environment initialization.
- **`/controllers/`**: Core HTTP request handlers.
  - `authController.js`: Registration, Login.
  - `donationController.js`: Food/Clothes creation and matching APIs.
  - `locationController.js`: Geospatial lookups.
- **`/middleware/`**: Request interceptors.
  - `auth.js`: JWT verification and RBAC (`req.user.role`).
- **`/models/`**: Mongoose Schemas.
  - `User.js`, `Donation.js`, `Auxiliary.js` (Audit Logs, Notifications).
- **`/routes/`**: Express API route definitions (`api.js`).
- **`/services/`**: Abstracted business logic.
  - `statusMachine.js`: Strict state transition guard rails.
  - `matchingService.js`: Geospatial NGO/Receiver matching algorithms.
  - `emailService.js`: Ethereal/SMTP dispatcher.
  - `notificationService.js`: Push and DB notification logger.
- **`/sockets/`**: Socket.IO event handlers (`socketHandler.js`).
- **`/scripts/`**: Operational utility scripts.
  - `seedAdmin.js`: Secure initialization script for creating the first Admin.
