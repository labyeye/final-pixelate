import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { clientsAPI, expensesAPI, invoicesAPI, projectsAPI, teamAPI } from '../../api';
import { LoadingSpinner, SectionHeader, StatCard } from '../../components/common';
import { ErrorState } from '../../components/ui';
import { Bars, Columns } from '../../components/ui/charts';
import { useAuth } from '../../context/AuthContext';
import { Colors } from '../../theme';
import {
  asList,
  invoiceDue,
  invoicePaid,
  invoiceTotal,
  money,
  normStatus,
  shortMoney,
  titleCase,
} from '../../utils';

const live = (i: any) => !/^cancel/.test(normStatus(i.status));
const add = (m: Record<string, number>, k: string, v: number) => {
  m[k] = (m[k] || 0) + v;
};
const top = (m: Record<string, number>, n = 6): [string, number][] =>
  Object.entries(m)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n);
const lastMonths = Array.from({ length: 6 }, (_, i) => i - 5);
const sameMonth = (d: any, offset: number) => {
  const now = new Date();
  const m = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const x = new Date(d);
  return x.getFullYear() === m.getFullYear() && x.getMonth() === m.getMonth();
};
const monthName = (offset: number) => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + offset, 1).toLocaleDateString('en-IN', { month: 'short' });
};

const useAll = (key: string, fn: () => Promise<any>, enabled = true) =>
  useQuery({ queryKey: [key], queryFn: () => fn().then(r => r.data), enabled });

const AnalyticsScreen = () => {
  const { isAdmin } = useAuth();
  const projects = useAll('projects', projectsAPI.getAll);
  const clients = useAll('clients', clientsAPI.getAll);
  const invoices = useAll('invoices', invoicesAPI.getAll, isAdmin);
  const expenses = useAll('expenses', expensesAPI.getAll, isAdmin);
  const team = useAll('team', teamAPI.getAll, isAdmin);
  if (projects.isLoading) return <LoadingSpinner />;
  if (projects.error && !projects.data)
    return <ErrorState error={projects.error} onRetry={projects.refetch} />;

  const bills = asList(invoices.data).filter(live);
  const spent = asList(expenses.data).filter(e => !e.status || e.status === 'paid');
  const sum = (xs: any[], f: (x: any) => number) => xs.reduce((n, x) => n + f(x), 0);
  const cost = (e: any) => Number(e.amount || 0);
  const payments = bills.flatMap(i => asList(i.paymentHistory));

  const byStatus: Record<string, number> = {};
  asList(projects.data).forEach(p => add(byStatus, titleCase(normStatus(p.status || 'backlog')), 1));
  const byClient: Record<string, number> = {};
  bills.forEach(i => {
    const name =
      asList(clients.data).find(c => String(c._id ?? c.id) === String(i.clientId))?.name ||
      i.clientName ||
      'Not set';
    add(byClient, name, invoiceTotal(i));
  });
  const byCategory: Record<string, number> = {};
  spent.forEach(e => add(byCategory, titleCase(e.category || 'other'), cost(e)));
  const byPerson: Record<string, number> = {};
  asList(projects.data).forEach(p =>
    asList(p.assignees).forEach(a => {
      const who = asList(team.data).find(m => String(m._id ?? m.id) === String(a?.id));
      if (who && Number(a.payout)) add(byPerson, who.name, Number(a.payout));
    }),
  );

  const all = [projects, clients, ...(isAdmin ? [invoices, expenses, team] : [])];
  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      refreshControl={
        <RefreshControl refreshing={all.some(q => q.isRefetching)} onRefresh={() => all.forEach(q => q.refetch())} />
      }
    >
      <View style={s.grid}>
        <StatCard label="Clients" value={asList(clients.data).length} />
        <StatCard label="Projects" value={asList(projects.data).length} />
        {isAdmin && (
          <>
            <StatCard label="Billed" value={shortMoney(sum(bills, invoiceTotal))} sub={`${bills.length} invoices`} />
            <StatCard label="Received" value={shortMoney(sum(bills, invoicePaid))} accent={Colors.success} />
            <StatCard label="Still due" value={shortMoney(sum(bills, invoiceDue))} accent={Colors.warning} />
            <StatCard label="Spent" value={shortMoney(sum(spent, cost))} accent={Colors.destructive} />
          </>
        )}
      </View>
      {isAdmin && (
        <>
          <SectionHeader title="Last six months" />
          <Columns
            title="Received"
            format={shortMoney}
            color={Colors.success}
            data={lastMonths.map(m => [
              monthName(m),
              sum(payments.filter(p => sameMonth(p.date, m)), p => Number(p.amount || 0)),
            ])}
          />
          <Columns
            title="Spent"
            format={shortMoney}
            color={Colors.destructive}
            data={lastMonths.map(m => [
              monthName(m),
              sum(spent.filter(e => sameMonth(e.date || e.createdAt, m)), cost),
            ])}
          />
        </>
      )}
      <Bars title="Projects by stage" rows={top(byStatus)} />
      {isAdmin && (
        <>
          <Bars title="Top clients by billing" rows={top(byClient)} format={money} />
          <Bars title="Spending by category" rows={top(byCategory, 10)} format={money} />
          <Bars title="Team payouts on projects" rows={top(byPerson, 10)} format={money} />
        </>
      )}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
});

export default AnalyticsScreen;
