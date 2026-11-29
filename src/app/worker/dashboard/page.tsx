"use client";

import { useEffect, useState } from "react";
import { FiList, FiDollarSign, FiCreditCard, FiSmartphone } from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Skeleton } from "@/components/ui/skeleton";
import { paiseToRupeesDisplay } from "@/lib/utils";

export default function WorkerDashboardPage() {
  const [data, setData] = useState<{ today: { totalEntries: number; totalCollection: number; cashCollection: number; upiCollection: number } } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/worker")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Failed to load dashboard.");
        return j;
      })
      .then(setData)
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Failed to load dashboard.";
        setError(msg);
        toast.error(msg);
      });
  }, []);

  if (error) {
    return <p className="py-12 text-center text-sm text-danger">{error}</p>;
  }

  if (!data) {
    return (
      <div className="grid grid-cols-2 gap-4">
        <Skeleton className="h-24" /><Skeleton className="h-24" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Here&apos;s today&apos;s summary of your work.</p>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <StatCard index={0} label="Today's entries" value={String(data.today.totalEntries)} icon={FiList} accent="secondary" />
        <StatCard index={1} label="Today's collection" value={paiseToRupeesDisplay(data.today.totalCollection)} icon={FiDollarSign} accent="primary" />
        <StatCard index={2} label="Today's Cash" value={paiseToRupeesDisplay(data.today.cashCollection)} icon={FiCreditCard} accent="success" />
        <StatCard index={3} label="Today's UPI" value={paiseToRupeesDisplay(data.today.upiCollection)} icon={FiSmartphone} accent="primary" />
      </div>
    </div>
  );
}
