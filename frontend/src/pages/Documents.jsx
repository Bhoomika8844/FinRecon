
import { useState } from "react";
import {
  FileText,
  Upload,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  ArrowRight,
  FileUp,
  Trash2,
} from "lucide-react";

const API_URL = "http://127.0.0.1:8000/api/v1/documents/upload";
const STORAGE_KEY = "finrecon_uploaded_documents";

const DOCUMENT_TYPES = [
  {
    id: "purchase_order",
    title: "Purchase Order",
    short: "PO",
    description: "Upload the purchase order issued to the vendor.",
  },
  {
    id: "goods_received_note",
    title: "Goods Received Note",
    short: "GRN",
    description: "Upload the goods received confirmation document.",
  },
  {
    id: "vendor_invoice",
    title: "Vendor Invoice",
    short: "Invoice",
    description: "Upload the invoice received from the vendor.",
  },
];

function getSavedDocuments() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

export default function Documents({ onNavigate }) {
  const [files, setFiles] = useState({});
  const [uploaded, setUploaded] = useState(getSavedDocuments);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState({});

  const MAX_SIZE = 10 * 1024 * 1024;

  function saveUploadedDocuments(documents) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(documents));
    setUploaded(documents);
  }

  // Clear all saved documents and reset the page
  function handleClearAll() {
    if (!window.confirm("Are you sure you want to clear all uploaded documents?")) {
      return;
    }

    localStorage.removeItem(STORAGE_KEY);
    setFiles({});
    setUploaded({});
    setErrors({});
  }

  function handleFileSelect(documentType, file) {
    if (!file) return;

    setErrors((prev) => ({ ...prev, [documentType]: "" }));

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setErrors((prev) => ({
        ...prev,
        [documentType]: "Please select a PDF file.",
      }));
      return;
    }

    if (file.size > MAX_SIZE) {
      setErrors((prev) => ({
        ...prev,
        [documentType]: "File size must not exceed 10 MB.",
      }));
      return;
    }

    setFiles((prev) => ({ ...prev, [documentType]: file }));

    const saved = getSavedDocuments();
    delete saved[documentType];
    saveUploadedDocuments(saved);
  }

  function removeFile(documentType) {
    setFiles((prev) => {
      const next = { ...prev };
      delete next[documentType];
      return next;
    });

    const saved = getSavedDocuments();
    delete saved[documentType];
    saveUploadedDocuments(saved);

    setErrors((prev) => ({ ...prev, [documentType]: "" }));
  }

  async function uploadDocument(documentType, file) {
    const formData = new FormData();
    formData.append("document_type", documentType);
    formData.append("file", file);

    const response = await fetch(API_URL, {
      method: "POST",
      body: formData,
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.detail || "Document upload failed.");
    }

    return result.document;
  }

  async function handleUploadAll() {
    const missingFiles = DOCUMENT_TYPES.filter(
      (doc) => !files[doc.id] && !uploaded[doc.id]
    );

    if (missingFiles.length > 0) {
      alert("Please select all three PDF documents first.");
      return;
    }

    setUploading(true);
    setErrors({});

    for (const doc of DOCUMENT_TYPES) {
      if (uploaded[doc.id]) continue;

      try {
        const result = await uploadDocument(doc.id, files[doc.id]);

        const saved = getSavedDocuments();
        saved[doc.id] = result;
        saveUploadedDocuments(saved);
      } catch (error) {
        setErrors((prev) => ({
          ...prev,
          [doc.id]: error.message,
        }));
      }
    }

    setUploading(false);
  }

  const uploadedCount = DOCUMENT_TYPES.filter(
    (doc) => uploaded[doc.id]?.extracted_data
  ).length;

  const allUploaded = uploadedCount === DOCUMENT_TYPES.length;

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-2">
            <span>Dashboard</span>
            <span>/</span>
            <span className="text-blue-600 font-medium">Documents</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-800">
            Document Upload
          </h1>

          <p className="text-slate-500 mt-2">
            Upload the three financial documents required for reconciliation.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClearAll}
          disabled={uploading}
          className="flex items-center justify-center gap-2 border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50 px-4 py-2.5 rounded-lg font-medium transition"
        >
          <Trash2 size={17} />
          Clear All Documents
        </button>
      </div>

      {/* Progress */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div>
            <h2 className="font-semibold text-slate-800">
              Document collection
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Select all three documents before uploading.
            </p>
          </div>

          <span className="text-sm font-semibold text-blue-600">
            {uploadedCount}/3 uploaded
          </span>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-2">
          <div
            className="bg-blue-600 h-2 rounded-full transition-all"
            style={{ width: `${(uploadedCount / 3) * 100}%` }}
          />
        </div>
      </div>

      {/* Upload cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {DOCUMENT_TYPES.map((doc) => {
          const file = files[doc.id];
          const isUploaded = Boolean(uploaded[doc.id]?.extracted_data);
          const error = errors[doc.id];

          return (
            <div
              key={doc.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col"
            >
              <div className="flex items-start justify-between mb-5">
                <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                  <FileText className="text-blue-600" size={24} />
                </div>

                {isUploaded && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-green-700 bg-green-50 px-3 py-1.5 rounded-full">
                    <CheckCircle2 size={14} />
                    Uploaded
                  </span>
                )}
              </div>

              <h3 className="font-semibold text-slate-800">
                {doc.title}
              </h3>

              <p className="text-sm text-slate-500 mt-2 min-h-10">
                {doc.description}
              </p>

              <div className="mt-5 border-2 border-dashed border-slate-200 rounded-xl p-4 text-center">
                {file ? (
                  <div className="space-y-2">
                    <FileCheck
                      size={28}
                      className="text-green-600 mx-auto"
                    />

                    <p className="text-sm font-medium text-slate-700 break-all">
                      {file.name}
                    </p>

                    <p className="text-xs text-slate-400">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </p>

                    {!isUploaded && (
                      <button
                        type="button"
                        onClick={() => removeFile(doc.id)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Remove file
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <FileUp
                      size={28}
                      className="text-slate-400 mx-auto mb-2"
                    />

                    <label className="inline-block cursor-pointer">
                      <span className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                        Choose PDF
                      </span>

                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        className="hidden"
                        disabled={uploading || isUploaded}
                        onChange={(e) =>
                          handleFileSelect(doc.id, e.target.files[0])
                        }
                      />
                    </label>

                    <p className="text-xs text-slate-400 mt-2">
                      PDF only · Maximum 10 MB
                    </p>
                  </>
                )}
              </div>

              {error && (
                <div className="flex items-start gap-2 mt-3 text-sm text-red-600">
                  <AlertCircle size={16} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {isUploaded && (
                <p className="text-xs text-green-700 mt-3 break-all">
                  ID: {uploaded[doc.id].document_id}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Upload actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div>
            <h3 className="font-semibold text-slate-800">
              Ready to upload?
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Your PDFs will be sent to the Finrecon backend.
            </p>
          </div>

          <button
            type="button"
            onClick={handleUploadAll}
            disabled={
              uploading ||
              allUploaded ||
              DOCUMENT_TYPES.some(
                (doc) => !files[doc.id] && !uploaded[doc.id]
              )
            }
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition"
          >
            {uploading ? (
              <>
                <LoaderCircle size={18} className="animate-spin" />
                Uploading...
              </>
            ) : allUploaded ? (
              <>
                <CheckCircle2 size={18} />
                All Documents Uploaded
              </>
            ) : (
              <>
                <Upload size={18} />
                Upload Documents
              </>
            )}
          </button>
        </div>

        {allUploaded && (
          <div className="mt-5 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
            <CheckCircle2 className="text-green-600 shrink-0" size={20} />
            <p className="text-sm text-green-800">
              All three documents have been successfully uploaded and
              analyzed by the FinRecon backend.
            </p>
          </div>
        )}

        {allUploaded && (
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => onNavigate?.("Reconciliation")}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-6 py-3 rounded-lg font-medium"
            >
              Continue to Reconciliation
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
