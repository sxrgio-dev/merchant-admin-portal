import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { createRoot } from "react-dom/client";
import { Info, AlertTriangle, XCircle, RotateCw, Ticket, Printer, Eye } from "lucide-react";

//==============================================================================
// 1. TYPE DEFINITIONS
//==============================================================================
type ServiceType = "electricity" | "water" | string;

type ReprintApiResponse = {
  success: boolean;
  message: string;
  vendorTransactionId: string;
  tokens: {
    number: string;
    units?: number;
  }[];
  amount: number;
  serviceType: ServiceType;
  meterNumber?: string;
  clientMsisdn?: string;
  originalGeneratedAt?: string;
  reprintedAt?: string;
};

//==============================================================================
// 2. UTILITY & FORMATTING FUNCTIONS
//==============================================================================
const getServiceDetails = (serviceType: ServiceType | undefined) => {
  const type = (serviceType || "").toLowerCase();
  if (type === "water") {
    return { name: "Water", unit: "kl" };
  }
  if (type === "electricity") {
    return { name: "Electricity", unit: "kWh" };
  }
  // Fallback for any other or unknown service types
  return { name: "Utility", unit: "units" };
};

function formatToken(raw?: string): string {
  if (!raw) return "—";
  return raw.replace(/\s+/g, " ").trim();
}

function formatNad(value: number | string | undefined): string {
  return new Intl.NumberFormat("en-NA", { style: "currency", currency: "NAD" }).format(Number(value ?? 0));
}

function formatDateTime(dateString?: string): string {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function preparePrintWindow(title: string): Window | null {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Could not open a new window. Please disable your pop-up blocker.");
    return null;
  }

  printWindow.document.title = title;
  const printStyles = `@media print { @page { size: 80mm auto; margin: 0; } html, body { margin: 0; padding: 0; background: #fff; } }`;
  const styleSheet = printWindow.document.createElement("style");
  styleSheet.textContent = printStyles;
  printWindow.document.head.appendChild(styleSheet);

  Array.from(document.styleSheets).forEach((sheet) => {
    try {
      const cssRules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join("");
      const style = printWindow.document.createElement("style");
      style.appendChild(printWindow.document.createTextNode(cssRules));
      printWindow.document.head.appendChild(style);
    } catch (e) {
      console.warn("Could not copy stylesheet:", e);
    }
  });

  return printWindow;
}

function printComponent(component: React.ReactElement, documentTitle = "Print") {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("Could not open print window. Please disable your pop-up blocker.");
    return;
  }
  const printStyles = ` @media print { @page { size: 80mm auto; margin: 0; } html, body { margin: 0; padding: 0; background: #fff; } } `;
  const styleSheet = printWindow.document.createElement("style");
  styleSheet.textContent = printStyles;
  printWindow.document.head.appendChild(styleSheet);
  Array.from(document.styleSheets).forEach((sheet) => {
    try {
      const cssRules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join("");
      const style = printWindow.document.createElement("style");
      style.appendChild(printWindow.document.createTextNode(cssRules));
      printWindow.document.head.appendChild(style);
    } catch (e) {
      console.warn("Could not copy stylesheet:", e);
    }
  });

  const container = printWindow.document.createElement("div");
  container.style.display = "flex";
  container.style.justifyContent = "center";
  container.style.minHeight = "100vh";
  printWindow.document.body.appendChild(container);
  printWindow.document.title = documentTitle;
  const root = createRoot(container);
  root.render(<React.StrictMode>{component}</React.StrictMode>);
  setTimeout(() => {
    printWindow.print();
    printWindow.close();
  }, 250);
}

function showPreviewComponent(component: React.ReactElement, documentTitle = "Print Preview") {
  const previewWindow = preparePrintWindow(documentTitle);
  if (!previewWindow) return;

  const container = previewWindow.document.createElement("div");
  previewWindow.document.body.style.background = "#f3f4f6";
  container.style.display = "flex";
  container.style.justifyContent = "center";
  container.style.padding = "2rem";
  previewWindow.document.body.appendChild(container);

  const root = createRoot(container);
  root.render(<React.StrictMode>{component}</React.StrictMode>);
}

//==============================================================================
// 3. UI SUB-COMPONENTS
//==============================================================================
function PrintableReceipt({ data }: { data: ReprintApiResponse }) {
  const service = getServiceDetails(data.serviceType);
  return (
    <div style={{ width: "80mm", padding: "16px", fontFamily: "sans-serif", color: "#1f2937", background: "#fff" }}>
      <header className="text-center">
        <h1 className="text-xl font-bold">Merchant Portal</h1>
        <p className="text-xs text-gray-600">123 Independence Ave, Windhoek</p>
      </header>
      <hr className="my-4 border-t border-dashed border-gray-300" />
      <section className="space-y-1 text-sm">
        <h2 className="mb-2 text-center font-bold">{service.name.toUpperCase()} TOKEN REPRINT</h2>
        <div className="flex justify-between">
          <span className="text-gray-600">Printed On:</span>
          <span>{new Date().toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Original Tx:</span>
          <span>{formatDateTime(data.originalGeneratedAt)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Vendor Tx ID:</span>
          <span>{data.vendorTransactionId}</span>
        </div>
      </section>
      <hr className="my-4 border-t border-dashed border-gray-300" />
      <section className="space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-600">Customer MSISDN:</span>
          <span>{data.clientMsisdn || "—"}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Meter Number:</span>
          <span>{data.meterNumber || "—"}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Total Amount:</span>
          <span className="font-bold">{formatNad(data.amount)}</span>
        </div>
      </section>
      <hr className="my-4 border-t border-dashed border-gray-300" />
      <section>
        <h3 className="text-center font-bold">VENDING TOKEN(S)</h3>
        {data.tokens.map((token, index) => (
          <div key={index} className="my-3 rounded-md border border-dashed border-gray-400 bg-gray-50 p-3 text-center">
            <p className="text-xs text-gray-500">Token {index + 1}</p>
            <p className="font-mono text-2xl font-bold tracking-wider">{formatToken(token.number)}</p>
            {token.units && (
              <p className="text-xs text-gray-500">
                Units: {token.units.toFixed(2)} {service.unit}
              </p>
            )}
          </div>
        ))}
      </section>
      <hr className="my-4 border-t border-dashed border-gray-300" />
      <footer className="text-center text-xs text-gray-600">
        <p>Thank you for your purchase!</p>
        <p>Support: +264 123 4567</p>
      </footer>
    </div>
  );
}

function Banner({ kind = "info", children }: { kind?: "info" | "warn" | "error" | "success"; children: React.ReactNode }) {
  const config = {
    info: { icon: <Info size={20} />, classes: "bg-blue-50 text-blue-800 border-blue-200" },
    warn: { icon: <AlertTriangle size={20} />, classes: "bg-yellow-50 text-yellow-800 border-yellow-200" },
    error: { icon: <XCircle size={20} />, classes: "bg-red-50 text-red-800 border-red-200" },
    success: { icon: <Info size={20} />, classes: "bg-green-50 text-green-800 border-green-200" },
  };
  const { icon, classes } = config[kind];
  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 text-sm ${classes}`}>
      <span className="mt-0.5 flex-shrink-0">{icon}</span>
      <div>{children}</div>
    </div>
  );
}

function ReprintPreview({ data }: { data: ReprintApiResponse }) {
  const service = getServiceDetails(data.serviceType);
  const DetailPill = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div>
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className="font-semibold text-gray-800">{value}</p>
    </div>
  );

  return (
    <div className="mt-6 rounded-lg border border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-6 py-4">
        <h3 className="text-lg font-semibold text-gray-800">Transaction Details</h3>
        <p className="mt-1 text-sm text-gray-500">Preview of vendor transaction: {data.vendorTransactionId}</p>
      </div>
      <div className="p-6">
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 text-sm">
          <DetailPill label="Amount" value={formatNad(data.amount)} />
          <DetailPill label="Service" value={service.name} />
          <DetailPill label="Meter Number" value={data.meterNumber ?? "—"} />
          <DetailPill label="Client MSISDN" value={data.clientMsisdn ?? "—"} />
          <DetailPill label="Original Date" value={formatDateTime(data.originalGeneratedAt)} />
          <DetailPill label="Reprinted At" value={formatDateTime(data.reprintedAt)} />
        </div>
        <div className="mt-6">
          <h4 className="mb-3 text-sm font-semibold text-gray-700">Tokens</h4>
          <div className="space-y-3">
            {data.tokens.length > 0 ? (
              data.tokens.map((token, i) => (
                <div key={i} className="flex items-center gap-4 rounded-md border border-dashed border-gray-300 bg-gray-50 p-4">
                  <Ticket className="h-6 w-6 text-gray-400" />
                  <div>
                    <p className="font-mono text-lg font-bold tracking-wider text-gray-800">{formatToken(token.number)}</p>
                    {typeof token.units === "number" && (
                      <p className="text-xs text-gray-500">
                        Units: {token.units.toFixed(2)} {service.unit}
                      </p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">No tokens were found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

//==============================================================================
// 4. MAIN PAGE COMPONENT
//==============================================================================
export default function TokenReprintPage() {
  const [params] = useSearchParams();
  const [vendorTx, setVendorTx] = useState(params.get("vendorTx") || "");
  const [msisdn, setMsisdn] = useState(params.get("msisdn") || "");
  const [meterNumber, setMeterNumber] = useState(params.get("meter") || "");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ReprintApiResponse | null>(null);

  const canSubmit = vendorTx.trim().length > 0 && msisdn.trim().length > 0 && meterNumber.trim().length > 0;

  const handleFetchToken = useCallback(async (vTx: string, msisdnParam: string, meterParam: string) => {
    if (!vTx.trim() || !msisdnParam.trim() || !meterParam.trim()) return;

    setData(null);
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch(`/api/vending/token-reprint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vendorTransactionId: vTx.trim(),
          clientMsisdn: msisdnParam.trim(),
          meterNumber: meterParam.trim(),
        }),
      });

      const result = await response.json() as ReprintApiResponse;

      if (!response.ok || !result.success) {
        throw new Error(result.message || `Request failed with status ${response.status}`);
      }

      // **FIX**: Create a complete data object by merging the request parameters
      // with the API response. This ensures that MSISDN and Meter Number
      // are always present in the final data object used for display.
      const completeData: ReprintApiResponse = {
        ...result,
        clientMsisdn: result.clientMsisdn || msisdnParam, // Use response value, fallback to request value
        meterNumber: result.meterNumber || meterParam,   // Use response value, fallback to request value
      };
      
      setData(completeData);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Effect to fetch data on initial load if params exist in URL
  useEffect(() => {
    const initialVendorTx = params.get("vendorTx");
    const initialMsisdn = params.get("msisdn");
    const initialMeter = params.get("meter");
    if (initialVendorTx && initialMsisdn && initialMeter) {
      handleFetchToken(initialVendorTx, initialMsisdn, initialMeter);
    }
  }, [params, handleFetchToken]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleFetchToken(vendorTx, msisdn, meterNumber);
  };

  const serviceName = data ? getServiceDetails(data.serviceType).name : "Token";

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Reprint {serviceName}</h1>
          <p className="mt-2 text-sm text-gray-600">Find and print a previously issued electricity or water token receipt.</p>
        </header>

        <form onSubmit={handleSubmit}>
          <main className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm space-y-4">
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label htmlFor="vendorTx" className="mb-1 block text-sm font-medium text-gray-600">
                  Vendor Transaction ID
                </label>
                <input id="vendorTx" type="text" className="w-full rounded-md border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" placeholder="Transaction ID from provider" value={vendorTx} onChange={(e) => setVendorTx(e.target.value)} disabled={isLoading || !!data} />
              </div>
              <div>
                <label htmlFor="msisdn" className="mb-1 block text-sm font-medium text-gray-600">
                  Client MSISDN
                </label>
                <input id="msisdn" type="text" className="w-full rounded-md border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" placeholder="e.g., 264812345678" value={msisdn} onChange={(e) => setMsisdn(e.target.value)} disabled={isLoading || !!data} />
              </div>
              <div>
                <label htmlFor="meterNumber" className="mb-1 block text-sm font-medium text-gray-600">
                  Meter Number
                </label>
                <input id="meterNumber" type="text" className="w-full rounded-md border-gray-300 px-3 py-2 shadow-sm focus:border-indigo-500 focus:ring-indigo-500" placeholder="e.g., 14123456789" value={meterNumber} onChange={(e) => setMeterNumber(e.target.value)} disabled={isLoading || !!data} />
              </div>
            </div>

            {!data && (
              <button type="submit" disabled={!canSubmit || isLoading} className="flex w-full items-center justify-center rounded-md bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50">
                {isLoading && <RotateCw className="mr-2 h-4 w-4 animate-spin" />}
                {isLoading ? "Searching..." : "Find Transaction"}
              </button>
            )}

            {data && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button type="button" onClick={() => showPreviewComponent(<PrintableReceipt data={data} />)} className="flex w-full items-center justify-center rounded-md bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 border border-gray-300 shadow-sm transition-colors hover:bg-gray-50">
                  <Eye className="mr-2 h-4 w-4" />
                  Print Preview
                </button>
                <button type="button" onClick={() => printComponent(<PrintableReceipt data={data} />)} className="flex w-full items-center justify-center rounded-md bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-gray-800">
                  <Printer className="mr-2 h-4 w-4" />
                  Print
                </button>
              </div>
            )}
          </main>
        </form>

        <div className="mt-6 space-y-4">
          {error && (
            <Banner kind="error">
              <strong>Reprint Failed:</strong> {error}
            </Banner>
          )}
          {data && data.success && (
            <>
              <Banner kind="success">
                <strong>Success!</strong> Transaction found. You can now preview or print the receipt.
              </Banner>
              <ReprintPreview data={data} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

