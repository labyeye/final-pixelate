"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";
import { useMemo } from "react";
import { getInvoicePaymentSummary } from "@/lib/invoice-payments";
import { formatCurrencyWeb } from "@/lib/currency";

interface TrendsSectionProps {
  invoices: any[];
  clients: any[];
}

export function TrendsSection({ invoices, clients }: TrendsSectionProps) {
  const chartData = useMemo(() => {
    const months: {
      date: Date;
      name: string;
      fullName: string;
      revenue: number;
      newClients: number;
    }[] = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        date: d,
        name: d.toLocaleString("default", { month: "short" }),
        fullName: d.toLocaleString("default", {
          month: "long",
          year: "numeric",
        }),
        revenue: 0,
        newClients: 0,
      });
    }

    const addRevenue = (date: string | Date | undefined, amount: number) => {
      if (!date) return;
      const d = new Date(date);
      if (isNaN(d.getTime())) return;
      const month = months.find(
        (item) =>
          item.date.getMonth() === d.getMonth() &&
          item.date.getFullYear() === d.getFullYear(),
      );
      if (month) month.revenue += amount;
    };

    invoices.forEach((invoice) => {
      if (
        Array.isArray(invoice.paymentHistory) &&
        invoice.paymentHistory.length
      ) {
        invoice.paymentHistory.forEach((payment: any) => {
          addRevenue(payment.date, Number(payment.amount || 0));
        });
      } else {
        addRevenue(invoice.createdAt, getInvoicePaymentSummary(invoice).paid);
      }
    });

    clients.forEach((client) => {
      if (!client.createdAt) return;
      const d = new Date(client.createdAt);
      if (isNaN(d.getTime())) return;

      const monthIndex = months.findIndex(
        (m) =>
          m.date.getMonth() === d.getMonth() &&
          m.date.getFullYear() === d.getFullYear(),
      );

      if (monthIndex !== -1) {
        months[monthIndex].newClients += 1;
      }
    });

    return months;
  }, [invoices, clients]);

  const revenueMonths = chartData.filter((month) => month.revenue > 0).length;
  const clientMonths = chartData.filter((month) => month.newClients > 0).length;
  const revenueTotal = chartData.reduce(
    (total, month) => total + month.revenue,
    0,
  );
  const newClientsTotal = chartData.reduce(
    (total, month) => total + month.newClients,
    0,
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 my-8">
      <Card className="border-2 border-black">
        <CardHeader>
          <CardTitle className="text-xl tracking-tight">
            Revenue received
          </CardTitle>
          <CardDescription>
            Payments received over the last 6 months
          </CardDescription>
        </CardHeader>
        <CardContent>
          {revenueMonths >= 2 ? (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    opacity={0.3}
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) =>
                      formatCurrencyWeb(value, "summary")
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#fff",
                      borderRadius: "8px",
                      border: "2px solid #000",
                      boxShadow: "4px 4px 0px 0px rgba(0,0,0,1)",
                    }}
                    formatter={(value: number) => [
                      formatCurrencyWeb(value),
                      "Received",
                    ]}
                    labelFormatter={(label) =>
                      chartData.find((i) => i.name === label)?.fullName || label
                    }
                  />
                  <Bar
                    dataKey="revenue"
                    fill="#2563eb"
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                    animationDuration={2000}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-8">
              <p className="text-2xl tabular-nums">
                {formatCurrencyWeb(revenueTotal, "summary")}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {revenueTotal > 0
                  ? "Payments in fewer than two months; no trend chart shown."
                  : "No payments recorded in the last six months."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-2 border-black">
        <CardHeader>
          <CardTitle className="text-xl tracking-tight">
            New clients
          </CardTitle>
          <CardDescription>
            New clients acquired over the last 6 months
          </CardDescription>
        </CardHeader>
        <CardContent>
          {clientMonths >= 2 ? (
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    opacity={0.3}
                  />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                    dy={10}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: "transparent" }}
                    contentStyle={{
                      backgroundColor: "#fff",
                      borderRadius: "8px",
                      border: "2px solid #000",
                      boxShadow: "4px 4px 0px 0px rgba(0,0,0,1)",
                    }}
                    formatter={(value: number) => [value, "New Clients"]}
                    labelFormatter={(label) =>
                      chartData.find((i) => i.name === label)?.fullName || label
                    }
                  />
                  <Bar
                    dataKey="newClients"
                    fill="#FA731B"
                    radius={[4, 4, 0, 0]}
                    barSize={40}
                    animationDuration={2000}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-8">
              <p className="text-2xl tabular-nums">{newClientsTotal}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {newClientsTotal > 0
                  ? "New clients in fewer than two months; no trend chart shown."
                  : "No new clients recorded in the last six months."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
