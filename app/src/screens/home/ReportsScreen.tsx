import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { dashboardAPI } from '../../api';
import { Card, EmptyState, FilterChips, LoadingSpinner, SectionHeader } from '../../components/common';
import { DateField, ErrorState, InfoRow, SelectField } from '../../components/ui';
import { Bars } from '../../components/ui/charts';
import { Colors } from '../../theme';
import { asList, fmtDate, isoDay, money, titleCase } from '../../utils';
import { useClients, useTeam } from '../../utils/lookups';

const TYPES = [
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expenses' },
  { value: 'dues', label: 'Dues' },
  { value: 'client', label: 'Clients' },
  { value: 'staff', label: 'Staff' },
  { value: 'task', label: 'Tasks' },
  { value: 'project', label: 'Projects' },
];
const MONEY = /amount|billed|received|pending$|revenue|income|expenses|earnings|payouts|share|paid|total$/i;
// The same word means a count in the task and staff reports.
const COUNT_REPORTS = ['staff', 'task'];
const DATE = /date$|createdAt|^from$|^to$/i;
const words = (k: string) => titleCase(k.replace(/([A-Z])/g, ' $1').toLowerCase());

const ReportsScreen = () => {
  const now = new Date();
  const [type, setType] = useState('income');
  const [from, setFrom] = useState(isoDay(new Date(now.getFullYear(), now.getMonth(), 1)));
  const [to, setTo] = useState(isoDay(now));
  const [clientId, setClientId] = useState('all');
  const [staffMemberId, setStaff] = useState('all');
  const clients = useClients();
  const team = useTeam();
  const q = useQuery({
    queryKey: ['report', type, from, to, clientId, staffMemberId],
    queryFn: () =>
      dashboardAPI
        .report({
          type,
          from: new Date(`${from}T00:00:00`).toISOString(),
          to: new Date(`${to}T23:59:59`).toISOString(),
          clientId,
          staffMemberId,
        })
        .then(r => r.data),
    placeholderData: keepPreviousData,
    enabled: !!from && !!to,
  });
  const show = (k: string, v: any): string | null => {
    if (v === null || v === undefined || v === '' || typeof v === 'object' || typeof v === 'boolean') return null;
    if (DATE.test(k)) return fmtDate(v);
    if (typeof v === 'number' && MONEY.test(k) && !(COUNT_REPORTS.includes(type) && /^(total|pending|completed)$/.test(k)))
      return money(v);
    return typeof v === 'number' && k === 'progress' ? `${v}%` : String(v);
  };
  const rows = (list: any[], title: string) => (
    <>
      <SectionHeader title={`${title} (${list.length})`} />
      {list.slice(0, 200).map((r, i) => {
        const head = ['party', 'name', 'title', 'projectTitle', 'description', 'invoiceNo'].find(k => r[k]);
        return (
          <Card key={i} style={{ marginBottom: 10 }} padding={12}>
            {!!head && <Text style={s.title}>{String(r[head])}</Text>}
            {Object.entries(r)
              .filter(([k]) => k !== head && !/id$/i.test(k) && k !== 'type')
              .map(([k, v]) => (
                <InfoRow key={k} label={words(k)} value={show(k, v)} />
              ))}
          </Card>
        );
      })}
      {list.length > 200 && <Text style={s.sub}>Showing the first 200. Choose fewer days to see the rest.</Text>}
    </>
  );
  const d = q.data;
  const summary = { ...d?.summary, ...d?.earningsSummary, ...d?.payoutSummary };
  const groups = [...asList(d?.byCategory), ...asList(d?.summary?.byStatus)];
  const months = d?.monthlyBreakdown;

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}
    >
      <FilterChips options={TYPES} value={type} onChange={setType} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <DateField label="From" value={from} onChange={setFrom} />
        </View>
        <View style={{ flex: 1 }}>
          <DateField label="To" value={to} onChange={setTo} />
        </View>
      </View>
      {type === 'client' && (
        <SelectField label="Client" value={clientId} options={[{ value: 'all', label: 'All clients' }, ...clients.options]} onChange={setClientId} />
      )}
      {type === 'staff' && (
        <SelectField label="Person" value={staffMemberId} options={[{ value: 'all', label: 'Everyone' }, ...team.options]} onChange={setStaff} />
      )}
      {q.isLoading ? (
        <LoadingSpinner />
      ) : !d ? (
        <ErrorState error={q.error} onRetry={q.refetch} />
      ) : (
        <>
          {Object.keys(summary).length > 0 && (
            <Card style={{ marginBottom: 14 }} padding={14}>
              {Object.entries(summary).map(([k, v]) => (
                <InfoRow key={k} label={words(k)} value={show(k, v)} />
              ))}
            </Card>
          )}
          {groups.length > 0 && (
            <Bars
              title={d.byCategory ? 'By category' : 'By status'}
              rows={groups.map(g => [titleCase(g.category ?? g.status), Number(g.amount ?? g.count) || 0])}
              format={d.byCategory ? money : undefined}
            />
          )}
          {asList(months).length > 0 && (
            <Bars
              title="By month"
              rows={asList(months).map(m => [String(m.month), Number(m.amount) || 0])}
              format={money}
            />
          )}
          {asList(d.details).length ? rows(asList(d.details), 'Details') : <EmptyState title="Nothing in these dates" subtitle="Choose a longer period." />}
          {asList(d.earnings).length > 0 && rows(d.earnings, 'Project earnings')}
          {asList(d.payouts).length > 0 && rows(d.payouts, 'Salary paid')}
          {asList(d.paymentDetails).length > 0 && rows(d.paymentDetails, 'Payments')}
        </>
      )}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  title: { fontSize: 15, color: Colors.black, marginBottom: 4 },
  sub: { fontSize: 12, color: Colors.mutedForeground },
});

export default ReportsScreen;
