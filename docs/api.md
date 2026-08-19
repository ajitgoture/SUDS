# SUDS API Documentation

The SUDS backend uses an Express Router (`server/routes/api.js`). All routes are prefixed with `/api`. 
Protected routes require a Bearer token in the `Authorization` header.

## Authentication
### `POST /api/auth/register`
- **Auth Required**: No
- **Role**: `donor`, `receiver`, `ngo`, `hospital`, `blood_bank` (Note: `admin` is blocked)
- **Request Body**: `name`, `email`, `password`, `phone`, `role`, `location`
- **Response**: JWT and User Document.

### `POST /api/auth/login`
- **Auth Required**: No
- **Request Body**: `email`, `password`
- **Response**: JWT and User Document.

## Donations & Matching
### `POST /api/donations/food`
- **Auth Required**: Yes
- **Role**: `donor`
- **Request Body**: `foodType`, `quantity`, `preparationTime`, `expiryTime`, `pickupLocation`
- **Response**: Created `FoodDonation` document.

### `GET /api/donations/matches/:type/:id`
- **Auth Required**: Yes
- **Role**: `donor` (when seeking receiver) or `ngo` (when seeking logistics)
- **Response**: A dynamically scored array of nearby matching entities. Strips exact GPS/phone numbers from the payload.

### `POST /api/donations/offer-receiver`
- **Auth Required**: Yes
- **Role**: `donor`
- **Request Body**: `donationId`, `donationType`, `receiverId`
- **Response**: Creates `DonationMatch` with status `PROPOSED`. Safely locks the Donation using atomic `updateOne`.

### `POST /api/donations/respond-receiver-offer`
- **Auth Required**: Yes
- **Role**: `receiver`
- **Request Body**: `matchId`, `action` ('ACCEPT' or 'REJECT')
- **Response**: If ACCEPTED, unlocks contact details. If REJECTED, rolls back the original donation state to `VERIFIED`.

## Blood Requests
### `POST /api/donations/blood`
- **Auth Required**: Yes
- **Role**: `hospital`, `receiver`
- **Request Body**: `patientName`, `bloodGroup`, `unitsRequired`, `emergencyLevel`, `hospitalName`
- **Response**: Broadcasts a global real-time event and pushes FCM notifications to nearby donors.

### `POST /api/donations/blood-response/:id`
- **Auth Required**: Yes
- **Role**: `donor`
- **Response**: Creates a `BloodDonorResponse` with `SCREENING_PENDING`.

## Admin
*All routes below require `role: admin`.*
### `GET /api/admin/analytics`
- **Response**: Aggregated DB counts for Users, Matches, Food/Clothes/Blood queries.
### `GET /api/admin/audit-logs`
- **Response**: Historical array of admin mutation actions.
### `PUT /api/admin/users/:id/suspend`
- **Request Body**: `reason`
- **Response**: Suspends the user globally. Blocks self-suspension or zero-admin scenarios.
