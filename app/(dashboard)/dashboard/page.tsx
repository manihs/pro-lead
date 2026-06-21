"use client";

import Header from "@/components/layout/header";
import FollowUpDashboard from "@/components/followups/followup-dashboard";

export default function DashboardPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Dashboard" />
      <div className="flex-1 p-4 sm:p-6">
        <FollowUpDashboard />
      </div>
    </div>
  );
}
