"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import Papa from "papaparse";
import { Upload, FileText, Download, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type UploadResult = {
  inserted: number;
  errors: { row: number; error: string }[];
  total: number;
};

const TEMPLATE_CSV =
  "firstName,lastName,email,phone,company,source,status\nJohn,Doe,john@example.com,9876543210,Acme Corp,Google,New\n";

export default function BulkUpload() {
  const [rows, setRows] = useState<unknown[]>([]);
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState<UploadResult | null>(null);
  const [uploading, setUploading] = useState(false);
  const [parseError, setParseError] = useState("");

  const onDrop = useCallback((files: File[]) => {
    const file = files[0];
    if (!file) return;
    setFileName(file.name);
    setResult(null);
    setParseError("");

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (res) => {
        if (res.errors.length) {
          setParseError("CSV parse error: " + res.errors[0].message);
          return;
        }
        setRows(res.data);
      },
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "text/csv": [".csv"] },
    multiple: false,
  });

  function downloadTemplate() {
    const blob = new Blob([TEMPLATE_CSV], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leads-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleUpload() {
    if (rows.length === 0) return;
    setUploading(true);
    const res = await fetch("/api/leads/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    });
    const data: UploadResult = await res.json();
    setResult(data);
    setUploading(false);
  }

  return (
    <div className="space-y-6">
      <Link href="/leads" className="text-sm text-gray-500 hover:text-gray-700">← Back to Leads</Link>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Upload CSV</h2>
          <button
            onClick={downloadTemplate}
            className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
          >
            <Download className="w-4 h-4" /> Download Template
          </button>
        </div>

        <div
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors",
            isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400"
          )}
        >
          <input {...getInputProps()} />
          <Upload className="w-8 h-8 mx-auto text-gray-400 mb-3" />
          <p className="text-sm font-medium text-gray-700">
            {isDragActive ? "Drop the CSV here…" : "Drag & drop a CSV, or click to select"}
          </p>
          <p className="text-xs text-gray-400 mt-1">Only .csv files are supported</p>
        </div>

        {parseError && (
          <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 px-4 py-3 rounded-lg">
            <AlertCircle className="w-4 h-4 shrink-0" /> {parseError}
          </div>
        )}

        {rows.length > 0 && !result && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <FileText className="w-4 h-4 text-blue-500" />
              <span className="font-medium">{fileName}</span>
              <span className="text-gray-400">— {rows.length} row{rows.length !== 1 ? "s" : ""} ready</span>
            </div>

            <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-gray-50">
                  <tr>
                    {Object.keys(rows[0] as object).map((col) => (
                      <th key={col} className="px-3 py-2 text-left font-medium text-gray-600">{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {(rows as Record<string, string>[]).slice(0, 10).map((row, i) => (
                    <tr key={i}>
                      {Object.values(row).map((val, j) => (
                        <td key={j} className="px-3 py-2 text-gray-700">{val}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length > 10 && (
                <p className="text-xs text-gray-400 text-center py-2">… and {rows.length - 10} more rows</p>
              )}
            </div>

            <button
              onClick={handleUpload}
              disabled={uploading}
              className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              <Upload className="w-4 h-4" />
              {uploading ? "Uploading…" : `Upload ${rows.length} Leads`}
            </button>
          </div>
        )}

        {result && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-green-50 rounded-lg p-4 text-center">
                <CheckCircle className="w-5 h-5 text-green-600 mx-auto mb-1" />
                <div className="text-2xl font-bold text-green-700">{result.inserted}</div>
                <div className="text-xs text-green-600">Imported</div>
              </div>
              <div className="bg-red-50 rounded-lg p-4 text-center">
                <XCircle className="w-5 h-5 text-red-500 mx-auto mb-1" />
                <div className="text-2xl font-bold text-red-600">{result.errors.length}</div>
                <div className="text-xs text-red-500">Errors</div>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <FileText className="w-5 h-5 text-gray-500 mx-auto mb-1" />
                <div className="text-2xl font-bold text-gray-700">{result.total}</div>
                <div className="text-xs text-gray-500">Total Rows</div>
              </div>
            </div>

            {result.errors.length > 0 && (
              <div className="border border-red-200 rounded-lg overflow-hidden">
                <div className="bg-red-50 px-4 py-2 text-sm font-medium text-red-700">Row Errors</div>
                <div className="max-h-40 overflow-y-auto divide-y divide-red-100">
                  {result.errors.map((e) => (
                    <div key={e.row} className="px-4 py-2 text-sm text-red-600">
                      Row {e.row}: {e.error}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <Link href="/leads" className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                View Leads
              </Link>
              <button
                onClick={() => { setRows([]); setResult(null); setFileName(""); }}
                className="px-5 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                Upload More
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="bg-blue-50 rounded-xl border border-blue-100 p-4 text-sm text-blue-800">
        <strong>CSV Format:</strong> Required columns are <code>firstName</code> and <code>lastName</code>. Optional: <code>email</code>, <code>phone</code>, <code>company</code>, <code>source</code> (must match an existing source name), <code>status</code> (must match an existing status name).
      </div>
    </div>
  );
}
