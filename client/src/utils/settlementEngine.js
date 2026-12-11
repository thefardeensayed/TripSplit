/**
 * Computes net balances and minimum settlement transfers for a group trip.
 * Expenses marked `paidViaPool: true` draw from the shared UPI kitty and do not
 * create individual member-to-member IOUs.
 */
function normalizeKey(name) {
  return String(name || '').trim().toLowerCase();
}

export function calculateSettlements(members = [], expenses = []) {
  const balances = {};
  const displayNames = {};

  (members || []).forEach((m) => {
    const rawName = typeof m === 'string' ? m : m?.name;
    const clean = String(rawName || '').trim();
    const key = normalizeKey(clean);
    if (key) {
      balances[key] = 0;
      displayNames[key] = clean;
    }
  });

  const memberKeys = Object.keys(balances);

  (expenses || []).forEach((exp) => {
    if (exp?.paidViaPool) return;

    const total = Number(exp?.amount || 0);
    if (!Number.isFinite(total) || total <= 0) return;

    const payerKey = normalizeKey(exp?.paidBy);
    if (payerKey && balances[payerKey] !== undefined) {
      balances[payerKey] += total;
    }

    const validSplits = Array.isArray(exp?.splits)
      ? exp.splits.filter(
          (s) => normalizeKey(s?.name) && balances[normalizeKey(s?.name)] !== undefined
        )
      : [];

    const splits =
      validSplits.length > 0
        ? validSplits
        : memberKeys.map((key) => ({
            name: key,
            amountOwed: total / Math.max(1, memberKeys.length)
          }));

    splits.forEach((s) => {
      const key = normalizeKey(s?.name);
      if (key && balances[key] !== undefined) {
        balances[key] -= Number(s.amountOwed || 0);
      }
    });
  });

  const debtors = [];
  const creditors = [];

  Object.entries(balances).forEach(([key, net]) => {
    const rounded = Math.round(net * 100) / 100;
    const label = displayNames[key] || key;
    if (rounded < -0.01) {
      debtors.push({ person: label, amount: Math.abs(rounded) });
    } else if (rounded > 0.01) {
      creditors.push({ person: label, amount: rounded });
    }
  });

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const transactions = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    const cleanAmount = Math.round(pay * 100) / 100;

    if (cleanAmount > 0) {
      transactions.push({
        from: debtors[i].person,
        to: creditors[j].person,
        amount: cleanAmount
      });
    }

    debtors[i].amount = Math.round((debtors[i].amount - pay) * 100) / 100;
    creditors[j].amount = Math.round((creditors[j].amount - pay) * 100) / 100;

    if (debtors[i].amount <= 0.01) i++;
    if (creditors[j].amount <= 0.01) j++;
  }

  const formattedBalances = {};
  memberKeys.forEach((key) => {
    formattedBalances[displayNames[key]] = Math.round(balances[key] * 100) / 100;
  });

  return { balances: formattedBalances, transactions };
}