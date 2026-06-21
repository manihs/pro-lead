"use client";

import Header from "@/components/layout/header";
import NotificationSettings from "@/components/settings/notification-settings";

export default function NotificationsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Notification Settings" />
      <div className="flex-1 p-4 sm:p-6 max-w-2xl">
        <NotificationSettings />
      </div>
    </div>
  );
}
