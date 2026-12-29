// Standalone split-shipment reconciliation helper.
// Groups partial deliveries, pending items, returns, and replacements by merchant + order reference
// so multi-box orders never double-count inventory or lose track of missing lines.

export type ShipmentLine = {
  name: string;
  qty: number;
};

export type ShipmentEvent = {
  eventId: string;
  merchant: string;
  reference: string;
  status: 'ordered' | 'shipped' | 'delivered' | 'returned' | 'cancelled';
  date: string;
  lines: ShipmentLine[];
};

export type ReconciledLine = {
  name: string;
  ordered: number;
  delivered: number;
  returned: number;
  cancelled: number;
  pending: number;
  state: 'complete' | 'partial' | 'pending' | 'returned' | 'cancelled';
};

export type ReconciledOrder = {
  key: string;
  merchant: string;
  reference: string;
  events: string[];
  lines: ReconciledLine[];
  complete: boolean;
  hasMissing: boolean;
};

function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function reconcileShipments(events: ShipmentEvent[]): ReconciledOrder[] {
  const orders = new Map<
    string,
    {
      key: string;
      merchant: string;
      reference: string;
      eventIds: Set<string>;
      lines: Map<string, ReconciledLine>;
    }
  >();

  // Process chronologically so later events reconcile cleanly
  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));

  for (const ev of sorted) {
    const ref = ev.reference.trim();
    if (!ref) continue;
    const key = `${normKey(ev.merchant)}:${ref.toUpperCase()}`;
    let order = orders.get(key);
    if (!order) {
      order = {
        key,
        merchant: ev.merchant,
        reference: ref,
        eventIds: new Set(),
        lines: new Map(),
      };
      orders.set(key, order);
    }
    if (order.eventIds.has(ev.eventId)) continue; // idempotent replay guard
    order.eventIds.add(ev.eventId);

    for (const line of ev.lines) {
      const lk = normKey(line.name);
      if (!lk) continue;
      let rec = order.lines.get(lk);
      if (!rec) {
        rec = {
          name: line.name.trim(),
          ordered: 0,
          delivered: 0,
          returned: 0,
          cancelled: 0,
          pending: 0,
          state: 'pending',
        };
        order.lines.set(lk, rec);
      }
      const qty = Math.max(1, Math.floor(line.qty || 1));
      if (ev.status === 'ordered') {
        rec.ordered = Math.max(rec.ordered, qty);
      } else if (ev.status === 'delivered') {
        rec.delivered += qty;
      } else if (ev.status === 'returned') {
        rec.returned += qty;
      } else if (ev.status === 'cancelled') {
        rec.cancelled += qty;
      }
    }
  }

  return [...orders.values()].map((o) => {
    const lines = [...o.lines.values()].map((l) => {
      const target = Math.max(l.ordered, l.delivered + l.returned + l.cancelled);
      const netDelivered = Math.max(0, l.delivered - l.returned);
      const pending = Math.max(0, target - l.delivered - l.cancelled);
      let state: ReconciledLine['state'] = 'pending';
      if (l.cancelled >= target && target > 0) state = 'cancelled';
      else if (l.returned > 0 && netDelivered === 0) state = 'returned';
      else if (pending === 0 && netDelivered > 0) state = 'complete';
      else if (l.delivered > 0 && pending > 0) state = 'partial';
      return { ...l, ordered: target, pending, state };
    });

    const hasMissing = lines.some((l) => l.state === 'pending' || l.state === 'partial');
    const complete = lines.length > 0 && !hasMissing;

    return {
      key: o.key,
      merchant: o.merchant,
      reference: o.reference,
      events: [...o.eventIds],
      lines,
      complete,
      hasMissing,
    };
  });
}
