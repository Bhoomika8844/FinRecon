
import { useEffect, useState } from "react";

import {
  ArrowRight,
  ShieldCheck,
  FileText,
  ClipboardCheck,
  GitCompareArrows,
  ChartNoAxesCombined,
  LockKeyhole,
  CheckCircle2,
  CircleDollarSign,
  ScanSearch,
  Workflow,
  Menu,
  Sun,
  Moon,
  X,
  FileCheck2,
  AlertTriangle,
  Database,
} from "lucide-react";

const HERO_IMAGE = "/images/finance-hero.png";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85";

const features = [
  {
    icon: FileText,
    title: "Intelligent Document Extraction",
    description:
      "Extract vendor details, invoice numbers, line items, quantities, prices and dates from financial documents.",
  },
  {
    icon: GitCompareArrows,
    title: "Automated Three-Way Matching",
    description:
      "Compare Purchase Orders, Goods Receipt Notes and vendor invoices to identify inconsistencies.",
  },
  {
    icon: ScanSearch,
    title: "AI-Powered Discrepancy Detection",
    description:
      "Identify quantity differences, price mismatches, missing items and duplicate invoice risks.",
  },
  {
    icon: CircleDollarSign,
    title: "Financial Risk Visibility",
    description:
      "Understand the exact amount at risk and the financial impact of every detected discrepancy.",
  },
  {
    icon: ClipboardCheck,
    title: "Human Approval Workflow",
    description:
      "Send exceptions for review and maintain human control over important financial decisions.",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Audit-Ready Reporting",
    description:
      "Track reconciliation performance, verification status and financial exceptions in one workspace.",
  },
];

const steps = [
  {
    number: "01",
    title: "Upload Documents",
    description:
      "Upload purchase orders, goods receipt notes and vendor invoices.",
    icon: FileText,
  },
  {
    number: "02",
    title: "AI Extracts Information",
    description:
      "AI reads documents and extracts important financial information.",
    icon: ScanSearch,
  },
  {
    number: "03",
    title: "Reconcile & Detect",
    description:
      "The system compares records and identifies mismatches automatically.",
    icon: GitCompareArrows,
  },
  {
    number: "04",
    title: "Review & Approve",
    description:
      "Review exceptions, understand financial risks and approve with confidence.",
    icon: ClipboardCheck,
  },
];

function Logo() {
  return (
    <a href="/" className="flex items-center gap-2.5">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#173b78] text-white shadow-md">
        <ShieldCheck size={23} strokeWidth={2.3} />
      </div>

      <span className="text-[22px] font-bold tracking-tight text-[var(--fr-text)]">
        Fin<span className="text-blue-600">Recon</span>
      </span>
    </a>
  );
}

function SectionLabel({ children }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.13em] text-blue-800">
      <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
      {children}
    </span>
  );
}

export default function LandingPage({ onOpenWorkspace }) {
  const [theme, setTheme] = useState(
    () => localStorage.getItem("finrecon-theme") || "light"
  );

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [heroImage, setHeroImage] = useState(HERO_IMAGE);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("finrecon-theme", theme);
  }, [theme]);

  const openWorkspace = () => {
    if (onOpenWorkspace) {
      onOpenWorkspace();
    } else {
      window.location.href = "/login";
    }
  };

  const toggleTheme = () => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  };

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <main className="min-h-screen overflow-hidden bg-[var(--fr-bg)] text-[var(--fr-text)] transition-colors duration-300">

      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-[var(--fr-border)] bg-[var(--fr-surface)]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-10">
          <Logo />

          <nav className="hidden items-center gap-9 lg:flex">
            <a href="#home" className="nav-link">Home</a>
            <a href="#platform" className="nav-link">Platform</a>
            <a href="#workflow" className="nav-link">How It Works</a>
            <a href="#features" className="nav-link">Features</a>
          </nav>

          <div className="hidden items-center gap-4 lg:flex">
            <button
              onClick={toggleTheme}
              className="theme-button"
              aria-label="Toggle theme"
            >
              {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>

            <button onClick={openWorkspace} className="primary-button">
              Open Workspace <ArrowRight size={17} />
            </button>
          </div>

          <div className="flex items-center gap-3 lg:hidden">
            <button
              onClick={toggleTheme}
              className="theme-button"
              aria-label="Toggle theme"
            >
              {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="theme-button"
              aria-label="Toggle navigation"
            >
              {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[var(--fr-border)] bg-[var(--fr-surface)] px-5 py-5 lg:hidden">
            <nav className="flex flex-col gap-5">
              <a href="#home" onClick={closeMobileMenu} className="nav-link">Home</a>
              <a href="#platform" onClick={closeMobileMenu} className="nav-link">Platform</a>
              <a href="#workflow" onClick={closeMobileMenu} className="nav-link">How It Works</a>
              <a href="#features" onClick={closeMobileMenu} className="nav-link">Features</a>

              <button
                onClick={() => {
                  closeMobileMenu();
                  openWorkspace();
                }}
                className="primary-button w-full"
              >
                Open Workspace <ArrowRight size={17} />
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* HERO */}
      <section id="home" className="bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-16 sm:px-8 md:py-20 lg:grid-cols-2 lg:gap-12 lg:px-10 lg:py-24">

          {/* LEFT CONTENT */}
          <div className="relative z-10">
            <SectionLabel>
              Intelligent Financial Reconciliation
            </SectionLabel>

            <h1 className="mt-7 max-w-2xl text-4xl font-bold leading-[1.15] tracking-tight text-[#142744] sm:text-5xl lg:text-[58px]">
              Financial accuracy,
              <span className="mt-2 block text-blue-600">
                powered by intelligence.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-slate-600 sm:text-lg">
              Simplify invoice verification with AI-powered document
              extraction, automated three-way matching and intelligent
              discrepancy detection. Bring accuracy and transparency to
              every financial transaction.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <button onClick={openWorkspace} className="primary-button px-7 py-4">
                Get Started <ArrowRight size={18} />
              </button>

              <a href="#workflow" className="secondary-button px-7 py-4">
                Explore Platform
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-4 text-sm text-slate-600">
              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-blue-600" />
                AI-powered verification
              </span>

              <span className="flex items-center gap-2">
                <CheckCircle2 size={17} className="text-blue-600" />
                Human-controlled approvals
              </span>
            </div>
          </div>

          {/* RIGHT HERO IMAGE */}
          <div className="relative">
            <div className="absolute -inset-5 rounded-[35px] bg-blue-100 blur-2xl" />

            <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15">
              <img
                src={heroImage}
                alt="Finance professional working on financial reconciliation at a laptop"
                className="hero-image"
                onError={() => {
                  if (heroImage !== FALLBACK_IMAGE) {
                    setHeroImage(FALLBACK_IMAGE);
                  }
                }}
              />

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent p-6 sm:p-8">
                <div className="flex items-center gap-3 text-white">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600">
                    <ShieldCheck size={24} />
                  </div>

                  <div>
                    <p className="text-sm font-semibold">
                      FinRecon Intelligence
                    </p>
                    <p className="mt-1 text-xs text-blue-100">
                      Smarter financial verification
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* FLOATING STATUS CARD */}
            <div className="absolute -bottom-7 -left-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:-left-8 sm:p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green-600">
                  <CheckCircle2 size={22} />
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Verification status
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    Intelligent matching
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="border-y border-[var(--fr-border)] bg-white">
        <div className="mx-auto grid max-w-7xl gap-7 px-5 py-9 sm:grid-cols-3 sm:px-8 lg:px-10">
          <div className="flex items-center justify-center gap-3">
            <ShieldCheck className="text-blue-700" size={25} />
            <span className="text-sm font-semibold text-[#142744]">
              Secure Document Handling
            </span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <GitCompareArrows className="text-blue-700" size={25} />
            <span className="text-sm font-semibold text-[#142744]">
              Automated Three-Way Matching
            </span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <ClipboardCheck className="text-blue-700" size={25} />
            <span className="text-sm font-semibold text-[#142744]">
              Human-in-the-Loop Approval
            </span>
          </div>
        </div>
      </section>

      {/* PLATFORM */}
      <section id="platform" className="section-padding bg-white">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <SectionLabel>One Intelligent Platform</SectionLabel>

            <h2 className="section-heading mt-6">
              Complete visibility into
              <span className="text-blue-600"> every transaction.</span>
            </h2>

            <p className="section-description">
              FinRecon brings document intelligence, financial verification
              and approval workflows together in one unified platform.
            </p>
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="feature-card"
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                    <Icon size={24} />
                  </div>

                  <h3 className="text-lg font-bold text-[var(--fr-text)]">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-[var(--fr-muted)]">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WORKFLOW */}
      <section id="workflow" className="section-padding bg-[var(--fr-section)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <SectionLabel>Simple. Intelligent. Transparent.</SectionLabel>

            <h2 className="section-heading mt-6">
              From document upload to
              <span className="text-blue-600"> verified transactions.</span>
            </h2>

            <p className="section-description">
              A structured reconciliation process that helps finance teams
              identify discrepancies and make informed decisions.
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div key={step.number} className="workflow-card">
                  <div className="flex items-center justify-between">
                    <span className="text-3xl font-bold text-blue-200">
                      {step.number}
                    </span>

                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                      <Icon size={23} />
                    </div>
                  </div>

                  <h3 className="mt-7 text-lg font-bold">
                    {step.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-[var(--fr-muted)]">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* THREE-WAY MATCHING */}
      <section className="section-padding bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:px-10">
          <div>
            <SectionLabel>Three-Way Reconciliation</SectionLabel>

            <h2 className="section-heading mt-6">
              Verify every record.
              <span className="block text-blue-600">
                Catch every mismatch.
              </span>
            </h2>

            <p className="mt-6 text-base leading-8 text-slate-600">
              FinRecon compares three essential financial documents to
              ensure that what was ordered, received and invoiced is
              consistent.
            </p>

            <div className="mt-8 space-y-5">
              {[
                ["Purchase Order (PO)", "What the organization ordered."],
                ["Goods Receipt Note (GRN)", "What the organization received."],
                ["Vendor Invoice", "What the vendor is charging."],
              ].map(([title, description]) => (
                <div key={title} className="flex items-start gap-4">
                  <div className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                    <FileCheck2 size={19} />
                  </div>

                  <div>
                    <h3 className="font-semibold text-[#142744]">
                      {title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      {description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RECONCILIATION VISUAL */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-blue-950/5 sm:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-700">
                  Reconciliation Overview
                </p>

                <h3 className="mt-2 text-xl font-bold text-[#142744]">
                  Three-way matching
                </h3>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                <Workflow size={24} />
              </div>
            </div>

            <div className="mt-8 space-y-4">
              {[
                ["Purchase Order", "PO-2026-1042"],
                ["Goods Receipt Note", "GRN-2026-0871"],
                ["Vendor Invoice", "INV-2026-0284"],
              ].map(([title, id]) => (
                <div
                  key={title}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="shrink-0 text-blue-700" size={21} />

                    <div>
                      <p className="text-sm font-semibold text-[#142744]">
                        {title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">{id}</p>
                    </div>
                  </div>

                  <CheckCircle2 className="shrink-0 text-green-500" size={20} />
                </div>
              ))}
            </div>

            <div className="my-5 flex justify-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                <GitCompareArrows size={20} />
              </div>
            </div>

            <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
              <div className="flex items-center gap-3">
                <AlertTriangle className="text-blue-700" size={22} />

                <p className="font-bold text-blue-950">
                  Intelligent discrepancy review
                </p>
              </div>

              <p className="mt-3 text-sm leading-6 text-blue-900">
                Detected differences are highlighted for review, with
                financial impact and supporting document information.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BENEFITS */}
      <section id="features" className="section-padding bg-[var(--fr-section)]">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="mx-auto max-w-3xl text-center">
            <SectionLabel>Built for Financial Confidence</SectionLabel>

            <h2 className="section-heading mt-6">
              Better control over
              <span className="text-blue-600"> financial operations.</span>
            </h2>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            <div className="benefit-card">
              <CircleDollarSign size={29} className="text-blue-700" />

              <h3 className="mt-5 text-lg font-bold">
                Reduce Financial Risk
              </h3>

              <p className="mt-3 text-sm leading-7 text-[var(--fr-muted)]">
                Identify potential overpayments, billing differences and
                invoice inconsistencies before approval.
              </p>
            </div>

            <div className="benefit-card">
              <Database size={29} className="text-blue-700" />

              <h3 className="mt-5 text-lg font-bold">
                Centralized Information
              </h3>

              <p className="mt-3 text-sm leading-7 text-[var(--fr-muted)]">
                Bring important documents, reconciliation results and
                verification records into one workspace.
              </p>
            </div>

            <div className="benefit-card">
              <LockKeyhole size={29} className="text-blue-700" />

              <h3 className="mt-5 text-lg font-bold">
                Controlled Approvals
              </h3>

              <p className="mt-3 text-sm leading-7 text-[var(--fr-muted)]">
                Keep finance professionals involved in exception handling
                and final approval decisions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="bg-white px-5 py-20 sm:px-8 lg:px-10">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[30px] bg-[#142744] px-7 py-14 text-center text-white shadow-xl sm:px-12 sm:py-20">
          <div className="mx-auto max-w-3xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
              <ShieldCheck size={29} />
            </div>

            <h2 className="mt-7 text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
              Make every financial
              <span className="block text-blue-300">
                decision count.
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-blue-100">
              Bring intelligence, transparency and control to your
              financial reconciliation process with FinRecon.
            </p>

            <button
              onClick={openWorkspace}
              className="mt-9 inline-flex items-center gap-3 rounded-xl bg-white px-7 py-4 text-sm font-bold text-[#142744] transition hover:-translate-y-1 hover:bg-blue-50"
            >
              Get Started <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[var(--fr-border)] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-9 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-10">
          <div>
            <Logo />

            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">
              Intelligent invoice verification and financial reconciliation.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-slate-500">
            <a href="#home" className="nav-link">Home</a>
            <a href="#platform" className="nav-link">Platform</a>
            <a href="#workflow" className="nav-link">Workflow</a>
            <a href="#features" className="nav-link">Features</a>
          </div>

          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} FinRecon. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
