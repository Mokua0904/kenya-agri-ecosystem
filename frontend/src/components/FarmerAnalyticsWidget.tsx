// src/components/FarmerAnalyticsWidget.tsx
// Add this anywhere in FarmerDashboard.tsx:  <FarmerAnalyticsWidget />

import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { getFarmerAnalytics } from "../utils/api";
import type { FarmerAnalytics } from "../types";
import { BarChart3, AlertTriangle, Loader2 } from "lucide-react";

export default function FarmerAnalyticsWidget() {
  const { token } = useAuth();
  const [data, setData] = useState<FarmerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }
    getFarmerAnalytics(token)
      .then(setData)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-border p-6 flex items-center justify-center min-h-[200px]">
        <div className="flex flex-col items-center gap-3 text-muted">
          <Loader2 className="w-8 h-8 animate-spin text-terracotta" />
          <p className="text-sm font-medium">Loading analytics…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl border border-border p-6">
        <div className="bg-danger/5 border border-danger/20 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-danger shrink-0" />
          <p className="text-danger text-sm font-semibold">{error}</p>
        </div>
      </div>
    );
  }

  if (!data) return null;

  // ── derive display values ──────────────────────────────────────────
  // Note: Handling both total_sales (legacy) and total_sales (new types.ts)
  const totalSales = data.total_sales ?? 0;
  
  // Using the new types which has `revenue`, falling back to raw if needed
  const rawRevenue = data.revenue ?? (data as any).total_revenue;
  const totalRevenue = rawRevenue != null
    ? `KSh ${Number(rawRevenue).toLocaleString("en-KE")}`
    : "KSh 0";
    
  const lowStock = data.low_stock_alerts ?? [];

  return (
    <div className="bg-white rounded-2xl border border-border p-6 shadow-xs mb-8">
      <h3 className="font-heading text-lg font-bold text-black mb-5 flex items-center gap-2">
        <BarChart3 className="w-5 h-5 text-terracotta" /> Sales Analytics
      </h3>

      {/* KPI row */}
      <div className="flex flex-wrap gap-4 mb-5">
        <div className="flex-1 min-w-[140px] bg-offwhite border border-border rounded-xl p-4 flex flex-col gap-1 shadow-2xs">
          <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
            Total Sales
          </span>
          <span className="font-heading text-2xl font-bold text-black">
            {String(totalSales)}
          </span>
        </div>
        
        <div className="flex-1 min-w-[140px] bg-offwhite border border-border rounded-xl p-4 flex flex-col gap-1 shadow-2xs">
          <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
            Total Revenue
          </span>
          <span className="font-heading text-2xl font-bold text-sage">
            {totalRevenue}
          </span>
        </div>
        
        <div className="flex-1 min-w-[140px] bg-offwhite border border-border rounded-xl p-4 flex flex-col gap-1 shadow-2xs">
          <span className="text-[10px] font-bold text-muted uppercase tracking-wider">
            Low Stock Items
          </span>
          <span className={`font-heading text-2xl font-bold ${lowStock.length > 0 ? "text-danger" : "text-sage"}`}>
            {lowStock.length}
          </span>
        </div>
      </div>

      {/* Low stock alerts */}
      {lowStock.length > 0 && (
        <div className="bg-danger/5 border border-danger/20 rounded-xl p-4">
          <p className="text-xs font-bold text-danger mb-3 flex items-center gap-1.5 uppercase tracking-wide">
            <AlertTriangle className="w-4 h-4" /> Low Stock Alerts
          </p>
          <ul className="flex flex-col gap-2 m-0 p-0 list-none">
            {lowStock.map((item: any) => (
              <li key={item.product_id} className="flex justify-between items-center text-sm">
                <span className="text-dark font-medium">{item.name || item.product_name || `Product #${item.product_id}`}</span>
                <span className="bg-danger text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {item.stock} left
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Raw fallback if API returns unexpected shape */}
      {!data.total_sales && !data.revenue && (data as any).raw && (
        <pre className="bg-offwhite border border-border rounded-xl p-3 text-xs text-muted overflow-x-auto mt-4">
          {String((data as any).raw)}
        </pre>
      )}
    </div>
  );
}