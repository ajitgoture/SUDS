# Direct Donor to Receiver Fallback (Phase 14)

SUDS is designed primarily to route donations through verified NGO logistics partners. However, in regions where NGOs are saturated, offline, or unavailable, donations risk expiring. The Phase 14 fallback introduces a secure peer-to-peer routing mechanism.

## Purpose
To ensure zero food waste and immediate clothing redistribution when institutional logistics fail. A donor must **never** bypass NGOs if logistics are available. The fallback is triggered strictly when the overarching donation state rolls back from `NGO_MATCHING` to `VERIFIED` and NGOs are confirmed unavailable.

## Workflow Execution

1. **Eligibility Check**: The donor triggers a search for nearby verified receivers (`matchingService.js`). Only active receivers within geographic bounds are returned.
2. **Offer Dispatch**: The donor selects a receiver and sends an offer.
3. **Atomic Concurrency Lock**: 
   - A `DonationMatch` document is created with status `PROPOSED`.
   - To prevent multiple receivers from accepting the same donation simultaneously, the `FoodDonation` / `ClothesDonation` document's state atomically transitions to `ASSIGNED`.
   - The `offerReceiver` API route utilizes `updateOne` with strict state predicates (e.g., `status: 'MATCHING'`) to eliminate race conditions.
4. **Receiver Decision**:
   - **Accept**: The `DonationMatch` becomes `ACCEPTED`. The system securely unlocks contact details (phone, email, coordinates) for both parties to coordinate direct handoff.
   - **Reject**: The `DonationMatch` becomes `REJECTED`. Crucially, the `statusMachine.js` allows the donation to gracefully roll back from `ASSIGNED` to `VERIFIED`, freeing it to be matched with someone else.

## Security Controls
- **Data Privacy**: Contact details and exact coordinates are strictly stripped (`stripSensitiveInfo()`) until the `DonationMatch` reaches `ACCEPTED`.
- **State Enforcement**: Controllers never manually update `status`. They must pass requested transitions through `statusMachine.isValidTransition()`, guaranteeing that illegal workflow jumps cannot occur.
