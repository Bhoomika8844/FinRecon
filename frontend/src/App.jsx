
import { useState } from "react";

import Sidebar from "./components/Sidebar.jsx";
import Header from "./components/Header.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import Documents from "./pages/Documents.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import AIAssistant from "./pages/AIAssistant.jsx";

import {
  Vendors,
  Reconciliation,
  Exceptions,
  ReviewApproval,
  AuditTrail,
  SettingsPage,
} from "./pages/WorkspacePages.jsx";

export default function App() {
  const [isWorkspace, setIsWorkspace] = useState(false);
  const [activePage, setActivePage] = useState("Dashboard");

  function renderPage() {
    switch (activePage) {
      case "Dashboard":
        return <Dashboard />;

      case "Vendors":
        return <Vendors />;

      case "Documents":
        return <Documents onNavigate={setActivePage} />;

      case "Reconciliation":
        return <Reconciliation />;

      case "Exceptions":
        return <Exceptions />;

      case "Review & Approval":
        return <ReviewApproval />;

      case "Audit Trail":
        return <AuditTrail />;

      case "AI Assistant":
        return <AIAssistant />;

      case "Settings":
        return <SettingsPage />;

      default:
        return <Dashboard />;
    }
  }

  if (!isWorkspace) {
    return (
      <LandingPage
        onOpenWorkspace={() => {
          setActivePage("Dashboard");
          setIsWorkspace(true);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-[#F5F7FB]">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="min-w-0 flex-1">
        <Header activePage={activePage} />

        <div className="p-5 lg:p-8">
          <button
            onClick={() => setIsWorkspace(false)}
            className="mb-5 text-sm font-medium text-[#397C70] hover:text-[#285C52] hover:underline"
          >
            ← Back to FinRecon website
          </button>

          {renderPage()}
        </div>
      </main>
    </div>
  );
}
