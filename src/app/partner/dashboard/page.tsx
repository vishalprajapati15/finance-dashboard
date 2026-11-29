"use client";

import { useEffect, useState } from "react";
import { FiList, FiDollarSign, FiUser, FiUserCheck, FiCreditCard, FiSmartphone } from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { paiseToRupeesDisplay } from "@/lib/utils";

interface PartnerDashboardData {
  today: { totalEntries: number; totalCollection: number; partnerShare: number; ownerShare: number; cashCollection: number; upiCollection: number };
  month: { totalEntries: number; totalCollection: number; partnerEarnings: number };
}

export default function PartnerDashboardPage() {
  const [data, setData] = useState<PartnerDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/partner")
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
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Here&apos;s how today and this month look for you.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Today</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard index={0} label="Total entries" value={String(data.today.totalEntries)} icon={FiList} accent="secondary" />
          <StatCard index={1} label="Total collection" value={paiseToRupeesDisplay(data.today.totalCollection)} icon={FiDollarSign} accent="primary" />
          <StatCard index={2} label="Your share" value={paiseToRupeesDisplay(data.today.partnerShare)} icon={FiUser} accent="success" />
          <StatCard index={3} label="Owner share" value={paiseToRupeesDisplay(data.today.ownerShare)} icon={FiUserCheck} accent="warning" />
          <StatCard index={4} label="Today's Cash" value={paiseToRupeesDisplay(data.today.cashCollection)} icon={FiCreditCard} accent="success" />
          <StatCard index={5} label="Today's UPI" value={paiseToRupeesDisplay(data.today.upiCollection)} icon={FiSmartphone} accent="primary" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>This month</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard index={0} label="Total entries" value={String(data.month.totalEntries)} icon={FiList} accent="secondary" />
          <StatCard index={1} label="Total collection" value={paiseToRupeesDisplay(data.month.totalCollection)} icon={FiDollarSign} accent="primary" />
          <StatCard index={2} label="Your earnings" value={paiseToRupeesDisplay(data.month.partnerEarnings)} icon={FiUser} accent="success" />
        </CardContent>
      </Card>
    </div>
  );
}
