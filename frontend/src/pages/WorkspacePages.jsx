
import { useEffect, useState } from "react";

import {
  Plus,
  Search,
  Building2,
  Trash2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Check,
  X,
  MessageSquare,
  Download,
  Settings as SettingsIcon,
  Activity,
  ClipboardCheck,
  AlertCircle,
} from "lucide-react";

import {
  vendorAPI,
  reconciliationAPI,
  exceptionAPI,
  approvalAPI,
  auditAPI,
  userAPI,
} from "../services/api";

// ---------------- SHARED COMPONENTS ----------------

function PageTitle({ title, subtitle, children }) {
  return (
    <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800">
          {title}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}

function Panel({ children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>
      {children}
    </div>
  );
}

function Status({ children }) {
  const rawValue = String(children || "").toUpperCase();
  const value = rawValue.replaceAll("_", " ");

  const styles = {
    ACTIVE: "bg-emerald-50 text-emerald-700",
    INACTIVE: "bg-slate-100 text-slate-600",
    OPEN: "bg-red-50 text-red-700",
    UNDER_REVIEW: "bg-amber-50 text-amber-700",
    RESOLVED: "bg-emerald-50 text-emerald-700",
    CLOSED: "bg-slate-100 text-slate-600",
    APPROVED: "bg-emerald-50 text-emerald-700",
    REJECTED: "bg-red-50 text-red-700",
    PENDING: "bg-amber-50 text-amber-700",
    NEEDS_CLARIFICATION: "bg-amber-50 text-amber-700",
    MATCHED: "bg-emerald-50 text-emerald-700",
    VERIFIED: "bg-emerald-50 text-emerald-700",
    MISMATCHED: "bg-red-50 text-red-700",
    EXCEPTION: "bg-red-50 text-red-700",
    "NEEDS REVIEW": "bg-amber-50 text-amber-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[rawValue] || "bg-slate-100 text-slate-600"
      }`}
    >
      {value || "Unknown"}
    </span>
  );
}

function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled = false,
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#397C70] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2D665C] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder = "Search...",
}) {
  return (
    <div className="relative w-full sm:w-72">
      <Search
        size={17}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
      />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#397C70]"
      />
    </div>
  );
}

function EmptyState({ message }) {
  return (
    <div className="px-6 py-12 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

function ErrorMessage({ error }) {
  if (!error) return null;

  return (
    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
      {error}
    </div>
  );
}

function LoadingMessage() {
  return (
    <div className="p-8 text-center text-sm text-slate-500">
      Loading data...
    </div>
  );
}

function formatMoney(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN");
}

function getError(error) {
  return error?.message || "Something went wrong. Please try again.";
}

// Supports both snake_case API responses and camelCase frontend fields.
function getVendorTaxId(vendor) {
  return vendor?.taxId || vendor?.tax_id || "";
}

function getVendorEmail(vendor) {
  return vendor?.contactEmail || vendor?.contact_email || "";
}

function getVendorPhone(vendor) {
  return vendor?.contactPhone || vendor?.contact_phone || "";
}

// ---------------- VENDORS ----------------

export function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    taxId: "",
    contactEmail: "",
    contactPhone: "",
  });

  async function loadVendors() {
    try {
      setLoading(true);
      setError("");

      const data = await vendorAPI.getAll();
      setVendors(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVendors();
  }, []);

  async function addVendor(e) {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      await vendorAPI.create({
        name: form.name.trim(),
        taxId: form.taxId.trim(),
        contactEmail: form.contactEmail.trim(),
        contactPhone: form.contactPhone.trim(),
        status: "ACTIVE",
      });

      setForm({
        name: "",
        taxId: "",
        contactEmail: "",
        contactPhone: "",
      });

      setShowForm(false);
      await loadVendors();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function deleteVendor(vendor) {
    if (!window.confirm(`Delete ${vendor.name}?`)) return;

    try {
      setError("");
      await vendorAPI.delete(vendor.id);
      await loadVendors();
    } catch (err) {
      setError(getError(err));
    }
  }

  const filtered = vendors.filter((vendor) =>
    `${vendor.name} ${vendor.id} ${getVendorTaxId(vendor)}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <>
      <PageTitle
        title="Vendor Management"
        subtitle="Manage registered vendors and their business information."
      >
        <PrimaryButton onClick={() => setShowForm(!showForm)}>
          <Plus size={17} /> Add Vendor
        </PrimaryButton>
      </PageTitle>

      <ErrorMessage error={error} />

      {showForm && (
        <Panel className="mb-6 p-6">
          <h2 className="mb-4 font-semibold text-slate-800">
            Register New Vendor
          </h2>

          <form onSubmit={addVendor} className="grid gap-4 sm:grid-cols-2">
            {[
              ["name", "Vendor Name", "Enter company name"],
              ["taxId", "GST / Tax ID", "Enter tax ID"],
              ["contactEmail", "Email Address", "accounts@company.com"],
              ["contactPhone", "Phone Number", "+91 9876543210"],
            ].map(([key, label, placeholder]) => (
              <label key={key} className="text-sm font-medium text-slate-600">
                {label}
                <input
                  required={key === "name" || key === "taxId"}
                  value={form[key]}
                  onChange={(e) =>
                    setForm({ ...form, [key]: e.target.value })
                  }
                  placeholder={placeholder}
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal outline-none focus:border-[#397C70]"
                />
              </label>
            ))}

            <div className="flex gap-2 sm:col-span-2">
              <PrimaryButton type="submit" disabled={saving}>
                <Check size={16} />
                {saving ? "Saving..." : "Save Vendor"}
              </PrimaryButton>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border px-4 py-2 text-sm text-slate-600"
              >
                Cancel
              </button>
            </div>
          </form>
        </Panel>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        {[
          ["Total Vendors", vendors.length, Building2],
          [
            "Active Vendors",
            vendors.filter((v) => v.status === "ACTIVE").length,
            CheckCircle2,
          ],
          [
            "Inactive Vendors",
            vendors.filter((v) => v.status === "INACTIVE").length,
            XCircle,
          ],
        ].map(([label, value, Icon]) => (
          <Panel key={label} className="flex items-center gap-4 p-5">
            <div className="rounded-lg bg-emerald-50 p-3 text-[#397C70]">
              <Icon size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">
                {value}
              </p>
            </div>
          </Panel>
        ))}
      </div>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800">Registered Vendors</h2>

          <div className="flex gap-2">
            <SearchBox
              value={search}
              onChange={setSearch}
              placeholder="Search vendors..."
            />

            <button
              onClick={loadVendors}
              disabled={loading}
              className="rounded-lg border px-3 text-slate-600 disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
          </div>
        </div>

        {loading ? (
          <LoadingMessage />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  {[
                    "Vendor",
                    "Vendor ID",
                    "Tax ID",
                    "Contact",
                    "Status",
                    "Action",
                  ].map((heading) => (
                    <th key={heading} className="px-5 py-4 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filtered.map((vendor) => (
                  <tr key={vendor.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {vendor.name}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {vendor.id}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {getVendorTaxId(vendor) || "—"}
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {getVendorEmail(vendor) ||
                        getVendorPhone(vendor) ||
                        "—"}
                    </td>

                    <td className="px-5 py-4">
                      <Status>{vendor.status}</Status>
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => deleteVendor(vendor)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete vendor"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filtered.length === 0 && (
              <EmptyState message="No vendors found. Add your first vendor to get started." />
            )}
          </div>
        )}
      </Panel>
    </>
  );
}

// ---------------- RECONCILIATION ----------------

export function Reconciliation() {
  const [documents] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("finrecon_uploaded_documents") || "{}"
      );
    } catch {
      return {};
    }
  });

  const [vendors, setVendors] = useState([]);
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [result, setResult] = useState(null);
  const [saveResponse, setSaveResponse] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingVendors, setLoadingVendors] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const documentTypes = [
    ["purchase_order", "Purchase Order"],
    ["goods_received_note", "Goods Received Note"],
    ["vendor_invoice", "Vendor Invoice"],
  ];

  const allUploaded = documentTypes.every(
    ([key]) => Boolean(documents[key]?.extracted_data)
  );

  // Load registered vendors.
  useEffect(() => {
    async function loadVendors() {
      try {
        setLoadingVendors(true);
        setError("");

        const data = await vendorAPI.getAll();
        const vendorList = Array.isArray(data) ? data : [];

        setVendors(vendorList);

        if (vendorList.length > 0) {
          setSelectedVendorId(String(vendorList[0].id));
        } else {
          setSelectedVendorId("");
        }
      } catch (err) {
        setError(getError(err));
      } finally {
        setLoadingVendors(false);
      }
    }

    loadVendors();
  }, []);

  // Run AI analysis and save the result.
  async function runReconciliation() {
    if (!allUploaded) {
      setError("Please upload all three documents first.");
      return;
    }

    const vendorId = Number(selectedVendorId);

    if (!Number.isInteger(vendorId) || vendorId <= 0) {
      setError("Please select a valid registered vendor.");
      return;
    }

    const selectedVendor = vendors.find(
      (vendor) => Number(vendor.id) === vendorId
    );

    if (!selectedVendor) {
      setError("The selected vendor was not found. Refresh the vendor list.");
      return;
    }

    const purchaseOrder =
      documents.purchase_order.extracted_data;

    const goodsReceipt =
      documents.goods_received_note.extracted_data;

    const vendorInvoice =
      documents.vendor_invoice.extracted_data;

    try {
      setLoading(true);
      setError("");
      setResult(null);
      setSaveResponse(null);
      setSaved(false);

      // STEP 1: Run AI reconciliation.
      // vendor_id is required by the current backend request schema.
      const aiResponse = await reconciliationAPI.analyze({
        vendor_id: vendorId,
        purchase_order: purchaseOrder,
        goods_received_note: goodsReceipt,
        vendor_invoice: vendorInvoice,
      });

      const aiResult = aiResponse?.result || aiResponse;

      if (!aiResult || !aiResult.status) {
        throw new Error(
          "Python returned an invalid reconciliation result."
        );
      }

      setResult(aiResult);

      // STEP 2: Save all records to PostgreSQL.
      const response = await reconciliationAPI.save({
        vendor_id: vendorId,
        purchase_order: purchaseOrder,
        goods_received_note: goodsReceipt,
        vendor_invoice: vendorInvoice,
        reconciliation_result: aiResult,
      });

      if (!response?.success) {
        throw new Error(
          response?.message || "Could not save reconciliation."
        );
      }

      // STEP 3: Show successful save details.
      setSaveResponse(response);
      setSaved(true);

      // Notify other pages that database records have changed.
      window.dispatchEvent(
        new Event("finrecon-data-updated")
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageTitle
        title="Reconciliation"
        subtitle="Compare purchase orders, goods receipts and vendor invoices."
      />

      <ErrorMessage error={error} />

      <Panel className="mb-6 p-6">
        <h2 className="mb-2 font-semibold text-slate-800">
          Three-Way Document Matching
        </h2>

        <p className="mb-5 text-sm text-slate-500">
          Review uploaded financial documents and run AI-assisted reconciliation.
        </p>

        {/* VENDOR SELECTION */}
        <div className="mb-5">
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Select Registered Vendor
          </label>

          <select
            value={selectedVendorId}
            onChange={(e) => setSelectedVendorId(e.target.value)}
            disabled={
              loadingVendors ||
              vendors.length === 0 ||
              loading
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#397C70] disabled:bg-slate-50"
          >
            <option value="">
              {loadingVendors
                ? "Loading vendors..."
                : vendors.length === 0
                  ? "No vendors registered"
                  : "Select a vendor"}
            </option>

            {vendors.map((vendor) => (
              <option key={vendor.id} value={String(vendor.id)}>
                {vendor.name}
                {getVendorTaxId(vendor)
                  ? ` — ${getVendorTaxId(vendor)}`
                  : ""}
              </option>
            ))}
          </select>

          {!loadingVendors && vendors.length === 0 && (
            <p className="mt-2 text-sm text-amber-700">
              Register a vendor in Vendor Management first.
            </p>
          )}
        </div>

        {/* UPLOADED DOCUMENTS */}
        <div className="space-y-3">
          {documentTypes.map(([key, label]) => {
            const doc = documents[key];

            return (
              <div
                key={key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4"
              >
                <div>
                  <p className="font-medium text-slate-800">
                    {label}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {doc?.original_filename || "Document not uploaded"}
                  </p>
                </div>

                <Status>
                  {doc?.extracted_data ? "MATCHED" : "PENDING"}
                </Status>
              </div>
            );
          })}
        </div>

        {/* RECONCILIATION BUTTON */}
        <div className="mt-6">
          <PrimaryButton
            onClick={runReconciliation}
            disabled={
              loading ||
              !allUploaded ||
              !selectedVendorId ||
              loadingVendors
            }
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />

            {loading
              ? "Analyzing and Saving..."
              : "Run Reconciliation & Save"}
          </PrimaryButton>
        </div>

        {!allUploaded && (
          <p className="mt-3 text-sm text-amber-700">
            Upload all three documents from the Documents page first.
          </p>
        )}
      </Panel>

      {/* EXTRACTED DOCUMENT DATA */}
      <Panel className="mb-6 p-6">
        <h2 className="mb-2 font-semibold text-slate-800">
          Extracted Document Data
        </h2>

        <p className="mb-5 text-sm text-slate-500">
          Review the product descriptions, quantities and prices extracted from each PDF.
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          {documentTypes.map(([key, label]) => {
            const extracted = documents[key]?.extracted_data;
            const items = extracted?.items || [];

            return (
              <div
                key={key}
                className="rounded-lg border border-slate-200 p-4"
              >
                <h3 className="mb-3 font-semibold text-slate-800">
                  {label}
                </h3>

                {extracted ? (
                  <>
                    <p className="mb-2 text-xs text-slate-500">
                      Document:{" "}
                      {extracted.document_number ||
                        extracted.po_number ||
                        extracted.grn_number ||
                        extracted.invoice_number ||
                        "Not extracted"}
                    </p>

                    <p className="mb-3 text-xs text-slate-500">
                      Vendor: {extracted.vendor_name || "Not extracted"}
                    </p>

                    {items.length > 0 ? (
                      items.map((item, index) => (
                        <div
                          key={index}
                          className="mb-3 rounded-lg bg-slate-50 p-3 text-sm"
                        >
                          <p className="font-semibold text-slate-800">
                            {item.description || "Description missing"}
                          </p>

                          <p className="mt-2 text-slate-600">
                            Quantity: {item.quantity ?? "Missing"}
                          </p>

                          <p className="text-slate-600">
                            Unit Price: {formatMoney(item.unit_price)}
                          </p>

                          <p className="text-slate-600">
                            Line Total: {formatMoney(item.line_total)}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-red-600">
                        No line items extracted.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-red-600">
                    Document data unavailable.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <details className="mt-5">
          <summary className="cursor-pointer text-sm font-semibold text-blue-700">
            View complete extracted JSON
          </summary>

          <pre className="mt-3 max-h-96 overflow-auto rounded-lg bg-slate-900 p-4 text-xs text-green-300">
            {JSON.stringify(
              {
                purchase_order: documents.purchase_order?.extracted_data,
                goods_received_note: documents.goods_received_note?.extracted_data,
                vendor_invoice: documents.vendor_invoice?.extracted_data,
              },
              null,
              2
            )}
          </pre>
        </details>
      </Panel>

      {/* RESULTS */}
      {result && (
        <Panel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="font-semibold text-slate-800">
                Reconciliation Results
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Three-way document comparison
              </p>
            </div>

            <Status>{result.status}</Status>
          </div>

          {/* DATABASE SAVE STATUS */}
          {saved && (
            <div className="border-b border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-2 font-semibold text-emerald-800">
                <CheckCircle2 size={19} />
                Reconciliation successfully saved to PostgreSQL.
              </div>

              <div className="mt-3 grid gap-2 text-sm text-emerald-700 sm:grid-cols-2">
                <p>Purchase Order ID: #{saveResponse?.purchaseOrderId}</p>
                <p>Goods Receipt ID: #{saveResponse?.goodsReceiptId}</p>
                <p>Invoice ID: #{saveResponse?.invoiceId}</p>
                <p>
                  Reconciliation ID: #{saveResponse?.reconciliationResultId}
                </p>
                <p>
                  Exception records created:{" "}
                  {saveResponse?.exceptionIds?.length ?? 0}
                </p>
              </div>
            </div>
          )}

          {/* SUMMARY CARDS */}
          <div className="grid gap-4 p-5 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Reconciliation Status
              </p>

              <p className="mt-2 text-xl font-bold text-slate-800">
                {String(result.status).replaceAll("_", " ")}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Total Exceptions
              </p>

              <p className="mt-2 text-xl font-bold text-slate-800">
                {result.exception_count ?? result.exceptions?.length ?? 0}
              </p>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">
                Amount at Risk
              </p>

              <p className="mt-2 text-xl font-bold text-red-600">
                {formatMoney(result.amount_at_risk)}
              </p>
            </div>
          </div>

          {/* EXCEPTION DETAILS */}
          <div className="border-t border-slate-100 p-5">
            <h3 className="mb-4 font-semibold text-slate-800">
              Detected Exceptions
            </h3>

            {result.exceptions?.length > 0 ? (
              <div className="space-y-3">
                {result.exceptions.map((item, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-amber-200 bg-amber-50 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <AlertCircle
                        size={19}
                        className="mt-0.5 shrink-0 text-amber-600"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-amber-900">
                          {item.item || "Document discrepancy"}
                        </p>

                        <p className="mt-1 text-sm text-amber-800">
                          {item.issue ||
                            item.description ||
                            "Discrepancy detected."}
                        </p>

                        {item.ordered_quantity !== undefined && (
                          <p className="mt-2 text-sm text-slate-600">
                            Ordered: {item.ordered_quantity} |
                            Received: {item.received_quantity} |
                            Billed: {item.billed_quantity}
                          </p>
                        )}

                        {item.po_unit_price !== undefined && (
                          <p className="mt-2 text-sm text-slate-700">
                            PO price: {formatMoney(item.po_unit_price)} |
                            Invoice price: {formatMoney(item.invoice_unit_price)}
                          </p>
                        )}

                        {item.amount_at_risk !== undefined && (
                          <p className="mt-2 font-semibold text-red-700">
                            Amount at risk: {formatMoney(item.amount_at_risk)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={20} className="text-emerald-600" />
                  <p className="font-semibold text-emerald-800">
                    No discrepancies detected
                  </p>
                </div>

                <p className="mt-2 text-sm text-emerald-700">
                  All matched items passed the current reconciliation checks.
                </p>
              </div>
            )}

            <p className="mt-5 text-xs text-slate-500">
              {saved
                ? "This reconciliation has been persisted in PostgreSQL."
                : "AI analysis completed, but database persistence has not been confirmed."}
            </p>
          </div>
        </Panel>
      )}
    </>
  );
}

// ---------------- EXCEPTIONS ----------------

export function Exceptions() {
  const [exceptions, setExceptions] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadExceptions() {
    try {
      setLoading(true);
      setError("");

      const data = await exceptionAPI.getAll();
      const list = Array.isArray(data) ? data : [];

      setExceptions(list);

      if (selected) {
        setSelected(
          list.find((item) => item.id === selected.id) || null
        );
      }
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadExceptions();
  }, []);

  async function changeStatus(id, newStatus) {
    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      await exceptionAPI.updateStatus(id, newStatus);

      const data = await exceptionAPI.getAll();
      const list = Array.isArray(data) ? data : [];

      setExceptions(list);
      setSelected(list.find((item) => item.id === id) || null);

      setSuccess(
        `Exception #${id} updated to ${newStatus.replaceAll("_", " ")}.`
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      setUpdating(false);
    }
  }

  const filtered = exceptions.filter((item) => {
    const matchesStatus = status === "ALL" || item.status === status;

    const searchText = [
      item.id,
      item.reconciliationResultId,
      item.exceptionType,
      item.description,
      item.severity,
      item.status,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return matchesStatus && searchText.includes(search.toLowerCase());
  });

  const totalRisk = exceptions.reduce(
    (sum, item) => sum + Number(item.amountAtRisk || 0),
    0
  );

  const openCount = exceptions.filter(
    (item) => item.status === "OPEN"
  ).length;

  const reviewCount = exceptions.filter(
    (item) => item.status === "UNDER_REVIEW"
  ).length;

  const resolvedCount = exceptions.filter(
    (item) => item.status === "RESOLVED"
  ).length;

  function severityStyle(value) {
    const styles = {
      CRITICAL: "bg-red-100 text-red-800",
      HIGH: "bg-orange-100 text-orange-700",
      MEDIUM: "bg-amber-100 text-amber-700",
      LOW: "bg-blue-50 text-blue-700",
    };

    return (
      styles[String(value || "").toUpperCase()] ||
      "bg-slate-100 text-slate-600"
    );
  }

  return (
    <>
      <PageTitle
        title="Exception Management"
        subtitle="Investigate discrepancies and monitor financial exposure."
      >
        <button
          onClick={loadExceptions}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </PageTitle>

      <ErrorMessage error={error} />

      {success && (
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Panel className="p-5">
          <p className="text-sm text-slate-500">Total Exceptions</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {exceptions.length}
          </p>
        </Panel>

        <Panel className="p-5">
          <p className="text-sm text-slate-500">Open Cases</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {openCount}
          </p>
        </Panel>

        <Panel className="p-5">
          <p className="text-sm text-slate-500">In Review</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {reviewCount}
          </p>
        </Panel>

        <Panel className="p-5">
          <p className="text-sm text-slate-500">Total Amount at Risk</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">
            {formatMoney(totalRisk)}
          </p>
        </Panel>
      </div>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-800">Exception Cases</h2>
            <p className="mt-1 text-xs text-slate-500">
              {resolvedCount} resolved cases
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <SearchBox
              value={search}
              onChange={setSearch}
              placeholder="Search exceptions..."
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#397C70]"
            >
              <option value="ALL">All statuses</option>
              <option value="OPEN">Open</option>
              <option value="UNDER_REVIEW">In Review</option>
              <option value="RESOLVED">Resolved</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingMessage />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  {[
                    "Case ID",
                    "Reconciliation ID",
                    "Discrepancy",
                    "Amount at Risk",
                    "Severity",
                    "Status",
                    "Created",
                    "Details",
                  ].map((heading) => (
                    <th key={heading} className="px-5 py-4 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      #{item.id}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {item.reconciliationResultId
                        ? `#${item.reconciliationResultId}`
                        : "—"}
                    </td>

                    <td className="px-5 py-4 text-slate-700">
                      {item.exceptionType || "Discrepancy"}
                    </td>

                    <td className="px-5 py-4 font-semibold text-red-600">
                      {formatMoney(item.amountAtRisk)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${severityStyle(
                          item.severity
                        )}`}
                      >
                        {item.severity || "Not specified"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <Status>{item.status}</Status>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {formatDate(item.createdAt)}
                    </td>

                    <td className="px-5 py-4">
                      <button
                        onClick={() => setSelected(item)}
                        className="font-semibold text-[#397C70] hover:underline"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filtered.length === 0 && (
              <EmptyState
                message={
                  exceptions.length === 0
                    ? "No exceptions found. Run a reconciliation to detect discrepancies."
                    : "No exception cases match your search or status filter."
                }
              />
            )}
          </div>
        )}
      </Panel>

      {selected && (
        <Panel className="mt-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-slate-800">
                Exception Details — #{selected.id}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Reconciliation ID: {selected.reconciliationResultId || "—"}
              </p>
            </div>

            <button
              onClick={() => setSelected(null)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              title="Close details"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["Exception Type", selected.exceptionType],
              ["Severity", selected.severity],
              ["Current Status", selected.status],
              ["Expected Amount", formatMoney(selected.expectedAmount)],
              ["Actual Amount", formatMoney(selected.actualAmount)],
              ["Amount at Risk", formatMoney(selected.amountAtRisk)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 font-semibold text-slate-800">
                  {value || "—"}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-5">
            <h3 className="mb-2 text-sm font-semibold text-slate-700">
              Description
            </h3>

            <p className="rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              {selected.description || "No additional description available."}
            </p>
          </div>

          <p className="mt-4 text-xs text-slate-400">
            Created: {formatDate(selected.createdAt)}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {selected.status === "OPEN" && (
              <PrimaryButton
                onClick={() =>
                  changeStatus(selected.id, "UNDER_REVIEW")
                }
                disabled={updating}
              >
                <ClipboardCheck size={16} />
                {updating ? "Updating..." : "Mark In Review"}
              </PrimaryButton>
            )}

            {(selected.status === "OPEN" ||
              selected.status === "UNDER_REVIEW") && (
              <button
                onClick={() =>
                  changeStatus(selected.id, "RESOLVED")
                }
                disabled={updating}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CheckCircle2 size={16} />
                Resolve Case
              </button>
            )}

            {selected.status === "RESOLVED" && (
              <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700">
                <CheckCircle2 size={16} />
                This case is resolved.
              </span>
            )}
          </div>
        </Panel>
      )}
    </>
  );
}

// ---------------- REVIEW AND APPROVAL ----------------

export function ReviewApproval() {
  const [cases, setCases] = useState([]);
  const [users, setUsers] = useState([]);
  const [reviewerId, setReviewerId] = useState("");
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [exceptionData, userData] = await Promise.all([
        exceptionAPI.getAll(),
        userAPI.getAll(),
      ]);

      setCases(Array.isArray(exceptionData) ? exceptionData : []);

      const activeUsers = Array.isArray(userData)
        ? userData.filter((user) => user.active)
        : [];

      setUsers(activeUsers);

      if (
        activeUsers.length > 0 &&
        !activeUsers.some((user) => String(user.id) === reviewerId)
      ) {
        setReviewerId(String(activeUsers[0].id));
      }

      if (activeUsers.length === 0) {
        setReviewerId("");
      }
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function decide(exceptionId, decision) {
    const numericReviewerId = Number(reviewerId);

    if (!Number.isInteger(numericReviewerId) || numericReviewerId <= 0) {
      setError("Please select an active reviewer before recording a decision.");
      return;
    }

    try {
      setSavingId(exceptionId);
      setError("");

      await approvalAPI.create({
        exceptionCase: { id: exceptionId },
        reviewer: { id: numericReviewerId },
        decision,
        comments,
      });

      setComments("");

      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSavingId(null);
    }
  }

  const pending = cases.filter(
    (item) =>
      item.status === "OPEN" ||
      item.status === "UNDER_REVIEW"
  );

  return (
    <>
      <PageTitle
        title="Review & Approval"
        subtitle="Review flagged reconciliation cases and record finance decisions."
      />

      <ErrorMessage error={error} />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Panel className="p-5">
          <p className="text-sm text-slate-500">Awaiting Decision</p>
          <p className="mt-2 text-2xl font-bold text-amber-600">
            {pending.length}
          </p>
        </Panel>

        <Panel className="p-5">
          <p className="text-sm text-slate-500">Approved / Resolved</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">
            {cases.filter((item) => item.status === "RESOLVED").length}
          </p>
        </Panel>

        <Panel className="p-5">
          <p className="text-sm text-slate-500">Rejected</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {cases.filter((item) => item.status === "REJECTED").length}
          </p>
        </Panel>
      </div>

      <Panel className="mb-5 p-5">
        <label className="block text-sm font-medium text-slate-600">
          Reviewer

          <select
            value={reviewerId}
            onChange={(e) => setReviewerId(e.target.value)}
            className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5"
          >
            <option value="">Select reviewer</option>

            {users.map((user) => (
              <option key={user.id} value={String(user.id)}>
                {user.fullName || user.full_name} — {user.role}
              </option>
            ))}
          </select>
        </label>

        {users.length === 0 && !loading && (
          <p className="mt-2 text-sm text-amber-700">
            No active reviewers are available. Add or activate a user first.
          </p>
        )}

        <label className="mt-4 block text-sm font-medium text-slate-600">
          Review comments

          <textarea
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            placeholder="Add comments about your decision..."
            className="mt-2 w-full rounded-lg border border-slate-200 p-3 font-normal"
            rows={2}
          />
        </label>
      </Panel>

      {loading ? (
        <LoadingMessage />
      ) : (
        <div className="space-y-4">
          {pending.map((item) => (
            <Panel key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-800">
                      Exception #{item.id}
                    </h3>

                    <Status>{item.status}</Status>
                  </div>

                  <p className="mt-2 text-sm text-slate-500">
                    Exception case requiring finance review
                  </p>

                  <p className="mt-3 text-sm text-slate-700">
                    Discrepancy:{" "}
                    <strong>{item.exceptionType || "—"}</strong>
                  </p>

                  <p className="mt-1 text-sm text-slate-700">
                    Amount at risk:{" "}
                    <strong className="text-red-600">
                      {formatMoney(item.amountAtRisk)}
                    </strong>
                  </p>

                  <p className="mt-2 text-sm text-slate-500">
                    {item.description}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    disabled={savingId === item.id || !reviewerId}
                    onClick={() => decide(item.id, "APPROVED")}
                    className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <Check size={16} />
                    {savingId === item.id ? "Saving..." : "Approve"}
                  </button>

                  <button
                    disabled={savingId === item.id || !reviewerId}
                    onClick={() => decide(item.id, "REJECTED")}
                    className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <X size={16} />
                    Reject
                  </button>

                  <button
                    disabled={savingId === item.id || !reviewerId}
                    onClick={() =>
                      decide(item.id, "NEEDS_CLARIFICATION")
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 disabled:opacity-50"
                  >
                    <MessageSquare size={16} />
                    Clarification
                  </button>
                </div>
              </div>
            </Panel>
          ))}

          {pending.length === 0 && (
            <Panel>
              <EmptyState message="There are no exceptions awaiting a decision." />
            </Panel>
          )}
        </div>
      )}
    </>
  );
}

// ---------------- AUDIT TRAIL ----------------

export function AuditTrail() {
  const [activities, setActivities] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadActivities() {
    try {
      setLoading(true);
      setError("");

      const data = await auditAPI.getAll();
      setActivities(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadActivities();
  }, []);

  const filtered = activities.filter((item) =>
    [
      item.action,
      item.user?.fullName,
      item.entityType,
      item.entityId,
      typeof item.details === "string"
        ? item.details
        : JSON.stringify(item.details || {}),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <>
      <PageTitle
        title="Audit Trail"
        subtitle="Track important activities and actions performed in FinRecon."
      >
        <div className="flex flex-wrap gap-2">
          <button
            onClick={loadActivities}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <Download size={17} />
            Export / Print
          </button>
        </div>
      </PageTitle>

      <ErrorMessage error={error} />

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-800">Activity History</h2>
            <p className="mt-1 text-xs text-slate-500">
              {activities.length} recorded activities
            </p>
          </div>

          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search activity..."
          />
        </div>

        {loading ? (
          <LoadingMessage />
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-4 px-5 py-5"
              >
                <div className="rounded-full bg-emerald-50 p-3 text-[#397C70]">
                  <Activity size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-800">
                      {item.action}
                    </p>
                    <Status>{item.action}</Status>
                  </div>

                  <p className="mt-1 text-sm text-slate-500">
                    {item.user?.fullName || "System"} ·{" "}
                    {item.entityType || "Record"} #{item.entityId ?? "—"}
                  </p>

                  {item.details && (
                    <p className="mt-2 break-words text-xs text-slate-400">
                      {typeof item.details === "string"
                        ? item.details
                        : JSON.stringify(item.details)}
                    </p>
                  )}
                </div>

                <span className="text-xs text-slate-400">
                  {formatDate(item.createdAt)}
                </span>
              </div>
            ))}

            {filtered.length === 0 && (
              <EmptyState
                message={
                  activities.length === 0
                    ? "No activity has been recorded yet."
                    : "No activity matches your search."
                }
              />
            )}
          </div>
        )}
      </Panel>
    </>
  );
}

// ---------------- SETTINGS ----------------

export function SettingsPage() {
  const [settings, setSettings] = useState({
    company: "FinRecon Technologies",
    currency: "INR (₹)",
    timezone: "Asia/Kolkata",
    emailAlerts: true,
    exceptionAlerts: true,
    approvalAlerts: true,
  });

  const [saved, setSaved] = useState(false);

  function update(key, value) {
    setSettings((current) => ({
      ...current,
      [key]: value,
    }));

    setSaved(false);
  }

  return (
    <>
      <PageTitle
        title="Settings"
        subtitle="Manage workspace information and notification preferences."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-3 text-[#397C70]">
              <SettingsIcon size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-800">
                General Settings
              </h2>
              <p className="text-xs text-slate-500">
                Workspace configuration
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="block text-sm font-medium text-slate-600">
              Organization Name
              <input
                value={settings.company}
                onChange={(e) => update("company", e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal"
              />
            </label>

            <label className="block text-sm font-medium text-slate-600">
              Default Currency
              <select
                value={settings.currency}
                onChange={(e) => update("currency", e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal"
              >
                <option>INR (₹)</option>
                <option>USD ($)</option>
                <option>EUR (€)</option>
              </select>
            </label>

            <label className="block text-sm font-medium text-slate-600">
              Timezone
              <select
                value={settings.timezone}
                onChange={(e) => update("timezone", e.target.value)}
                className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 font-normal"
              >
                <option>Asia/Kolkata</option>
                <option>UTC</option>
                <option>Asia/Singapore</option>
              </select>
            </label>
          </div>
        </Panel>

        <Panel className="p-6">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-3 text-blue-700">
              <ShieldCheck size={20} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-800">
                Notifications
              </h2>
              <p className="text-xs text-slate-500">
                Choose which alerts you receive
              </p>
            </div>
          </div>

          <div className="space-y-5">
            {[
              [
                "emailAlerts",
                "Email Notifications",
                "Receive general workspace updates.",
              ],
              [
                "exceptionAlerts",
                "Exception Alerts",
                "Get notified when discrepancies are detected.",
              ],
              [
                "approvalAlerts",
                "Approval Notifications",
                "Get notified about pending review decisions.",
              ],
            ].map(([key, label, description]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    {label}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {description}
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={settings[key]}
                  onChange={(e) => update(key, e.target.checked)}
                  className="h-4 w-4 accent-[#397C70]"
                />
              </label>
            ))}
          </div>
        </Panel>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <PrimaryButton onClick={() => setSaved(true)}>
          Save Preferences
        </PrimaryButton>

        {saved && (
          <span className="text-sm font-medium text-emerald-700">
            Preferences saved for this session.
          </span>
        )}
      </div>

      <p className="mt-3 text-xs text-slate-400">
        These preferences are currently stored in page state and are not yet persisted to the database.
      </p>
    </>
  );
}
