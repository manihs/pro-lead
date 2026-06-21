"use client";

import Header from "@/components/layout/header";
import SettingsCrud from "@/components/settings/settings-crud";

export default function LabelsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Lead Labels" />
      <div className="flex-1 p-4 sm:p-6 max-w-3xl">
        <SettingsCrud
          apiPath="/api/settings/labels"
          title="Labels"
          description="Tag leads by urgency or priority (Hot, Warm, Cold)"
          columns={[
            {
              key: "name",
              label: "Label",
              render: (row) => (
                <span
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
                  style={{ backgroundColor: (row.color as string) + "20", color: row.color as string }}
                >
                  {row.name as string}
                </span>
              ),
            },
            { key: "color", label: "Color", render: (row) => <code className="text-xs">{row.color as string}</code> },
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
          ]}
          defaultValues={{ name: "", color: "#EF4444", isActive: true }}
        />
      </div>
    </div>
  );
}
