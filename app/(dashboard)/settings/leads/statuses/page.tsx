"use client";

import Header from "@/components/layout/header";
import SettingsCrud from "@/components/settings/settings-crud";

export default function StatusesPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Lead Statuses" />
      <div className="flex-1 p-4 sm:p-6 max-w-3xl">
        <SettingsCrud
          apiPath="/api/settings/statuses"
          title="Statuses"
          description="Define stages in your lead pipeline"
          columns={[
            {
              key: "name",
              label: "Name",
              render: (row) => (
                <span className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: row.color as string }} />
                  {row.name as string}
                </span>
              ),
            },
            { key: "color", label: "Color", render: (row) => <code className="text-xs">{row.color as string}</code> },
            { key: "sortOrder", label: "Order" },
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
            { key: "color", label: "Color", type: "color" },
            { key: "sortOrder", label: "Sort Order", type: "number" },
          ]}
          defaultValues={{ name: "", color: "#6B7280", sortOrder: 0, isActive: true }}
        />
      </div>
    </div>
  );
}
