import React, { useEffect, useMemo, useState, useCallback } from "react";
import { invoiceApi } from "../api/invoiceApi";
import { calculateInvoiceTotals, formatINR } from "../utils/invoiceCalculations";
import InvoicePreview from "../components/invoices/InvoicePreview";
import InvoiceHistory from "../components/invoices/InvoiceHistory";

const EMPTY_ITEM = () => ({
  name: "",
  description: "",
  quantity: 1,
  unit_price: 0,
  gst_rate: 18,
});

function todayISO() {
  return new Date().toISOString().split("T")[0];
}

function plusDaysISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

export default function BillGeneration() {
  const [activeTab, setActiveTab] = useState("create"); // "create" | "history"
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState({
    invoice_number: "",
    invoice_date: todayISO(),
    due_date: plusDaysISO(14),
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    billing_address: "",
    business_name: "SpendSmart Financial Services",
    business_gstin: "",
    business_address: "Bengaluru, Karnataka, India",
    discount: 0,
    amount_paid: 0,
    notes: "",
  });

  const [items, setItems] = useState([EMPTY_ITEM()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Preview Modal state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState(null);

  // History state
  const [invoices, setInvoices] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const totals = useMemo(
    () => calculateInvoiceTotals(items, form.discount, form.amount_paid),
    [items, form.discount, form.amount_paid]
  );

  const fetchNextNumber = useCallback(async () => {
    try {
      const res = await invoiceApi.getNextInvoiceNumber();
      if (res?.invoice_number) {
        setForm((prev) => ({ ...prev, invoice_number: res.invoice_number }));
      }
    } catch (_) {
      // Fallback handled on server if offline
    }
  }, []);

  const fetchInvoices = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const list = await invoiceApi.listInvoices({ search, status: statusFilter });
      setInvoices(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Failed to load invoice history.");
    } finally {
      setLoadingHistory(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    fetchNextNumber();
  }, [fetchNextNumber]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const resetForm = async () => {
    setEditingId(null);
    setError("");
    setItems([EMPTY_ITEM()]);
    setForm((prev) => ({
      ...prev,
      invoice_date: todayISO(),
      due_date: plusDaysISO(14),
      customer_name: "",
      customer_email: "",
      customer_phone: "",
      billing_address: "",
      discount: 0,
      amount_paid: 0,
      notes: "",
    }));
    await fetchNextNumber();
  };

  const handleFieldChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleItemChange = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addItem = () => setItems((prev) => [...prev, EMPTY_ITEM()]);

  const removeItem = (index) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validateBeforeSubmit = () => {
    if (!form.customer_name.trim()) return "Customer name is required.";
    if (!form.invoice_date || !form.due_date) return "Invoice date and due date are required.";
    if (form.due_date < form.invoice_date) return "Due date cannot be earlier than invoice date.";
    if (items.length === 0) return "Add at least one item to the bill.";
    for (let i = 0; i < items.length; i += 1) {
      if (!items[i].name.trim()) return `Item #${i + 1} requires an item name.`;
      if (Number(items[i].quantity) <= 0) return `Item #${i + 1} quantity must be greater than 0.`;
      if (Number(items[i].unit_price) < 0) return `Item #${i + 1} unit price cannot be negative.`;
    }
    if (Number(form.discount) > totals.subtotal + totals.gstAmount) {
      return "Discount cannot exceed total amount.";
    }
    if (Number(form.amount_paid) > totals.grandTotal) {
      return "Amount paid cannot exceed grand total.";
    }
    return null;
  };

  const handleSaveInvoice = async (e, openAfterSave = false) => {
    if (e) e.preventDefault();
    setError("");
    setSuccessMsg("");

    const validationErr = validateBeforeSubmit();
    if (validationErr) {
      setError(validationErr);
      return null;
    }

    const payload = {
      ...form,
      discount: Number(form.discount) || 0,
      amount_paid: Number(form.amount_paid) || 0,
      items: items.map((it) => ({
        name: it.name.trim(),
        description: (it.description || "").trim(),
        quantity: Number(it.quantity),
        unit_price: Number(it.unit_price),
        gst_rate: Number(it.gst_rate) || 0,
      })),
    };

    setSaving(true);
    try {
      const saved = editingId
        ? await invoiceApi.updateInvoice(editingId, payload)
        : await invoiceApi.createInvoice(payload);

      setSuccessMsg(
        editingId
          ? `Invoice ${saved.invoice_number} updated successfully.`
          : `Invoice ${saved.invoice_number} generated and saved.`
      );
      setEditingId(saved.id);
      await fetchInvoices();

      if (openAfterSave) {
        setPreviewInvoice(saved);
        setPreviewOpen(true);
      }
      return saved;
    } catch (err) {
      setError(err.message || "Error saving invoice.");
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateAndDownloadPdf = async () => {
    const saved = await handleSaveInvoice(null, false);
    if (saved?.id) {
      await invoiceApi.downloadInvoicePdf(saved.id, saved.invoice_number);
    }
  };

  const handleEditFromHistory = (inv) => {
    setEditingId(inv.id);
    setForm({
      invoice_number: inv.invoice_number,
      invoice_date: inv.invoice_date,
      due_date: inv.due_date,
      customer_name: inv.customer_name || "",
      customer_email: inv.customer_email || "",
      customer_phone: inv.customer_phone || "",
      billing_address: inv.billing_address || "",
      business_name: inv.business_name || "SpendSmart Financial Services",
      business_gstin: inv.business_gstin || "",
      business_address: inv.business_address || "Bengaluru, Karnataka, India",
      discount: inv.discount ?? 0,
      amount_paid: inv.amount_paid ?? 0,
      notes: inv.notes || "",
    });
    setItems(
      inv.items?.length
        ? inv.items.map((it) => ({
            name: it.name,
            description: it.description || "",
            quantity: it.quantity,
            unit_price: it.unit_price,
            gst_rate: it.gst_rate,
          }))
        : [EMPTY_ITEM()]
    );
    setError("");
    setSuccessMsg(`Editing ${inv.invoice_number}`);
    setActiveTab("create");
  };

  const handleDeleteInvoice = async (inv) => {
    if (!window.confirm(`Delete invoice ${inv.invoice_number}? This cannot be undone.`)) return;
    try {
      await invoiceApi.deleteInvoice(inv.id);
      setSuccessMsg(`Deleted invoice ${inv.invoice_number}.`);
      if (editingId === inv.id) await resetForm();
      await fetchInvoices();
    } catch (err) {
      setError(err.message || "Failed to delete invoice.");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8">
      {/* Print-only stylesheet */}
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-invoice-sheet, #printable-invoice-sheet * { visibility: visible; }
          #printable-invoice-sheet {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}</style>

      {/* Top Header & Navigation Tabs */}
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Bill Generation & Invoices
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Create GST-compliant INR invoices, preview live receipts, and export PDFs
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-xl border border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition ${
              activeTab === "create"
                ? "bg-emerald-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {editingId ? "Edit Invoice" : "New Bill"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition ${
              activeTab === "history"
                ? "bg-emerald-600 text-white shadow"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Invoice History ({invoices.length})
          </button>
        </div>
      </div>

      {/* Status Alerts */}
      <div className="max-w-7xl mx-auto">
        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center justify-between">
            <span>{successMsg}</span>
            <button
              type="button"
              onClick={resetForm}
              className="text-xs underline font-semibold text-emerald-200"
            >
              + Start Fresh Bill
            </button>
          </div>
        )}
      </div>

      {activeTab === "history" ? (
        <div className="max-w-7xl mx-auto">
          <InvoiceHistory
            invoices={invoices}
            loading={loadingHistory}
            search={search}
            onSearchChange={setSearch}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onView={(inv) => {
              setPreviewInvoice(inv);
              setPreviewOpen(true);
            }}
            onEdit={handleEditFromHistory}
            onDelete={handleDeleteInvoice}
            onDownloadPdf={(inv) => invoiceApi.downloadInvoicePdf(inv.id, inv.invoice_number)}
          />
        </div>
      ) : (
        <form
          onSubmit={(e) => handleSaveInvoice(e, false)}
          className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-6"
        >
          {/* Left 8 Columns: Form & Items */}
          <div className="xl:col-span-8 space-y-6">
            {/* Invoice Metadata & Customer Card */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-white">Invoice & Customer Details</h2>
                <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {totals.paymentStatus}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Invoice Number
                  </label>
                  <input
                    type="text"
                    value={form.invoice_number}
                    onChange={(e) => handleFieldChange("invoice_number", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono text-emerald-400 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Invoice Date
                  </label>
                  <input
                    type="date"
                    value={form.invoice_date}
                    onChange={(e) => handleFieldChange("invoice_date", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={form.due_date}
                    onChange={(e) => handleFieldChange("due_date", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Rohan Sharma"
                    value={form.customer_name}
                    onChange={(e) => handleFieldChange("customer_name", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Customer Email
                  </label>
                  <input
                    type="email"
                    placeholder="customer@example.com"
                    value={form.customer_email}
                    onChange={(e) => handleFieldChange("customer_email", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">
                    Customer Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={form.customer_phone}
                    onChange={(e) => handleFieldChange("customer_phone", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">
                  Billing Address
                </label>
                <textarea
                  rows={2}
                  placeholder="Street, City, State, PIN Code"
                  value={form.billing_address}
                  onChange={(e) => handleFieldChange("billing_address", e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Dynamic Items Table */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-white">Bill Items & Services</h2>
                <button
                  type="button"
                  onClick={addItem}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition"
                >
                  + Add Item
                </button>
              </div>

              <div className="space-y-4">
                {totals.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl bg-slate-950/90 border border-slate-800 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Item Name *
                        </label>
                        <input
                          type="text"
                          placeholder="Product or service name"
                          value={items[idx].name}
                          onChange={(e) => handleItemChange(idx, "name", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                          required
                        />
                      </div>
                      <div className="sm:col-span-7">
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Description
                        </label>
                        <input
                          type="text"
                          placeholder="Optional details"
                          value={items[idx].description}
                          onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-slate-400 mb-1">Qty</label>
                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={items[idx].quantity}
                          onChange={(e) => handleItemChange(idx, "quantity", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-slate-400 mb-1">
                          Unit Price (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={items[idx].unit_price}
                          onChange={(e) => handleItemChange(idx, "unit_price", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-slate-400 mb-1">GST (%)</label>
                        <select
                          value={items[idx].gst_rate}
                          onChange={(e) => handleItemChange(idx, "gst_rate", e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                        >
                          <option value={0}>0% (Exempt)</option>
                          <option value={5}>5% GST</option>
                          <option value={12}>12% GST</option>
                          <option value={18}>18% GST</option>
                          <option value={28}>28% GST</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[11px] text-slate-400 mb-1">Line Total</label>
                        <div className="px-3 py-2 rounded-lg bg-slate-900/70 border border-slate-800 text-sm font-bold text-emerald-400 tabular-nums">
                          {formatINR(item.total_amount)}
                        </div>
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          disabled={items.length === 1}
                          title="Remove item"
                          className="px-2.5 py-2 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 disabled:opacity-30 text-xs font-bold"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Calculations & Actions */}
          <div className="xl:col-span-4 space-y-6">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl sticky top-6">
              <h2 className="text-base font-bold text-white mb-4">Summary & Settlement</h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-slate-300">
                  <span>Subtotal</span>
                  <span className="font-semibold tabular-nums">{formatINR(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Total GST</span>
                  <span className="font-semibold tabular-nums">{formatINR(totals.gstAmount)}</span>
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <label className="block text-xs text-slate-400 mb-1">Discount (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.discount}
                    onChange={(e) => handleFieldChange("discount", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-slate-800 text-base font-extrabold text-white">
                  <span>Grand Total</span>
                  <span className="text-xl text-emerald-400 tabular-nums">
                    {formatINR(totals.grandTotal)}
                  </span>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Amount Paid (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount_paid}
                    onChange={(e) => handleFieldChange("amount_paid", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white tabular-nums focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="flex justify-between items-center p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">
                    Remaining Balance
                  </span>
                  <span className="text-base font-bold text-amber-400 tabular-nums">
                    {formatINR(totals.remainingBalance)}
                  </span>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Invoice Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Payment instructions, UPI ID, or terms..."
                    value={form.notes}
                    onChange={(e) => handleFieldChange("notes", e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 space-y-2.5">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg shadow-emerald-950/50 transition disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingId ? "Update Invoice" : "Save & Generate Invoice"}
                </button>

                <button
                  type="button"
                  onClick={handleGenerateAndDownloadPdf}
                  disabled={saving}
                  className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm transition disabled:opacity-50"
                >
                  Generate & Download PDF
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewInvoice(null);
                      setPreviewOpen(true);
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs transition"
                  >
                    Preview Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewInvoice(null);
                      setPreviewOpen(true);
                      setTimeout(handlePrint, 150);
                    }}
                    className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs transition"
                  >
                    Print Invoice
                  </button>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* Printable Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-4xl w-full p-4 sm:p-6 my-8 shadow-2xl">
            <div className="flex items-center justify-between mb-4 print:hidden">
              <h3 className="text-base font-bold text-white">Invoice Preview</h3>
              <div className="flex items-center gap-2">
                {previewInvoice?.id && (
                  <button
                    type="button"
                    onClick={() =>
                      invoiceApi.downloadInvoicePdf(
                        previewInvoice.id,
                        previewInvoice.invoice_number
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    Download PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
                >
                  Print
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>

            <InvoicePreview
              invoice={previewInvoice || form}
              totals={previewInvoice ? null : totals}
            />
          </div>
        </div>
      )}
    </div>
  );
}
