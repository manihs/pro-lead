import Header from "@/components/layout/header";
import LeadsTable from "@/components/leads/leads-table";

export default function LeadsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Leads" />
      <div className="flex-1 p-4 sm:p-6">
        <LeadsTable />
      </div>
    </div>
  );
}
