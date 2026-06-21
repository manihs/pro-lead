"use client";

import Header from "@/components/layout/header";
import SettingsCrud from "@/components/settings/settings-crud";

const INTERACTION_LABELS: Record<string, string> = {
  NOTE: "Note Added",
  CALL: "Call Logged",
  EMAIL: "Email Sent",
  MEETING: "Meeting Held",
  FORM_SUBMISSION: "Form Submission",
  STATUS_CHANGE: "Status Changed",
};

export default function ScoringPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Scoring Rules" />
      <div className="flex-1 p-4 sm:p-6 max-w-3xl space-y-4">
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-800">
          Points are added to a lead&apos;s score each time a matching interaction is logged. Negative points are allowed (penalize certain events).
        </div>
        <SettingsCrud
          apiPath="/api/settings/scoring"
          title="Scoring Rules"
          description="Define how many points each interaction type is worth"
          columns={[
            {
              key: "interactionType",
              label: "Interaction",
              render: (row) => INTERACTION_LABELS[row.interactionType as string] ?? row.interactionType as string,
            },
            {
              key: "points",
              label: "Points",
              render: (row) => (
                <span className={`font-bold ${(row.points as number) >= 0 ? "text-green-600" : "text-red-600"}`}>
                  {(row.points as number) >= 0 ? "+" : ""}{row.points as number}
                </span>
              ),
            },
            { key: "description", label: "Description" },
          ]}
          fields={[
            { key: "interactionType", label: "Interaction Type", required: true },
            { key: "points", label: "Points", type: "number", required: true },
            { key: "description", label: "Description" },
          ]}
          defaultValues={{ interactionType: "NOTE", points: 5, description: "", isActive: true }}
        />
      </div>
    </div>
  );
}
