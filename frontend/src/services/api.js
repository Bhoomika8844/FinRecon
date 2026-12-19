
const API_BASE_URL = "http://localhost:8000/api/v1";

// ---------------- COMMON API REQUEST ----------------

async function request(endpoint, options = {}) {
  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(isFormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "Cannot connect to FinRecon API. Make sure the Python backend is running on port 8000."
    );
  }

  if (!response.ok) {
    const responseText = await response.text();

    let message = responseText;

    try {
      const errorData = JSON.parse(responseText);
      message =
        errorData.detail ||
        errorData.message ||
        responseText;
    } catch {
      // Keep original response text.
    }

    throw new Error(
      typeof message === "string"
        ? message
        : JSON.stringify(message)
    );
  }

  if (response.status === 204) {
    return null;
  }

  const responseText = await response.text();

  if (!responseText) {
    return null;
  }

  try {
    return JSON.parse(responseText);
  } catch {
    return responseText;
  }
}

// ---------------- COMMON CRUD HELPER ----------------

function createCrudAPI(endpoint) {
  return {
    getAll: () => request(endpoint),

    getById: (id) =>
      request(`${endpoint}/${id}`),

    create: (data) =>
      request(endpoint, {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id, data) =>
      request(`${endpoint}/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      }),

    delete: (id) =>
      request(`${endpoint}/${id}`, {
        method: "DELETE",
      }),
  };
}

// ---------------- VENDORS ----------------

export const vendorAPI = {
  getAll: () => request("/vendors"),

  create: (data) =>
    request("/vendors", {
      method: "POST",
      body: JSON.stringify({
        name: data.name,
        tax_id: data.tax_id ?? data.taxId,
        contact_email:
          data.contact_email ?? data.contactEmail ?? null,
        contact_phone:
          data.contact_phone ?? data.contactPhone ?? null,
        status: data.status || "ACTIVE",
      }),
    }),

  delete: (id) =>
    request(`/vendors/${id}`, {
      method: "DELETE",
    }),
};

// ---------------- USERS ----------------

export const userAPI = {
  getAll: () => request("/users"),
};

// ---------------- PURCHASE ORDERS ----------------

export const purchaseOrderAPI =
  createCrudAPI("/purchase-orders");

// ---------------- GOODS RECEIPTS ----------------

export const goodsReceiptAPI =
  createCrudAPI("/goods-receipts");

// ---------------- INVOICES ----------------

export const invoiceAPI =
  createCrudAPI("/invoices");

// ---------------- DOCUMENT UPLOAD ----------------

export const documentAPI = {
  upload: (documentType, file) => {
    const formData = new FormData();

    formData.append("document_type", documentType);
    formData.append("file", file);

    return request("/documents/upload", {
      method: "POST",
      body: formData,
    });
  },
};

// ---------------- RECONCILIATION ----------------

export const reconciliationAPI = {
  // Run AI reconciliation analysis.
  analyze: (data) => {
    if (!data.vendor_id) {
      throw new Error("Please select a registered vendor.");
    }

    return request("/reconciliation/analyze", {
      method: "POST",
      body: JSON.stringify({
        vendor_id: Number(data.vendor_id),
        purchase_order: data.purchase_order,
        goods_received_note: data.goods_received_note,
        vendor_invoice: data.vendor_invoice,
      }),
    });
  },

  // Save reconciliation records to PostgreSQL.
  save: (data) => {
    if (!data.vendor_id) {
      throw new Error("Please select a registered vendor.");
    }

    return request("/reconciliation/save", {
      method: "POST",
      body: JSON.stringify({
        vendor_id: Number(data.vendor_id),
        purchase_order: data.purchase_order,
        goods_received_note: data.goods_received_note,
        vendor_invoice: data.vendor_invoice,
        reconciliation_result: data.reconciliation_result,
      }),
    });
  },

  // Analysis-only compatibility function.
  saveAIResult: (data) =>
    request("/reconciliation/analyze", {
      method: "POST",
      body: JSON.stringify({
        purchase_order: data.purchase_order,
        goods_received_note: data.goods_received_note,
        vendor_invoice: data.vendor_invoice,
      }),
    }),
};

// ---------------- EXCEPTIONS ----------------

export const exceptionAPI = {
  getAll: () => request("/exceptions"),

  updateStatus: (id, status) =>
    request(
      `/exceptions/${id}/status?status=${encodeURIComponent(status)}`,
      {
        method: "PATCH",
      }
    ),
};

// ---------------- APPROVALS ----------------

export const approvalAPI = {
  create: (data) =>
    request("/approvals", {
      method: "POST",
      body: JSON.stringify(data),
    }),
};

// ---------------- AUDIT TRAIL ----------------

export const auditAPI = {
  getAll: () => request("/audit"),
};

// ---------------- DASHBOARD ----------------

export const dashboardAPI = {
  getStats: () => request("/dashboard/stats"),
};
