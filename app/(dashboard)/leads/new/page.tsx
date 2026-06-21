import Header from "@/components/layout/header";
import LeadForm from "@/components/leads/lead-form";

export default function NewLeadPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Add Lead" />
      <div className="flex-1 p-4 sm:p-6 max-w-3xl">
        <LeadForm />
      </div>
    </div>
  );
}
