# Application Workflows

SUDS implements precise state machines (governed by `server/services/statusMachine.js`) to guarantee secure, idempotent transitions. This document details the lifecycle of each donation/request type.

## 1. Food Donation Workflow
Food donations are highly sensitive to freshness.

1. **CREATED**: Donor submits a food donation payload (type, quantity, preparation time).
2. **VERIFIED**: Admin manually inspects the food details and approves it for matching, or automated systems bypass this if pre-verified.
3. **NGO_MATCHING**: The system queries active NGOs within a 10km radius (`matchingService.js`) and calculates a match score.
4. **NGO_ASSIGNED**: An eligible NGO accepts the logistics assignment.
5. **PICKUP_IN_PROGRESS**: The NGO logistics partner is en route to the donor's coordinates.
6. **COMPLETED**: The NGO confirms pickup and successful delivery to a shelter.

### NGO Unavailable Fallback (Direct Donor -> Receiver)
If no NGO accepts the assignment, or the logistics queue is full:
1. **NGO_MATCHING -> VERIFIED**: Admin/System determines NGO unavailability.
2. **MATCHING**: Donor triggers a direct search for nearby Receivers (`matchingService.js`).
3. **PROPOSED**: Donor selects a receiver and sends a direct offer. A `DonationMatch` document is created with status `PROPOSED`. The FoodDonation state transitions to `ASSIGNED` to lock it from other matches.
4. **Receiver Acceptance**: 
   - Accept: DonationMatch becomes `ACCEPTED`. Donor and Receiver contact details are unlocked. 
   - Reject: DonationMatch becomes `REJECTED`. FoodDonation rolls back from `ASSIGNED` to `VERIFIED`.

## 2. Clothes Donation Workflow
Clothes follow the exact same unified matching pipeline as Food donations, but without the strict freshness constraints. 

1. **CREATED** -> **VERIFIED** -> **NGO_MATCHING** -> **NGO_ASSIGNED** -> **PICKUP_IN_PROGRESS** -> **COMPLETED**.
2. **Direct Fallback**: Identical to Food; donors can directly offer clothes to verified receivers if logistics fail.

## 3. Blood Donation Workflow
Blood workflows are highly restrictive and heavily rely on Hospitals and Blood Banks for medical screening.

### Blood Emergency Request
1. **CREATED**: Hospital or Receiver creates an emergency Blood Request (A+, B-, etc.).
2. **VERIFIED**: Medical authenticity is confirmed.
3. **DONOR_MATCHING**: Request appears on the public `BloodEmergencyFeed` and SMS/Push notifications broadcast to eligible nearby donors.

### Donor Response Lifecycle
When a Donor clicks "Donate Now" on a request:
1. **SCREENING_PENDING**: A `BloodDonorResponse` is created. The donor must physically visit the hospital/camp for screening.
2. **DONATION_SCHEDULED**: Hospital approves screening; slot is booked.
3. **BLOOD_COLLECTED**: Blood successfully extracted.
4. **REQUEST_COMPLETED**: The overarching BloodRequest is fulfilled.

*Note: If the donor fails medical screening, the response becomes `REJECTED` and the BloodRequest remains in `DONOR_MATCHING`.*
