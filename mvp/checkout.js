'use strict';

const checkout = (() => {
  function start(previous, id, scenario, total) {
    if (previous && previous.status !== 'declined') return previous;
    return { id, scenario, total, status: 'processing' };
  }

  function settle(operation) {
    if (operation.status !== 'processing') return operation;
    if (operation.scenario === 'D') return { ...operation, status: 'declined' };
    if (operation.scenario === 'E') return { ...operation, status: 'unknown' };
    return confirm(operation);
  }

  function confirm(operation) {
    if (!['processing', 'unknown'].includes(operation.status)) return operation;
    return { ...operation, status: 'confirmed', orderId: operation.id.replace('PAY', 'ORDER') };
  }

  return { start, settle, confirm };
})();

if (typeof module !== 'undefined') module.exports = checkout;
