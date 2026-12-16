const API_BASE = process.env.REACT_APP_API_URL || "/api";

function getAuthHeaders(extra = {}) {
  const token =
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

async function handleResponse(res) {
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstKey = Object.keys(data)[0];
    const msg =
      data.detail ||
      (firstKey && Array.isArray(data[firstKey]) ? `${firstKey}: ${data[firstKey][0]}` : null) ||
      "Request failed";
    throw new Error(msg);
  }
  return data;
}

export const invoiceApi = {
  async getNextInvoiceNumber() {
    const res = await fetch(`${API_BASE}/invoices/next-number/`, {
      headers: getAuthHeaders(),
      credentials: "include",
    });
    return handleResponse(res);
  },

  async listInvoices({ search = "", status = "All" } = {}) {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status && status !== "All") params.set("status", status);
    const res = await fetch(`${API_BASE}/invoices/?${params.toString()}`, {
      headers: getAuthHeaders(),
      credentials: "include",
    });
    return handleResponse(res);
  },

  async getInvoice(id) {
    const res = await fetch(`${API_BASE}/invoices/${id}/`, {
      headers: getAuthHeaders(),
      credentials: "include",
    });
    return handleResponse(res);
  },

  async createInvoice(payload) {
    const res = await fetch(`${API_BASE}/invoices/`, {
      method: "POST",
      headers: getAuthHeaders(),
      credentials: "include",
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async updateInvoice(id, payload) {
    const res = await fetch(`${API_BASE}/invoices/${id}/`, {
      method: "PUT",
      headers: getAuthHeaders(),
      credentials: "include",
      body: JSON.stringify(payload),
    });
    return handleResponse(res);
  },

  async deleteInvoice(id) {
    const res = await fetch(`${API_BASE}/invoices/${id}/`, {
      method: "DELETE",
      headers: getAuthHeaders(),
      credentials: "include",
    });
    return handleResponse(res);
  },

  async downloadInvoicePdf(id, invoiceNumber = "invoice") {
    const token =
      localStorage.getItem("access_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("authToken");

    const res = await fetch(`${API_BASE}/invoices/${id}/pdf/`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!res.ok) throw new Error("Failed to download invoice PDF.");
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${invoiceNumber}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
