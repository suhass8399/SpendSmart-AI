import React from "react";
import { formatINR } from "../../utils/invoiceCalculations";

const STATUS_PILL = {
  Paid: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  "Partially Paid": "bg-amber-500/15 text-amber-400 border-amber-500/30",
  Pending: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

export default function InvoiceHistory({
  invoices,
  loading,
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onView,
  onEdit,
  onDelete,
  onDownloadPdf,
}) {
  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-white">Invoice History</h2>
          <p className="text-xs text-slate-400">
            View, edit, print, or download previously generated invoices
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search invoice # or customer..."
            className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
          >
            <option value="All">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Pending">Pending</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading invoices...</div>
      ) : invoices.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400 border border-dashed border-slate-800 rounded-xl">
          No invoices found matching your criteria.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-3">Invoice #</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Invoice Date</th>
                <th className="py-3 px-3 text-right">Total Amount</th>
                <th className="py-3 px-3">Payment Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-3.5 px-3 font-mono font-semibold text-emerald-400">
                    {inv.invoice_number}
                  </td>
                  <td className="py-3.5 px-3">
                    <p className="font-medium text-slate-100">{inv.customer_name}</p>
                    {inv.customer_email && (
                      <p className="text-xs text-slate-400">{inv.customer_email}</p>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-slate-300">{inv.invoice_date}</td>
                  <td className="py-3.5 px-3 text-right font-semibold text-white tabular-nums">
                    {formatINR(inv.grand_total)}
                  </td>
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-block px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                        STATUS_PILL[inv.payment_status] || STATUS_PILL.Pending
                      }`}
                    >
                      {inv.payment_status}
                    </span>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => onView(inv)}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(inv)}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-sky-500/15 text-sky-400 hover:bg-sky-500/25"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDownloadPdf(inv)}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                      >
                        PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(inv)}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
