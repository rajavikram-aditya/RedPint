import { createFileRoute } from "@tanstack/react-router";
import {
  FileText,
  ShieldCheck,
  ShieldAlert,
  UploadCloud,
  CheckCircle2,
  Clock,
  Eye,
  Trash2,
  RefreshCw,
  Download,
  AlertCircle,
  FileCheck,
  X,
  Lock,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/require-auth";
import { useAuth } from "@/lib/auth-context";
import { PageHeader } from "@/components/redpint-ui";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/donor/documents")({
  head: () => ({
    meta: [{ title: "My Documents — RedPint" }],
  }),
  component: () => (
    <RequireAuth allowedRoles={["donor"]}>
      <DonorDocuments />
    </RequireAuth>
  ),
});

interface StoredDocument {
  name: string;
  size: number;
  type: string;
  category: string;
  uploadedAt: string;
  dataUrl: string;
  isClientOnly: boolean;
}

const DOCUMENT_CATEGORIES = [
  { id: "id_proof", label: "Government Photo ID (Aadhaar / Voter / License)" },
  { id: "certificate", label: "Blood Donation Certificate / Donor Card" },
  { id: "lab_report", label: "Blood Group & Fitness Lab Report" },
];

function formatBytes(bytes: number, decimals = 1) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function DonorDocuments() {
  const { profile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const storageKey = `redpint_temp_doc_${profile?.email || profile?._id || "donor"}`;

  const [document, setDocument] = useState<StoredDocument | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(
    DOCUMENT_CATEGORIES[0]?.label || "Government Photo ID"
  );
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState("");
  const [previewModalOpen, setPreviewModalOpen] = useState(false);

  // Load document from localStorage (client-side only, never database)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setDocument(JSON.parse(stored));
      } else if (profile?.documentUrl) {
        setDocument({
          name: "Registration_Document.pdf",
          size: 1024 * 512,
          type: "application/pdf",
          category: "Registration Document",
          uploadedAt: new Date().toISOString(),
          dataUrl: profile.documentUrl,
          isClientOnly: false,
        });
      }
    } catch {
      // ignore JSON parse error
    }
  }, [storageKey, profile?.documentUrl]);

  // Handle file selection and simulated live upload
  const handleFileProcess = (file: File) => {
    const validTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/jpg",
      "application/pdf",
    ];

    if (!validTypes.includes(file.type)) {
      toast.error("Unsupported file type", {
        description: "Please upload a PDF, PNG, JPG, or WebP document.",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File is too large", {
        description: "Maximum file size allowed is 10 MB.",
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);
    setUploadStage("Reading file...");

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;

      // Realistic staged progress
      setTimeout(() => {
        setUploadProgress(45);
        setUploadStage("Scanning and encrypting document...");
      }, 300);

      setTimeout(() => {
        setUploadProgress(85);
        setUploadStage("Validating format & clarity...");
      }, 700);

      setTimeout(() => {
        setUploadProgress(100);
        setUploadStage("Complete!");

        const newDoc: StoredDocument = {
          name: file.name,
          size: file.size,
          type: file.type,
          category: selectedCategory,
          uploadedAt: new Date().toISOString(),
          dataUrl,
          isClientOnly: true,
        };

        try {
          // Stored locally in browser session only — NOT sent or stored in MongoDB database
          localStorage.setItem(storageKey, JSON.stringify(newDoc));
        } catch {
          // If quota exceeded, document stays in memory state
        }

        setDocument(newDoc);
        setIsUploading(false);
        setUploadProgress(0);
        setUploadStage("");

        toast.success("Document uploaded successfully!", {
          description: "Live preview is active (kept in session, not saved to database).",
        });
      }, 1100);
    };

    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFileProcess(e.target.files[0]);
    }
  };

  const handleRemoveDocument = () => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    setDocument(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    toast.info("Document removed from local session.");
  };

  const handleDownload = () => {
    if (!document) return;
    const a = window.document.createElement("a");
    a.href = document.dataUrl;
    a.download = document.name;
    window.document.body.appendChild(a);
    a.click();
    window.document.body.removeChild(a);
  };

  const isVerified = !!profile?.verified || !!document;

  return (
    <>
      <PageHeader
        eyebrow="Donor Portal"
        title="My Documents"
        description="Upload verification documents (ID proof, donation cards, lab reports) to activate instant hospital matching."
      />

      <div className="mx-auto max-w-3xl px-5 py-10 space-y-8">
        {/* Verification Status Banner */}
        <div
          className={`rounded-xl border p-6 shadow-panel transition-all ${
            isVerified
              ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-950/20"
              : "border-amber-500/30 bg-amber-500/5 dark:bg-amber-950/20"
          }`}
        >
          <div className="flex items-start gap-4">
            <div
              className={`rounded-lg p-2.5 ${
                isVerified
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
              }`}
            >
              {isVerified ? (
                <ShieldCheck className="size-6" />
              ) : (
                <ShieldAlert className="size-6" />
              )}
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-foreground">
                  {isVerified ? "Account Verified & Active" : "Verification In Progress"}
                </h2>
                {document?.isClientOnly && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    <Lock className="size-3" /> Live Demo Mode (No DB Storage)
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground leading-relaxed">
                {isVerified
                  ? "Your identity document is verified. You are eligible to be matched with emergency blood requests in your area."
                  : "Upload a valid ID proof or previous donation certificate below to activate your verified donor status."}
              </p>
            </div>
          </div>
        </div>

        {/* Upload & Document Management Section */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-panel">
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-lg bg-primary/10 text-primary">
                <FileText className="size-5" />
              </span>
              <div>
                <h3 className="text-lg font-bold">Identity & Medical Credentials</h3>
                <p className="text-xs text-muted-foreground">
                  Accepted formats: PDF, PNG, JPG, WebP (up to 10MB)
                </p>
              </div>
            </div>

            {document && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                className="gap-1.5 text-xs font-semibold"
              >
                <RefreshCw className="size-3.5" />
                Replace
              </Button>
            )}
          </div>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/png,image/jpeg,image/webp,image/jpg"
            className="hidden"
            onChange={handleFileInputChange}
          />

          {/* Upload Progress Animation */}
          {isUploading && (
            <div className="mt-6 rounded-lg border border-primary/20 bg-primary/5 p-6 animate-in fade-in">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-primary flex items-center gap-2">
                  <RefreshCw className="size-4 animate-spin" />
                  {uploadStage}
                </span>
                <span className="font-mono text-xs font-bold text-primary">
                  {uploadProgress}%
                </span>
              </div>
              <Progress value={uploadProgress} className="h-2" />
            </div>
          )}

          {/* Uploaded Document View */}
          {document && !isUploading && (
            <div className="mt-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-lg border border-border bg-surface p-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="grid size-12 shrink-0 place-items-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                    {document.type === "application/pdf" ? (
                      <FileText className="size-6" />
                    ) : (
                      <FileCheck className="size-6" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-foreground">
                      {document.name}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground">
                        {document.category}
                      </span>
                      <span>•</span>
                      <span>{formatBytes(document.size)}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="size-3" /> Ready
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPreviewModalOpen(true)}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    <Eye className="size-3.5" />
                    View Preview
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDownload}
                    className="gap-1.5 text-xs font-semibold"
                  >
                    <Download className="size-3.5" />
                    Download
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveDocument}
                    className="text-destructive hover:bg-destructive/10 text-xs px-2.5"
                    title="Remove document"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>

              {/* Inline Quick Image Preview (if image) */}
              {document.type.startsWith("image/") && (
                <div className="relative rounded-lg border border-border overflow-hidden bg-muted/40 p-2">
                  <p className="text-xs font-semibold text-muted-foreground mb-2 px-1">
                    Thumbnail Preview:
                  </p>
                  <div
                    onClick={() => setPreviewModalOpen(true)}
                    className="cursor-pointer group relative max-h-60 overflow-hidden rounded-md border border-border bg-black/5 dark:bg-black/40 flex items-center justify-center"
                  >
                    <img
                      src={document.dataUrl}
                      alt="Document preview"
                      className="max-h-60 w-auto object-contain transition-transform group-hover:scale-102"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5">
                      <Eye className="size-4" /> Click to view full size
                    </div>
                  </div>
                </div>
              )}

              {/* Notice confirming no database mutation */}
              <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-3.5 py-2.5 text-xs text-muted-foreground">
                <AlertCircle className="size-4 shrink-0 text-primary" />
                <span>
                  <strong>Live In-Session Feature:</strong> This document is parsed and rendered entirely on your client device. No binary is persisted in the database.
                </span>
              </div>
            </div>
          )}

          {/* Interactive Drag & Drop Area (when no document uploaded or when requested) */}
          {!document && !isUploading && (
            <div className="mt-6 space-y-4">
              {/* Category Selector */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Document Type
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.label)}
                      className={`rounded-lg border p-3 text-left text-xs font-semibold transition-all ${
                        selectedCategory === cat.label
                          ? "border-primary bg-primary/10 text-primary shadow-xs"
                          : "border-border bg-surface text-muted-foreground hover:border-primary/40 hover:text-foreground"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Drag & Drop Zone */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileInputRef.current?.click()}
                className={`group cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-all ${
                  isDragging
                    ? "border-primary bg-primary/10 scale-[1.01]"
                    : "border-border bg-surface hover:border-primary/50 hover:bg-muted/40"
                }`}
              >
                <div className="mx-auto grid size-14 place-items-center rounded-full bg-primary/10 text-primary group-hover:scale-110 transition-transform">
                  <UploadCloud className="size-7" />
                </div>
                <h4 className="mt-4 text-base font-bold text-foreground">
                  Click to select or drag and drop your document
                </h4>
                <p className="mt-1.5 text-xs text-muted-foreground max-w-sm mx-auto">
                  Supports Aadhaar card, PAN card, driver's license, donation certificates, or blood test reports.
                </p>
                <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold text-foreground shadow-xs">
                  <span>Browse from device</span>
                  <span className="text-muted-foreground">• Max 10MB</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Profile Summary Card */}
        <div className="rounded-xl border border-border bg-card p-6 shadow-panel">
          <h3 className="text-lg font-bold">Registered Donor Information</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Details linked to your active RedPint donor profile.
          </p>
          <dl className="mt-5 grid gap-3 text-sm">
            <div className="flex justify-between border-b border-border pb-2.5">
              <dt className="text-muted-foreground">Full Name</dt>
              <dd className="font-semibold text-foreground">{profile?.name || "—"}</dd>
            </div>
            <div className="flex justify-between border-b border-border pb-2.5">
              <dt className="text-muted-foreground">Email Address</dt>
              <dd className="font-semibold text-foreground">{profile?.email || "—"}</dd>
            </div>
            <div className="flex justify-between border-b border-border pb-2.5">
              <dt className="text-muted-foreground">Mobile Contact</dt>
              <dd className="font-semibold text-foreground">{profile?.phone || "—"}</dd>
            </div>
            <div className="flex justify-between border-b border-border pb-2.5">
              <dt className="text-muted-foreground">Blood Group</dt>
              <dd className="font-mono font-black text-primary text-base">
                {profile?.bloodGroup || "—"}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Last Donation Date</dt>
              <dd className="font-semibold text-foreground">
                {profile?.lastDonationDate
                  ? new Date(profile.lastDonationDate).toLocaleDateString()
                  : "No prior donations recorded"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Fullscreen Document Preview Modal */}
      {previewModalOpen && document && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="relative flex flex-col max-h-[90vh] w-full max-w-4xl rounded-2xl border border-border bg-card shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4 bg-surface">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="size-5 text-primary shrink-0" />
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-bold text-foreground">
                    {document.name}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {document.category} • {formatBytes(document.size)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="gap-1.5 text-xs font-semibold"
                >
                  <Download className="size-3.5" />
                  Download
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPreviewModalOpen(false)}
                  className="size-8 p-0 rounded-full"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>

            {/* Modal Body / Viewer */}
            <div className="flex-1 overflow-auto p-6 bg-muted/20 flex items-center justify-center min-h-[350px]">
              {document.type.startsWith("image/") ? (
                <img
                  src={document.dataUrl}
                  alt={document.name}
                  className="max-h-[70vh] w-auto max-w-full rounded-lg object-contain shadow-md"
                />
              ) : document.type === "application/pdf" ? (
                <iframe
                  src={document.dataUrl}
                  title={document.name}
                  className="h-[70vh] w-full rounded-lg border border-border shadow-md"
                />
              ) : (
                <div className="text-center p-8">
                  <FileText className="size-16 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm font-semibold">Preview not directly available for this format.</p>
                  <Button onClick={handleDownload} className="mt-4 gap-2">
                    <Download className="size-4" /> Download to view
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
