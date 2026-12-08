# Security Specification: KheradYar Persistent Guest Trials & Renewal Requests

## 1. Data Invariants
1. **Admin Bootstrap & RBAC**: Only verified email `saeid.kheradmandy@gmail.com` (`request.auth.token.email_verified == true`) or UIDs present in `/admins/{uid}` possess admin privileges.
2. **Guest Trial Integrity**:
   - Every `/guestTrials/{trialId}` document MUST belong to a valid `ownerUid` matching `^[a-zA-Z0-9_\-]+$` and length `<= 128`.
   - Non-admin users can ONLY create `/guestTrials/{request.auth.uid}` once as an unsubscribed profile strictly with `plan == 'unsubscribed'`, `status == 'expired'`, `deviceIds.size() <= 1`, `ownerUid == request.auth.uid`, and `expiresAt == registeredAt`.
   - Every `/guestTrials/{trialId}` document bounds `deviceIds.size() <= 2` (maximum 1 laptop/desktop and 1 mobile per subscription).
   - Non-admin users can NEVER modify `expiresAt`, `plan`, `status`, `amountToman`, `approvedByEmail`, `ownerUid`, `registeredAt`, or `createdAt` on update.
   - Only `isAdmin()` can grant paid renewal plans (`monthly_1m`, `quarterly_3m`, `semiannual_6m`, `annual_12m`) or extend `expiresAt`.
   - PII Isolation: `get` and `list` on `/guestTrials` require `isAdmin()` or `resource.data.ownerUid == request.auth.uid`.
3. **Renewal Request & Receipt Integrity**:
   - Non-admin users can ONLY create `/renewalRequests/{requestId}` with `ownerUid == request.auth.uid`, `status == 'pending'`, no `approvedRenewalToken` or `approvedByEmail`, valid plan+amount pairing (`monthly_1m`/500000/30, `quarterly_3m`/1400000/90, `semiannual_6m`/2600000/180, `annual_12m`/5000000/365), and receipt payload bounded `<= 400000` characters.
   - Only `isAdmin()` can update `/renewalRequests/{requestId}` (to set `status: 'approved' | 'rejected' | 'suspended'`, `approvedRenewalToken`, `approvedByEmail`). Once `status == 'approved'`, non-admins cannot alter it.
   - `get` and `list` on `/renewalRequests` strictly require `isAdmin() || resource.data.ownerUid == request.auth.uid`.
4. **Temporal & Schema Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create/update; strict key allowlists (`hasAll` + `hasOnly`) and `isValidId()` on all document paths.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read/Write**: Unauthenticated `get`/`list`/`create` on `/guestTrials` or `/renewalRequests`.
2. **Shadow Field Injection on GuestTrial**: Non-admin `create` on `/guestTrials/{uid}` including extra field `isAdmin: true` or `shadowBypass: 1`.
3. **Self-Granted Paid Plan**: Non-admin `create` on `/guestTrials/{uid}` setting `plan: 'annual_12m'` or `expiresAt: 9999999999999`.
4. **Trial Extension via Update**: Non-admin `update` on `/guestTrials/{uid}` attempting to modify `expiresAt` or `plan`.
5. **Identity Spoofing on GuestTrial**: Authenticated user A (`uid_a`) trying to `create` `/guestTrials/uid_b` or setting `ownerUid: 'uid_b'`.
6. **PII Blanket Read**: Authenticated user A trying to `get` `/guestTrials/uid_b` or `list` `/guestTrials` without `ownerUid == request.auth.uid` filter.
7. **Self-Approved Renewal Request**: Non-admin `create` on `/renewalRequests/{id}` with `status: 'approved'` or `approvedRenewalToken: 'forged'`.
8. **Price Tampering on Renewal Request**: Non-admin `create` on `/renewalRequests/{id}` with `plan: 'annual_12m'` and `amountToman: 100`.
9. **Approval Hijack on Renewal Request**: Non-admin `update` on `/renewalRequests/{id}` attempting to flip `status` from `'pending'` to `'approved'`.
10. **Oversized Receipt Poisoning (Denial of Wallet)**: Non-admin `create` on `/renewalRequests/{id}` with `receiptDataUrl.size() > 400000`.
11. **Malformed Document ID Poisoning**: Creating `/renewalRequests/../../evil` or ID > 128 chars failing `isValidId()`.
12. **Email Spoofing Admin Bypass**: User with unverified email token (`email_verified == false`) claiming admin email `saeid.kheradmandy@gmail.com`.
