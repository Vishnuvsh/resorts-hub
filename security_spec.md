# Malabar Haven Security Specification

## Data Invariants
1. **Default Deny**: All unmatched Firestore paths are strictly denied (`allow read, write: if false`).
2. **Identity Integrity**: Users can only create or modify their own `/users/{userId}` document and `/users/{userId}/favorites/{resortId}` subcollection, and cannot self-assign admin privileges.
3. **PII Isolation**: `/users/{userId}` and `/inquiries/{inquiryId}` contain personal contact details (`email`, `guestPhone`, `guestEmail`) and are never blanket-readable. Only the owning user, the target resort's verified owner (for inquiries), or an admin may read them.
4. **Resort Ownership & Consistency**: Only verified signed-in users can create resorts (with `ownerId == request.auth.uid`), and only the resort owner or an admin may update or delete a resort. `ownerId` and `createdAt` are strictly immutable.
5. **Inquiry Relational Sync & Terminal Locking**: Inquiries must reference an existing `/resorts/{resortId}` document whose `ownerId` matches `resortOwnerId`, must start in `status == 'pending'`, and once transitioned to `'confirmed'` or `'declined'`, non-admins cannot reopen or alter them.
6. **Temporal Integrity & Volumetric Bounds**: All `createdAt`/`updatedAt` fields must equal `request.time`, all document IDs must satisfy `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and every string and array enforces strict size limits.

## The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Admin Privilege Escalation**: Creating `/users/u1` with `{ role: "admin" }`.
2. **Ghost Field Injection on Resort**: Creating `/resorts/r1` with an extra shadow field `isVerified: true`.
3. **Owner Spoofing on Resort**: User `u1` creating `/resorts/r2` with `ownerId: "u2"`.
4. **Immutable Field Tampering**: Updating `/resorts/r1` to change `ownerId` or `createdAt`.
5. **Path ID Poisoning**: Creating `/resorts/a*1500` or `/resorts/bad$id` with invalid characters.
6. **PII Blanket Read Attempt**: User `u2` calling `get` or `list` on `/users/u1`.
7. **Cross-User Favorite Tampering**: User `u2` writing to `/users/u1/favorites/r1`.
8. **Orphaned Inquiry Creation**: Creating `/inquiries/inq1` for a non-existent `resortId: "ghost-resort"`.
9. **Inquiry State Shortcutting**: Creating `/inquiries/inq2` directly with `status: "confirmed"`.
10. **Terminal State Mutation**: Resort owner attempting to update an inquiry whose existing status is already `"confirmed"`.
11. **Value Poisoning on Inquiry Update**: Owner updating inquiry `status` to a 500-char string or boolean.
12. **Client Timestamp Spoofing**: Submitting `createdAt` with a client-forged timestamp instead of `request.time`.
