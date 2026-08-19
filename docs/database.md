# Database Documentation

SUDS is powered by MongoDB (Mongoose ODM). Below are the core models driving the application.

## 1. User (`server/models/User.js`)
Stores all participant data regardless of role.
- **Fields**: `name`, `email`, `password`, `phone`, `role` (enum: donor, receiver, ngo, hospital, blood_bank, admin), `location.coordinates`.
- **Privacy**: Passwords are bcrypt-hashed. `coordinates`, `email`, and `phone` are frequently stripped by backend utilities when returning data to unauthorized parties.
- **Status**: `isVerified`, `status` (active/suspended).

## 2. FoodDonation (`server/models/Donation.js`)
Tracks food specific variables.
- **Fields**: `donor`, `foodType`, `quantity`, `preparationTime`, `expiryTime`.
- **State Machine Fields**: `status` (CREATED, VERIFIED, NGO_MATCHING, ASSIGNED, PICKUP_IN_PROGRESS, COMPLETED).

## 3. ClothesDonation (`server/models/Donation.js`)
Shares the generic Donation schema but tailored to clothing.
- **Fields**: `donor`, `clothesType`, `size`, `condition`, `quantity`.
- **State Machine Fields**: Mirrors FoodDonation states.

## 4. BloodRequest (`server/models/Auxiliary.js`)
Emergency tracking.
- **Fields**: `requester` (User), `patientName`, `bloodGroup`, `unitsRequired`, `urgency`, `hospital` (User).
- **Status**: `DONOR_MATCHING`, `FULFILLED`, `CANCELLED`.

## 5. BloodDonorResponse (`server/models/Auxiliary.js`)
Tracks individual donor journeys to the hospital.
- **Fields**: `bloodRequest`, `donor`, `status` (SCREENING_PENDING, DONATION_SCHEDULED, BLOOD_COLLECTED, REJECTED).

## 6. DonationMatch (`server/models/Donation.js`)
The critical bridge document between a Donor, a Receiver, and a Donation (Food/Clothes) during the Direct Fallback workflow (Phase 14).
- **Fields**: `donation`, `donationModel` (dynamic ref), `donor`, `receiver`, `status` (PROPOSED, ACCEPTED, REJECTED).

## 7. Notification (`server/models/Auxiliary.js`)
- **Fields**: `recipient`, `title`, `message`, `type`, `read`, `idempotencyKey` (Unique index to prevent duplicate inserts from parallel queues).

## 8. AuditLog (`server/models/Auxiliary.js`)
Append-only ledger for Admin oversight.
- **Fields**: `adminId`, `action`, `resource`, `targetId`, `timestamp`.

## 9. BloodBankInventory (`server/models/Auxiliary.js`)
- **Fields**: `bloodBank` (User), `inventory` (Map of blood types to integer quantities), `lastUpdated`.
