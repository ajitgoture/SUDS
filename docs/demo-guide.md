# SUDS Demonstration Guide

This guide outlines a clean 10-15 minute demonstration flow optimized for college/project presentations.

## Recommended Flow

1. **Introduction (1 min)**
   - Open the SUDS Landing Page.
   - Explain the core problem: Eliminating food waste and managing critical relief supplies securely.

2. **Donor Registration (2 min)**
   - Demonstrate the public registration flow.
   - Show how the donor enters location data gracefully.

3. **Creating a Donation (2 min)**
   - Log in as the Donor.
   - Navigate to **Donate Food**.
   - Fill out the payload (type, quantity, preparation time).
   - Show the initial `CREATED` state.

4. **Admin Verification (2 min)**
   - Open an incognito window or distinct browser.
   - Log in using the seeded **Admin** credentials (explain that Admins cannot publicly register).
   - Show the Admin Dashboard metrics (Live Users, Donations).
   - Navigate to the Food oversight pane and **Verify** the donor's submission.

5. **Direct Fallback Demo (Phase 14) (4 min)**
   - *Scenario*: No NGOs accepted the logistics.
   - Back on the Donor's screen, demonstrate the `VERIFIED` state triggering the fallback mechanism.
   - Click to search for nearby **Receivers**.
   - Show how exact phone numbers and GPS are hidden (Privacy).
   - Send an Offer to a Receiver (creates a `DonationMatch`).
   - Log in as the Receiver, receive the real-time Notification, and click **Accept**.
   - Show the UI dynamically unlocking the contact details for direct handoff.

6. **Blood Emergency Workflow (2 min)**
   - Log in as a Hospital/Receiver.
   - Create an Emergency Blood Request.
   - Show the public feed instantly updating (Socket.IO).
   - Explain the Hospital screening requirement (`statusMachine.js`).

7. **Conclusion (1 min)**
   - Explain the tech stack: MongoDB, Express, React, Node.js, Socket.IO.
   - Reiterate Security: JWT, RBAC, IDOR protections, and atomic `updateOne` concurrency handling.
