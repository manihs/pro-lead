import Header from "@/components/layout/header";
import LeadDetail from "@/components/leads/lead-detail";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="flex flex-col h-full">
      <Header title="Lead Detail" />
      <div className="flex-1 p-4 sm:p-6">
        <LeadDetail leadId={id} />
      </div>
    </div>
  );
}
