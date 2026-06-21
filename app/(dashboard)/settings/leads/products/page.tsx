"use client";

import Header from "@/components/layout/header";
import SettingsCrud from "@/components/settings/settings-crud";

export default function ProductsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Products & Services" />
      <div className="flex-1 p-4 sm:p-6 max-w-3xl">
        <SettingsCrud
          apiPath="/api/settings/products"
          title="Products & Services"
          description="Associate leads with specific products or services your team offers"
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
            { key: "description", label: "Description", type: "textarea" },
          ]}
          defaultValues={{ name: "", description: "", isActive: true }}
        />
      </div>
    </div>
  );
}
