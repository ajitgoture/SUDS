# Security & Privacy Guidelines

SUDS takes donor and receiver privacy extremely seriously, particularly when handling personal contact information and exact GPS coordinates.

## 1. Privacy Stripping
The backend uses a strict `stripSensitiveInfo(user)` utility function across all `populate()` calls for public feeds and unauthenticated matching routes.
- **Hidden Fields**: Passwords, `email`, `phone`, and exact `location.coordinates`.
- **Visible Data**: Only generalized regions or distances are exposed to the public feed.
- **Unlock Condition**: Exact coordinates and phone numbers are ONLY unlocked when an NGO is formally `ASSIGNED` to a logistics run, or when a Receiver explicitly marks a Direct Offer as `ACCEPTED`.

## 2. Authentication & Authorization
- **JWT**: Stateless Bearer tokens encode the user's ID and Role.
- **Resource-level Authorization**: The `auth.js` middleware ensures a User cannot edit or delete another user's donation (IDOR protection).
- **Admin Boundaries**: Admin endpoints strictly check `req.user.role === 'admin'`. Unauthorized users receive `403 Forbidden`.

## 3. Production DB Failure Protection
SUDS is hardened against database connection drops.
If `NODE_ENV=production` and the MongoDB connection (`mongoose.connection.readyState !== 1`) drops, SUDS globally intercepts any `POST, PUT, PATCH, DELETE` mutation operation and strictly returns `HTTP 503 Service Unavailable`. 
**Why?** The system explicitly refuses to silently write to in-memory array fallbacks in production, preventing data loss and split-brain synchronization issues when the DB reconnects.

## 4. Atomic Concurrency Protection (Phase 14)
When a donor triggers the Direct Fallback and offers a donation to a Receiver, a race condition exists if two donors try to lock the same receiver, or if a donor offers a donation to two receivers who click "Accept" at the exact same millisecond.
- **Fix**: The backend uses MongoDB's atomic `updateOne` combined with state predicates (e.g., `status: 'MATCHING'`). Exactly one thread will successfully transition the state to `ASSIGNED`, while parallel threads will fail the predicate check and return `409 Conflict`.

## 5. Notification Idempotency
To prevent users from being spammed by duplicate emails/pushes if a workflow stutters, the `Notification` model enforces uniqueness via an `idempotencyKey` index. The database mathematically blocks duplicate inserts for the same exact event instance.
