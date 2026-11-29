"use client";
import { useEffect, useState } from "react";
import { FiDollarSign, FiList, FiUser, FiUsers, FiBriefcase, FiUserCheck, FiCreditCard, FiSmartphone } from "react-icons/fi";
import { toast } from "sonner";
import { StatCard } from "@/components/shared/stat-card";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CollectionLineChart } from "@/components/charts/collection-line-chart";
import { RevenueBarChart } from "@/components/charts/revenue-bar-chart";
import { paiseToRupeesDisplay } from "@/lib/utils";
import { formatDateTimeIST } from "@/lib/date-utils";

interface RecentEntry {
  _id: string;
  createdBy?: { name?: string } | null;
  createdByRole: string;
  serviceName: string;
  amount: number;
  serviceTypeSnapshot: string;
  createdAt: string;
}

interface OwnerDashboardData {
  today: { totalCollection: number; totalEntries: number; ownerCollection: number; partnerCollection: number; cashCollection: number; upiCollection: number };
  totalPartners: number;
  totalWorkers: number;
  dailyCollection: { date: string; total: number }[];
  serviceWise: { service: string; total: number }[];
  partnerWise: { partner: string; total: number; entries: number }[];
  recentEntries: RecentEntry[];
}

export default function OwnerDashboardPage() {
  const [data, setData] = useState<OwnerDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dashboard/owner")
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
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Dashboard overview</h1>
        <p className="text-sm text-muted-foreground">A live snapshot of today&apos;s shop performance.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        <StatCard index={0} label="Today's Collection" value={paiseToRupeesDisplay(data.today.totalCollection)} icon={FiDollarSign} accent="primary" />
        <StatCard index={1} label="Today's Entries" value={String(data.today.totalEntries)} icon={FiList} accent="secondary" />
        <StatCard index={2} label="Owner Collection" value={paiseToRupeesDisplay(data.today.ownerCollection)} icon={FiUserCheck} accent="success" />
        <StatCard index={3} label="Partner Collection" value={paiseToRupeesDisplay(data.today.partnerCollection)} icon={FiUser} accent="warning" />
        <StatCard index={4} label="Total Partners" value={String(data.totalPartners)} icon={FiBriefcase} accent="primary" />
        <StatCard index={5} label="Total Workers" value={String(data.totalWorkers)} icon={FiUsers} accent="secondary" />
        <StatCard index={6} label="Today's Cash" value={paiseToRupeesDisplay(data.today.cashCollection)} icon={FiCreditCard} accent="success" />
        <StatCard index={7} label="Today's UPI" value={paiseToRupeesDisplay(data.today.upiCollection)} icon={FiSmartphone} accent="primary" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Daily collection (last 7 days)</CardTitle></CardHeader>
          <CardContent><CollectionLineChart data={data.dailyCollection} /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Service-wise revenue (this month)</CardTitle></CardHeader>
          <CardContent>
            <RevenueBarChart data={data.serviceWise.map((s) => ({ label: s.service, total: s.total }))} color="#06B6D4" />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Partner-wise performance (this month)</CardTitle></CardHeader>
          <CardContent>
            {data.partnerWise.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No partner entries yet this month.</p>
            ) : (
              <RevenueBarChart data={data.partnerWise.map((p) => ({ label: p.partner, total: p.total }))} color="#6366F1" />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent entries</CardTitle></CardHeader>
        <CardContent>
          {data.recentEntries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No entries yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>When</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentEntries.map((e) => (
                  <TableRow key={e._id}>
                    <TableCell>
                      {e.createdBy?.name ?? "—"}{" "}
                      <Badge variant="outline" className="ml-1 capitalize">{e.createdByRole}</Badge>
                    </TableCell>
                    <TableCell>{e.serviceName}</TableCell>
                    <TableCell>{paiseToRupeesDisplay(e.amount)}</TableCell>
                    <TableCell>
                      <Badge variant={e.serviceTypeSnapshot === "shared" ? "success" : "secondary"}>
                        {e.serviceTypeSnapshot}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTimeIST(e.createdAt)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
