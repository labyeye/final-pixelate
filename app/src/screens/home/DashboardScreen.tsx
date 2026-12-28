import React, { useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQueries } from '@tanstack/react-query';
import {
  Briefcase,
  CheckSquare,
  ChevronRight,
  Clock,
  FileText,
  IndianRupee,
  Receipt,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react-native';
import {
  clientsAPI,
  expensesAPI,
  invoicesAPI,
  projectsAPI,
  quotationsAPI,
  tasksAPI,
} from '../../api';
import { Card, SectionHeader, StatCard, StatusBadge } from '../../components/common';
import { ErrorState } from '../../components/ui';
import { Columns } from '../../components/ui/charts';
import { HomeHeader } from '../../components/ui/menu';
import { useAuth } from '../../context/AuthContext';
import { canOpen, visibleGroups } from '../../navigation/nav-config';
import type { AppStackParams } from '../../navigation/types';
import { useOpen } from '../../navigation/useOpen';
import { Box, Colors } from '../../theme';
import {
  asList,
  fmtDate,
  idOf,
  invoiceDue,
  invoicePaid,
  invoiceTotal,
  isBilled,
  money,
  normStatus,
  shortMoney,
} from '../../utils';

const DONE = ['completed', 'archived'];

const DashboardScreen = () => {
  const navigation = useNavigation<any>();
  const open = useOpen();
  const { user, isAdmin } = useAuth();
  const see = (route: keyof AppStackParams) => canOpen(user, route);

  // Only ask for what this person may see.
  const sources = [
    { key: 'clients', on: see('Clients'), fn: clientsAPI.getAll },
    { key: 'projects', on: see('Projects'), fn: projectsAPI.getAll },
    { key: 'tasks', on: true, fn: tasksAPI.getAll },
    { key: 'invoices', on: isAdmin, fn: invoicesAPI.getAll },
    { key: 'expenses', on: isAdmin, fn: expensesAPI.getAll },
    { key: 'quotations', on: see('Quotations'), fn: quotationsAPI.getAll },
  ];
  const results = useQueries({
    queries: sources.map(x => ({
      queryKey: [x.key],
      queryFn: () => x.fn().then(r => r.data),
      enabled: x.on,
    })),
  });
  const [clients, projects, allTasks, invoices, expenses, quotations] = results.map(r =>
    asList(r.data),
  );
  const failed = results.find(r => r.isError && !r.data);
  const reload = () => results.forEach((r, i) => sources[i].on && r.refetch());
  const ready = (i: number) => results[i].isSuccess;

  const tasks = isAdmin
    ? allTasks
    : allTasks.filter(t => String(t.assigneeId) === String(user?.id));
  const openTasks = tasks.filter(t => !DONE.includes(normStatus(t.status)));
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lateTasks = openTasks.filter(t => t.dueDate && new Date(t.dueDate) < today);

  const billed = invoices.filter(isBilled);
  const received = invoices.reduce((n, i) => n + invoicePaid(i), 0);
  const spent = expenses.reduce((n, e) => n + Number(e.amount || 0), 0);
  const dueInvoices = billed
    .filter(i => invoiceDue(i) > 0)
    .sort((x, y) => String(x.dueDate || '9').localeCompare(String(y.dueDate || '9')));
  const due = dueInvoices.reduce((n, i) => n + invoiceDue(i), 0);

  const months = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const d = new Date();
        d.setDate(1);
        d.setMonth(d.getMonth() - 5 + i);
        const same = (v: any) => {
          const x = new Date(v);
          return x.getMonth() === d.getMonth() && x.getFullYear() === d.getFullYear();
        };
        return {
          name: d.toLocaleDateString('en-IN', { month: 'short' }),
          received: billed
            .filter(x => same(x.createdAt))
            .reduce((n, x) => n + invoiceTotal(x), 0),
          clients: clients.filter(x => same(x.createdAt)).length,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [results[0].data, results[3].data],
  );

  const quick = visibleGroups(user)
    .flatMap(g => g.items.map(i => ({ ...i, color: g.color })))
    .filter(i => i.route !== 'Dashboard' && i.route !== 'AccountSecurity')
    .slice(0, 8);

  const num = (i: number, v: number | string) => (ready(i) ? v : '—');
  const stats = [
    see('Clients') && (
      <StatCard key="c" label="Clients" value={num(0, clients.length)} icon={<Users />} onPress={() => navigation.navigate('Clients')} />
    ),
    see('Projects') && (
      <StatCard key="p" label="Active projects" value={num(1, projects.filter(p => normStatus(p.status) === 'in progress').length)} sub={ready(1) ? `${projects.length} in all` : undefined} accent={Colors.secondary} icon={<Briefcase />} onPress={() => navigation.navigate('Projects')} />
    ),
    isAdmin && (
      <StatCard key="r" label="Received" value={num(3, shortMoney(received))} accent={Colors.success} icon={<IndianRupee />} onPress={() => navigation.navigate('Invoicing')} />
    ),
    isAdmin && (
      <StatCard key="d" label="Payment due" value={num(3, shortMoney(due))} sub={ready(3) ? `${dueInvoices.length} invoices` : undefined} accent={Colors.warning} icon={<Receipt />} onPress={() => navigation.navigate('Payments')} />
    ),
    isAdmin && (
      <StatCard key="e" label="Expenses" value={num(4, shortMoney(spent))} accent={Colors.destructive} icon={<TrendingDown />} onPress={() => navigation.navigate('Expenses')} />
    ),
    isAdmin && (
      <StatCard key="n" label="Net profit" value={ready(3) && ready(4) ? shortMoney(received - spent) : '—'} icon={<TrendingUp />} />
    ),
    <StatCard key="t" label={isAdmin ? 'Open tasks' : 'My open tasks'} value={num(2, openTasks.length)} sub={lateTasks.length ? `${lateTasks.length} overdue` : undefined} accent="#7C3AED" icon={<CheckSquare />} onPress={see('Tasks') ? () => navigation.navigate('Tasks') : undefined} />,
    see('Quotations') && (
      <StatCard key="q" label="Open quotations" value={num(5, quotations.filter(q => ['draft', 'pending', 'sent'].includes(normStatus(q.status || 'draft'))).length)} accent="#DB2777" icon={<FileText />} onPress={() => navigation.navigate('Quotations')} />
    ),
  ].filter(Boolean);

  return (
    <View style={s.screen}>
      <HomeHeader title="Dashboard" />
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={
          <RefreshControl
            refreshing={results.some(r => r.isRefetching)}
            onRefresh={reload}
            tintColor={Colors.primary}
          />
        }
      >
        {failed && <ErrorState error={failed.error} onRetry={reload} />}
        <View style={s.grid}>
          {stats.map((card, i) => (
            <View key={i} style={s.cell}>
              {card}
            </View>
          ))}
        </View>

        <SectionHeader title="Quick open" style={s.section} />
        <View style={s.quickGrid}>
          {quick.map(i => (
            <TouchableOpacity key={i.href} style={s.quick} onPress={() => open(i)} activeOpacity={0.7}>
              <View style={s.quickIcon}>
                <i.icon size={22} color={i.color} />
              </View>
              <Text style={s.quickLabel} numberOfLines={2}>
                {i.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {isAdmin && ready(3) && (
          <>
            <SectionHeader title="Last 6 months" style={s.section} />
            <Columns title="Billed" data={months.map(m => [m.name, m.received])} format={shortMoney} />
            <Columns title="New clients" data={months.map(m => [m.name, m.clients])} color={Colors.secondary} />
          </>
        )}

        {isAdmin && dueInvoices.length > 0 && (
          <>
            <SectionHeader
              title="Payments to collect"
              style={s.section}
              action={{ label: 'View all', onPress: () => navigation.navigate('Invoicing') }}
            />
            <Card padding={0}>
              {dueInvoices.slice(0, 5).map((i, n) => (
                <TouchableOpacity
                  key={idOf(i)}
                  style={[s.row, n > 0 && s.rowLine]}
                  onPress={() => navigation.navigate('InvoiceDetail', { id: idOf(i) })}
                >
                  <View style={s.flex}>
                    <Text style={s.rowTitle} numberOfLines={1}>
                      {i.clientName || i.title || i.invoiceNo}
                    </Text>
                    <Text style={s.rowSub}>
                      {i.invoiceNo} · due {fmtDate(i.dueDate)}
                    </Text>
                  </View>
                  <Text style={s.rowTitle}>{money(invoiceDue(i))}</Text>
                  <ChevronRight size={16} color={Colors.mutedForeground} />
                </TouchableOpacity>
              ))}
            </Card>
          </>
        )}

        {openTasks.length > 0 && (
          <>
            <SectionHeader title={isAdmin ? 'Tasks to do' : 'My tasks'} style={s.section} />
            <Card padding={0}>
              {[...lateTasks, ...openTasks.filter(t => !lateTasks.includes(t))].slice(0, 5).map((t, n) => (
                <View key={idOf(t)} style={[s.row, n > 0 && s.rowLine]}>
                  <Clock size={16} color={lateTasks.includes(t) ? Colors.destructive : Colors.mutedForeground} />
                  <View style={s.flex}>
                    <Text style={s.rowTitle} numberOfLines={1}>
                      {t.title}
                    </Text>
                    <Text style={s.rowSub}>
                      {t.assigneeName || 'Unassigned'} · due {fmtDate(t.dueDate)}
                    </Text>
                  </View>
                  <StatusBadge status={t.status} />
                </View>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  content: { padding: 16, paddingTop: 4, paddingBottom: 60 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  cell: { width: '50%', padding: 5 },
  section: { marginTop: 24 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  quick: { width: '25%', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  quickIcon: { ...Box, width: 54, height: 54, alignItems: 'center', justifyContent: 'center' },
  quickLabel: { fontSize: 11, color: Colors.black, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  rowLine: { borderTopWidth: 1, borderTopColor: Colors.divider },
  rowTitle: { fontSize: 14, color: Colors.black },
  rowSub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 2 },
});

export default DashboardScreen;
