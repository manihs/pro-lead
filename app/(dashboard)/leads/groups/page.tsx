import Header from "@/components/layout/header";
import GroupsList from "@/components/leads/groups-list";

export default function GroupsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Lead Groups" />
      <div className="flex-1 p-4 sm:p-6">
        <GroupsList />
      </div>
    </div>
  );
}
