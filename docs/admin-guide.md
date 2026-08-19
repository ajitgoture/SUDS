# Admin System Guide

The Admin role in SUDS is the highest-level oversight authority, strictly responsible for platform governance, verification, and abuse mitigation. 

## Registration & Login
**CRITICAL SECURITY RULE:** Admin accounts **cannot** be created through the public registration portal. 
They must be provisioned securely by developers via the backend seeding script (`npm run seed:admin`). This guarantees public users can never forge admin rights during sign-up.

## Admin Dashboard Capabilities
- **Analytics View**: Aggregates live MongoDB statistics (Total Users, Active Donations, Matches) without relying on hardcoded mock values.
- **User Management**: Admins can suspend or verify users. 
- **Food & Clothes Oversight**: Admins verify incoming donations, ensuring malicious or fake items are rejected before reaching the matching algorithm.
- **Blood Oversight**: Admins monitor blood requests and bank inventories.
- **Audit Logs**: Every sensitive mutation performed by an admin is permanently recorded with the Admin ID, Action, Resource, Target, and Timestamp.

## Security Restrictions
Admins hold sweeping powers, but are hard-constrained by the following rules to prevent catastrophic system collapse:
1. **Self-Suspension Blocked**: An Admin cannot suspend their own account.
2. **Final Admin Lock**: An Admin cannot suspend another Admin if it leaves the system with zero active Admins.
3. **No Credential Access**: Admins cannot view or intercept passwords, JWTs, or OAuth tokens of any user.
4. **State Machine Integrity**: Admins cannot manually force a donation into an illegal state (e.g., from `COMPLETED` back to `CREATED`). They must follow the transitions explicitly allowed by `statusMachine.js`.
5. **Medical Screening**: Admins cannot bypass the physical medical screening requirement for Blood Donors. The hospital holds ultimate authority over blood collection statuses.
6. **Logistics Integrity**: Admins cannot manually spoof or fake NGO availability. The system strictly relies on authentic geospatial queries.
