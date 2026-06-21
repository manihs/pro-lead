import Header from "@/components/layout/header";
import GroupDetail from "@/components/leads/group-detail";

export default async function GroupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="flex flex-col h-full">
      <Header title="Group Detail" />
      <div className="flex-1 p-4 sm:p-6">
        <GroupDetail groupId={id} />
      </div>
    </div>
  );
}
