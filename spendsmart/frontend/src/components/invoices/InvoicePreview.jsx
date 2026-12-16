import React from "react";
import { formatINR } from "../../utils/invoiceCalculations";

const STATUS_BADGES = {
  Paid: "bg-emerald-100 text-emerald-800 border-emerald-300",
  "Partially Paid": "bg-amber-100 text-amber-800 border-amber-300",
  Pending: "bg-rose-100 text-rose-800 border-rose-300",
};

export default function InvoicePreview({ invoice, totals }) {
  const items = totals?.items || invoice?.items || [];
  const subtotal = totals?.subtotal ?? invoice?.subtotal ?? 0;
  const gstAmount = totals?.gstAmount ?? invoice?.gst_amount ?? 0;
  const discount = totals?.discount ?? invoice?.discount ?? 0;
  const grandTotal = totals?.grandTotal ?? invoice?.grand_total ?? 0;
  const amountPaid = totals?.amountPaid ?? invoice?.amount_paid ?? 0;
  const remainingBalance = totals?.remainingBalance ?? invoice?.remaining_balance ?? 0;
  const paymentStatus = totals?.paymentStatus ?? invoice?.payment_status ?? "Pending";

  return (
    <div
      id="printable-invoice-sheet"
      className="bg-white text-slate-900 rounded-xl shadow-2xl p-6 sm:p-10 max-w-4xl mx-auto border border-slate-200 print:shadow-none print:border-none print:p-0"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center text-lg">
              S
            </div>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">
              SpendSmart
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
            {invoice.business_name || "SpendSmart Financial Services"}
            <br />
            {invoice.business_address || "Bengaluru, Karnataka, India"}
            {invoice.business_gstin && (
              <>
                <br />
                <span className="font-medium">GSTIN:</span> {invoice.business_gstin}
              </>
            )}
          </p>
        </div>

        <div className="sm:text-right">
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-600">
            Tax Invoice
          </span>
          <h2 className="text-xl font-bold text-slate-900 mt-0.5">
            #{invoice.invoice_number || "INV-DRAFT"}
          </h2>
          <div className="mt-2 text-xs text-slate-600 space-y-0.5">
            <p>
              <span className="font-semibold text-slate-700">Invoice Date:</span>{" "}
              {invoice.invoice_date || "-"}
            </p>
            <p>
              <span className="font-semibold text-slate-700">Due Date:</span>{" "}
              {invoice.due_date || "-"}
            </p>
          </div>
          <span
            className={`inline-block mt-2 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${
              STATUS_BADGES[paymentStatus] || STATUS_BADGES.Pending
            }`}
          >
            {paymentStatus}
          </span>
        </div>
      </div>

      {/* Bill To */}
      <div className="py-5 border-b border-slate-100">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Billed To
        </p>
        <p className="text-base font-bold text-slate-900 mt-1">
          {invoice.customer_name || "Customer Name"}
        </p>
        <div className="text-xs text-slate-600 mt-1 space-y-0.5">
          {invoice.customer_email && <p>{invoice.customer_email}</p>}
          {invoice.customer_phone && <p>Phone: {invoice.customer_phone}</p>}
          {invoice.billing_address && (
            <p className="whitespace-pre-line">{invoice.billing_address}</p>
          )}
        </div>
      </div>

      {/* Itemized Table */}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-900 text-white text-xs uppercase tracking-wider">
              <th className="py-2.5 px-3 rounded-tl-lg">#</th>
              <th className="py-2.5 px-3">Item & Description</th>
              <th className="py-2.5 px-3 text-right">Qty</th>
              <th className="py-2.5 px-3 text-right">Unit Price</th>
              <th className="py-2.5 px-3 text-right">GST %</th>
              <th className="py-2.5 px-3 text-right rounded-tr-lg">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
            {items.map((item, idx) => (
              <tr key={idx} className="even:bg-slate-50/70">
                <td className="py-3 px-3 text-slate-500">{idx + 1}</td>
                <td className="py-3 px-3">
                  <p className="font-semibold text-slate-900">{item.name || "Untitled Item"}</p>
                  {item.description && (
                    <p className="text-xs text-slate-500 mt-0.5">{item.description}</p>
                  )}
                </td>
                <td className="py-3 px-3 text-right tabular-nums">{item.quantity}</td>
                <td className="py-3 px-3 text-right tabular-nums">
                  {formatINR(item.unit_price)}
                </td>
                <td className="py-3 px-3 text-right tabular-nums">{item.gst_rate}%</td>
                <td className="py-3 px-3 text-right font-semibold tabular-nums">
                  {formatINR(item.total_amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Tax Breakdown & Totals */}
      <div className="mt-6 flex flex-col sm:flex-row justify-between gap-6">
        <div className="flex-1 text-xs text-slate-500">
          {invoice.notes && (
            <>
              <p className="font-semibold text-slate-700 uppercase tracking-wider mb-1">
                Notes & Terms
              </p>
              <p className="whitespace-pre-line">{invoice.notes}</p>
            </>
          )}
        </div>

        <div className="w-full sm:w-72 space-y-2 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="tabular-nums font-medium">{formatINR(subtotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>GST Amount</span>
            <span className="tabular-nums font-medium">{formatINR(gstAmount)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Discount</span>
            <span className="tabular-nums font-medium text-rose-600">
              - {formatINR(discount)}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-300 text-base font-bold text-slate-900">
            <span>Grand Total</span>
            <span className="tabular-nums">{formatINR(grandTotal)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Amount Paid</span>
            <span className="tabular-nums font-medium">{formatINR(amountPaid)}</span>
          </div>
          <div className="flex justify-between pt-2 border-t border-dashed border-slate-300 font-bold text-emerald-700">
            <span>Remaining Balance</span>
            <span className="tabular-nums">{formatINR(remainingBalance)}</span>
          </div>
        </div>
      </div>

      <div className="mt-10 pt-4 border-t border-slate-100 text-center text-[11px] text-slate-400">
        Generated with SpendSmart 2.0 • Computer-generated invoice
      </div>
    </div>
  );
}
