"use client";

import Header from "@/components/layout/header";
import SettingsCrud from "@/components/settings/settings-crud";

export default function SourcesPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Lead Sources" />
      <div className="flex-1 p-4 sm:p-6 max-w-3xl">
        <SettingsCrud
          apiPath="/api/settings/sources"
          title="Sources"
          description="Define where your leads come from (Google, Facebook, Campaign, etc.)"
          columns={[
            { key: "name", label: "Name" },
            { key: "description", label: "Description" },
            {
              key: "isActive",
              label: "Status",
              render: (row) => (
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${row.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                  {row.isActive ? "Active" : "Inactive"}
                </span>
              ),
            },
          ]}
          fields={[
            { key: "name", label: "Name", required: true },
            { key: "description", label: "Description" },
          ]}
          defaultValues={{ name: "", description: "", isActive: true }}
        />
      </div>
    </div>
  );
}
