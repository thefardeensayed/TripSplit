function escapeCsv(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTripCsv(trip, balances = {}, transactions = []) {
  if (!trip) return;
  const expenses = trip.expenses || [];
  const rows = [];

  rows.push(['Trip Title', trip.title || '']);
  rows.push(['Destination', trip.destination || '']);
  rows.push(['Total Budget', Number(trip.totalBudget || 0)]);
  rows.push(['Shared UPI Kitty', Number(trip.sharedKitty || 0)]);
  rows.push([]);

  rows.push(['EXPENSES', 'Date', 'Category', 'Paid By', 'Via Kitty', 'Amount (INR)']);
  expenses.forEach((exp) => {
    rows.push([
      exp.title || '',
      exp.date || '',
      exp.category || '',
      exp.paidBy || '',
      exp.paidViaPool ? 'Yes' : 'No',
      Number(exp.amount || 0)
    ]);
  });

  rows.push([]);
  rows.push(['NET BALANCES', 'Member', 'Net Amount (INR)']);
  Object.entries(balances).forEach(([person, bal]) => {
    rows.push(['', person, Number(bal || 0)]);
  });

  rows.push([]);
  rows.push(['SETTLEMENT PLAN', 'From', 'To', 'Amount (INR)']);
  transactions.forEach((tx) => {
    rows.push(['', tx.from, tx.to, Number(tx.amount || 0)]);
  });

  const csvContent = rows.map((r) => r.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const safeSlug = String(trip.title || 'tripsplit')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
  link.href = url;
  link.download = `${safeSlug || 'tripsplit'}_report.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportTripPdf(trip, balances = {}, transactions = []) {
  if (!trip) return;
  const expenses = trip.expenses || [];
  const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  const expenseRowsHtml =
    expenses.length > 0
      ? expenses
          .map(
            (e) => `
          <tr>
            <td>${escapeHtml(e.date || '-')}</td>
            <td>${escapeHtml(e.title || '')}</td>
            <td>${escapeHtml(e.category || '')}</td>
            <td>${escapeHtml(e.paidViaPool ? 'Shared UPI Kitty' : e.paidBy || '')}</td>
            <td style="text-align:right;">₹${Number(e.amount || 0).toLocaleString()}</td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="5" style="text-align:center;color:#666;">No expenses logged</td></tr>`;

  const settlementHtml =
    transactions.length > 0
      ? transactions
          .map(
            (tx) =>
              `<li><strong>${escapeHtml(tx.from)}</strong> pays <strong>${escapeHtml(tx.to)}</strong> — <strong>₹${Number(tx.amount || 0).toLocaleString()}</strong></li>`
          )
          .join('')
      : `<p>All group balances are settled.</p>`;

  const balancesHtml = Object.entries(balances)
    .map(
      ([person, bal]) =>
        `<li>${escapeHtml(person)}: <strong>${bal >= 0 ? `+₹${Number(bal).toLocaleString()}` : `-₹${Math.abs(Number(bal)).toLocaleString()}`}</strong></li>`
    )
    .join('');

  const printWindow = window.open('', '_blank', 'width=820,height=700');
  if (!printWindow) return;

  printWindow.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>${escapeHtml(trip.title || 'TripSplit')} — Expense & Settlement Report</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 28px; color: #1f1411; }
          h1 { margin: 0 0 6px; font-size: 22px; }
          .meta { color: #6b5344; margin-bottom: 18px; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; margin: 12px 0 20px; font-size: 13px; }
          th, td { border: 1px solid #e5d5c5; padding: 8px 10px; text-align: left; }
          th { background: #fff7ed; }
          h2 { font-size: 16px; margin-top: 20px; border-bottom: 1px solid #eeddcc; padding-bottom: 4px; }
          ul { padding-left: 18px; font-size: 13px; }
          li { margin-bottom: 4px; }
        </style>
      </head>
      <body>
        <h1>${escapeHtml(trip.title || 'TripSplit Report')}</h1>
        <div class="meta">
          Destination: ${escapeHtml(trip.destination || '-')} • Total Spent: ₹${totalSpent.toLocaleString()}
        </div>

        <h2>Expenses</h2>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Item</th>
              <th>Category</th>
              <th>Paid By</th>
              <th style="text-align:right;">Amount</th>
            </tr>
          </thead>
          <tbody>${expenseRowsHtml}</tbody>
        </table>

        <h2>Net Balances</h2>
        <ul>${balancesHtml}</ul>

        <h2>Minimum Settlement Plan</h2>
        <ul>${settlementHtml}</ul>

        <script>
          window.onload = function () {
            window.print();
          };
        </script>
      </body>
    </html>
  `);
  printWindow.document.close();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}