# 0007. GurukulOS never receives or pools institute fees

- Status: accepted
- Date: 2026-12-01

## Context
- Collecting money from students on behalf of many institutes and settling it to them is payment aggregation. In India this falls under RBI's payment aggregator regulation. A small startup should not take that on.
- Gateways also need business KYC (Q-7).

## Decision
- **v1:** fees are tracked in-app. Payments happen directly to the institute (cash, bank transfer, or UPI to the institute's own UPI ID via QR / `upi://pay` link) and are recorded by staff.
- **Phase 5:** online collection only through **each institute's own payment gateway account** (e.g. their Razorpay keys, encrypted at rest), or a gateway-run marketplace product where the gateway is the regulated party. Confirm with a CA or lawyer before building.
- GurukulOS's own subscription billing (when priced) is a separate, normal merchant flow.

## Consequences
- No regulatory exposure for handling others' money. No reconciliation of pooled funds.
- Manual recording in v1, which matches how institutes work today.
