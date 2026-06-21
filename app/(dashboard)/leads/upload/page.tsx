import Header from "@/components/layout/header";
import BulkUpload from "@/components/leads/bulk-upload";

export default function UploadPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Bulk Upload Leads" />
      <div className="flex-1 p-4 sm:p-6 max-w-3xl">
        <BulkUpload />
      </div>
    </div>
  );
}
