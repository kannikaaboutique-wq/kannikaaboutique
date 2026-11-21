const { ORDER_STATUS: S } = require('../config/constants');

// What an ADMIN may move an order to from each status.
// PAYMENT_VERIFIED is only reachable through the payment-approval endpoint, and
// RETURN_REQUESTED only through a customer's return request, so neither appears here.
const ADMIN_TRANSITIONS = {
  [S.PLACED]: [S.CANCELLED],
  [S.PAYMENT_PENDING]: [S.CANCELLED],
  [S.PAYMENT_VERIFIED]: [S.PROCESSING, S.CANCELLED],
  [S.PROCESSING]: [S.PACKED, S.CANCELLED],
  [S.PACKED]: [S.DISPATCHED],
  [S.DISPATCHED]: [S.OUT_FOR_DELIVERY, S.DELIVERED],
  [S.OUT_FOR_DELIVERY]: [S.DELIVERED],
  [S.DELIVERED]: [S.REFUNDED],
  [S.RETURN_REQUESTED]: [S.REFUNDED, S.DELIVERED],
  [S.CANCELLED]: [S.REFUNDED], // only when payment had been verified (checked in the service)
  [S.REFUNDED]: [],
};

// Statuses that need a verified payment before the order may enter them.
const NEEDS_VERIFIED_PAYMENT = [S.PROCESSING, S.PACKED, S.DISPATCHED, S.OUT_FOR_DELIVERY, S.DELIVERED];

const nextAdminStatuses = (current) => ADMIN_TRANSITIONS[current] || [];
const canAdminTransition = (from, to) => nextAdminStatuses(from).includes(to);

module.exports = { ADMIN_TRANSITIONS, NEEDS_VERIFIED_PAYMENT, nextAdminStatuses, canAdminTransition };
