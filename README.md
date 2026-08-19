# Smart Unified Donation System (SUDS)

## 1. Project Overview
SUDS is a highly scalable, real-time donation management platform designed to eliminate food waste, redistribute critical relief supplies, and manage emergency blood requests securely. It bridges the gap between Donors, Logistics NGOs, Receivers, and Hospitals.

## 2. Problem Statement
Critical resources like surplus food expire due to inefficient logistics, while hospitals struggle to source specific blood groups in real-time. Traditional peer-to-peer donations lack medical verification, accountability, and privacy.

## 3. Objectives
- Zero Food Waste through immediate geospatial matching.
- Secure, medically-verified Blood Requests.
- Privacy-first direct donor-to-receiver fallback when logistics fail.

## 4. Key Features
- **Real-Time Logistics**: Socket.IO powered geospatial updates.
- **Strict State Machine**: Idempotent transitions block illegal workflow jumps.
- **Privacy Enforcement**: Contact details and precise coordinates are stripped until logistics are actively `ASSIGNED`.
- **Atomic Concurrency (Phase 14)**: Safe Direct Donor-to-Receiver fallback using MongoDB `updateOne` locks to prevent duplicate assignments.

## 5. User Roles
- **Donor**: Contributes Food, Clothes, or Blood. Cannot access logistics APIs.
- **Receiver**: Individuals/Shelters seeking resources.
- **NGO**: Verified logistics partners operating fleets.
- **Hospital**: Medical entities authorized to verify Blood Emergencies.
- **Blood Bank**: Manages localized blood inventory.
- **Admin**: Oversight authority. *Cannot be publicly registered.*

## 6. Technology Stack
- **Frontend**: React (Vite), Tailwind CSS, Leaflet Maps.
- **Backend**: Node.js, Express.js.
- **Database**: MongoDB (Mongoose).
- **Real-Time**: Socket.IO.
- **Security**: JWT Bearer Tokens, bcrypt, Atomic DB queries.
- **Notifications**: Ethereal (Dev) / SMTP (Prod), Firebase Cloud Messaging.

## 7. System Architecture
Client Browser <--> Vite Host <--> Node.js API (CORS restricted) <--> MongoDB Atlas.
Asynchronous tasks (Email/Push) are dispatched by dedicated service modules.

## 8. Application Workflow
*For extensive details, refer to `docs/workflows.md`.*

## 9. Food Donation Workflow
`CREATED` -> `VERIFIED` -> `NGO_MATCHING` -> `NGO_ASSIGNED` -> `PICKUP_IN_PROGRESS` -> `COMPLETED`.

## 10. Clothes Donation Workflow
Identical matching pipeline to Food, bypassing strict freshness temporal limits.

## 11. Blood Donation Workflow
Hospital `CREATED` -> Public `DONOR_MATCHING` -> Donor `SCREENING_PENDING` -> Hospital `DONATION_SCHEDULED` -> `BLOOD_COLLECTED`.

## 12. NGO Matching Workflow
Backend queries active NGO drivers within a 10km radius using geospatial indexing.

## 13. Direct Donor → Receiver Fallback (Phase 14)
If no NGOs are available, the donation rolls back to `VERIFIED`. Donors can directly search for nearby Receivers. Offering a donation securely locks it (`PROPOSED` match, `ASSIGNED` donation state).

## 14. Real-Time Notification Workflow
Notifications (Socket.IO + FCM + Email) are inserted into MongoDB with an `idempotencyKey` to guarantee users are never spammed by duplicate queue triggers.

## 15. Admin Workflow
Admins monitor analytics, verify incoming donations, and suspend malicious actors. Governed by strict IDOR boundaries. (See `docs/admin-guide.md`).

## 16. Authentication & Authorization
Stateless JWT payload carries `id` and `role`. The `auth.js` middleware enforces resource ownership.

## 17. Privacy & Security
`stripSensitiveInfo()` removes precise coordinates, passwords, and phones from all unauthenticated or broad payload queries. (See `docs/security.md`).

## 18. Database
Mongoose schema enforces strict references. Production failure explicitly returns `HTTP 503` rather than silently writing to volatile memory arrays.

## 19. Local Installation
(See `docs/local-development.md`)

## 20. Environment Configuration
(See `docs/environment-setup.md`)

## 21. Running Frontend
```bash
cd client && npm run dev
```

## 22. Running Backend
```bash
cd server && npm run dev
```

## 23. Development Login Information
Admin accounts must be created locally using `npm run seed:admin` in the `server` directory.

## 24. Testing
Run the test scripts located in the `scratch/` directory using Node.

## 25. Production Deployment
(See `docs/deployment.md` and `docs/production-checklist.md`)

## 26. Known Limitations
- Push notifications require Firebase Admin credentials.
- Real SMTP delivery requires valid credentials (defaults to Ethereal dev console otherwise).

## 27. Future Improvements
- Deeper WCAG accessibility contrast testing.
- SMS Twilio integration for offline users.

## 28. Project Structure
(See `docs/project-structure.md`)
