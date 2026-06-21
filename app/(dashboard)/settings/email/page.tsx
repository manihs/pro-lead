"use client";

import Header from "@/components/layout/header";
import EmailConfigManager from "@/components/settings/email-config";

export default function EmailSettingsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Email Configuration" />
      <div className="flex-1 p-4 sm:p-6 max-w-3xl">
        <EmailConfigManager />
      </div>
    </div>
  );
}
