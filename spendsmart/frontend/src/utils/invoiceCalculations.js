export function round2(num) {
  const parsed = Number(num);
  if (!Number.isFinite(parsed)) return 0;
  return Math.round((parsed + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount) {
  const safe = round2(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function calculateInvoiceTotals(items = [], discount = 0, amountPaid = 0) {
  let subtotal = 0;
  let gstAmount = 0;

  const computedItems = items.map((item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const unitPrice = Math.max(0, Number(item.unit_price) || 0);
    const gstRate = Math.min(100, Math.max(0, Number(item.gst_rate) || 0));

    const baseAmount = round2(qty * unitPrice);
    const itemGst = round2((baseAmount * gstRate) / 100);
    const totalAmount = round2(baseAmount + itemGst);

    subtotal = round2(subtotal + baseAmount);
    gstAmount = round2(gstAmount + itemGst);

    return {
      ...item,
      quantity: qty,
      unit_price: unitPrice,
      gst_rate: gstRate,
      base_amount: baseAmount,
      gst_amount: itemGst,
      total_amount: totalAmount,
    };
  });

  const preDiscount = round2(subtotal + gstAmount);
  const safeDiscount = Math.min(preDiscount, Math.max(0, round2(discount)));
  const grandTotal = round2(preDiscount - safeDiscount);
  const safePaid = Math.min(grandTotal, Math.max(0, round2(amountPaid)));
  const remainingBalance = round2(grandTotal - safePaid);

  let paymentStatus = "Pending";
  if (grandTotal > 0 && remainingBalance <= 0) {
    paymentStatus = "Paid";
  } else if (safePaid > 0) {
    paymentStatus = "Partially Paid";
  }

  return {
    items: computedItems,
    subtotal,
    gstAmount,
    discount: safeDiscount,
    grandTotal,
    amountPaid: safePaid,
    remainingBalance,
    paymentStatus,
  };
}
