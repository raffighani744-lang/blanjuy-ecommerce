# BLANJUY Firestore Security Specification

## 1. Data Invariants
1. A customer cannot register or promote their own `users/{uid}` document to `role: "admin"` or `status: "suspended"`.
2. Non-admin users cannot create, edit, or delete `products`, `categories`, `store_settings`, or `admins`, and cannot modify product `price` or `discountPrice`.
3. Every user-scoped resource (`carts`, `wishlists`, `addresses`, `orders`, `order_items`, `payments`) is strictly readable and writable only by its owner (`userId == request.auth.uid`) or a verified admin.
4. Once an order reaches a terminal status (`completed` or `cancelled`), non-admins cannot mutate it.
5. Every `order_items` and `payments` document references a valid `orders/{orderId}` document belonging to the same user (`existsAfter` / `getAfter` atomic batch check).
6. All `createdAt` / `updatedAt` timestamps must match `request.time`, and all string/list fields enforce strict length bounds.

## 2. Dirty Dozen Attack Payloads (Must Return PERMISSION_DENIED)
1. **Self-Role Escalation (Create)**: Customer creates `/users/{uid}` with `role: "admin"`.
2. **Self-Role Escalation (Update)**: Customer updates `/users/{uid}` changing `role` to `"admin"`.
3. **Ghost Field Injection**: Customer writes `/users/{uid}` with an unexpected shadow field `isVerifiedAdmin: true`.
4. **Cross-User Order Read**: Customer A reads or lists `/orders` belonging to Customer B.
5. **Cross-User Address Tampering**: Customer A updates or deletes `/addresses/{addrB}` belonging to Customer B.
6. **Price Manipulation on Product**: Customer attempts to update `/products/{id}` setting `price: 1`.
7. **Stock Inflation**: Customer attempts to update `/products/{id}` increasing `stock` above `existing().stock`.
8. **Order Status Bypass**: Customer sets `/orders/{id}` directly to `status: "completed"` or edits `trackingNumber`.
9. **Terminal Order Mutation**: Customer attempts to cancel an order already in `completed` or `shipped` status.
10. **Forged Order Item**: Customer creates `/order_items/{itemId}` referencing a non-existent `orderId`.
11. **Unverified Email Spoofing**: Unverified token (`email_verified == false`) attempts to access admin-restricted collections.
12. **ID Poisoning**: Attacker writes to `/products/invalid$id!with*spaces` or a >128 char document ID.
