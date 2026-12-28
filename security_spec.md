# Security Specification — সওদা (Sowda) Reseller Platform

## 1. Data Invariants
1. **Unique Admin Authority**: Only verified `masu41454@gmail.com` (`request.auth.token.email_verified == true`) or a UID present in `/admins/{uid}` holds admin privileges.
2. **No Self-Assigned Roles or Balances**: On `/users/{uid}` creation, a non-admin user must set `role == 'reseller'`, `profitBalance == 0`, `totalEarned == 0`, `totalWithdrawn == 0`, `ordersCount == 0`, and `isActive == true`.
3. **Price & Profit Integrity on Orders**: Every order creation must verify that `/products/{productId}` exists and `isActive == true`, copy the authoritative `resellerPrice` and `productPrice` from Firestore, enforce `sellingPrice >= resellerPrice`, enforce `expectedProfit == (sellingPrice - resellerPrice) * quantity`, and start with `status == 'pending'` and `profitCredited == false`.
4. **Atomic Profit Withdrawal**: Creating a `/withdrawals/{withdrawalId}` request requires an atomic batch/transaction that decrements `/users/{resellerUid}.profitBalance` by the exact `amount` (minimum ৳100, maximum ৳50,000) and checks `getAfter(...).data.profitBalance == get(...).data.profitBalance - amount`, ensuring balance never drops below 0.
5. **PII & Cross-Reseller Isolation**: Resellers can only `get` or `list` their own `/users/{uid}`, `/orders`, and `/withdrawals` documents. Only admins can list all users, orders, and withdrawals.
6. **Terminal State Locking**: Once an order reaches `completed` or `cancelled`, or a withdrawal reaches `paid` or `rejected`, non-admins cannot modify it. Only admins can resolve terminal states if needed.
7. **Strict Timestamps & Schema Closure**: All writes require `createdAt == request.time` (on create), `updatedAt == request.time`, strict `hasAll` + `hasOnly` on create, and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Privilege Escalation**: Non-admin sends `{ role: "admin", ... }` on `POST /users/{uid}`. -> **DENIED**.
2. **Free Wallet Minting**: Non-admin sends `{ profitBalance: 50000, ... }` on `POST /users/{uid}` or `PATCH /users/{uid}`. -> **DENIED**.
3. **Unverified Admin Email Spoof**: Token has `email: "masu41454@gmail.com"` with `email_verified: false` attempting `POST /products/p1`. -> **DENIED**.
4. **Reseller Creating Product**: Verified reseller sends `POST /products/fake-prod`. -> **DENIED**.
5. **Forged Wholesale Price on Order**: Reseller creates order with `resellerPrice: 1` when product doc says `resellerPrice: 1200`. -> **DENIED**.
6. **Pre-Credited Order Profit**: Reseller creates order with `profitCredited: true` or `status: "completed"`. -> **DENIED**.
7. **Cross-Reseller Order Spying**: Reseller A queries `orders` with `resellerUid == resellerB`. -> **DENIED**.
8. **Withdrawal Without Balance Deduction**: Reseller creates `withdrawals/w1` (`amount: 500`) without decrementing `/users/{uid}.profitBalance` atomically. -> **DENIED**.
9. **Overdraft Withdrawal**: Reseller with `profitBalance: 200` tries `amount: 500` withdrawal (results in negative balance `-300`). -> **DENIED**.
10. **Invalid MFS Method**: Reseller submits withdrawal with `method: "paypal"` instead of `bkash | nagad | rocket`. -> **DENIED**.
11. **Shadow Field Injection**: Reseller appends `isApproved: true` to an order or withdrawal create/update. -> **DENIED**.
12. **ID Poisoning / Size Overflow**: Attacker creates document with 1500-char ID or 50KB description string. -> **DENIED**.
