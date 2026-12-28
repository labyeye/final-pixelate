import React, { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { accountsAPI } from '../../api';
import { Card, FilterChips, LoadingSpinner, SectionHeader, StatCard } from '../../components/common';
import { ErrorState, InfoRow, Sheet } from '../../components/ui';
import { Bars, Columns } from '../../components/ui/charts';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, fmtDateTime } from '../../utils';

const DIM: Record<string, string> = {
  country: 'Country', region: 'State', city: 'City', isp: 'Network', ip: 'IP address', browser: 'Browser',
  os: 'System', device: 'Device', tenantId: 'Company ID', userName: 'Person', userId: 'User ID',
  tenantName: 'Company', role: 'Role', version: 'App version', path: 'Screen',
};
const RANGES: [string, string, string][] = [
  ['1h', 'Last hour', '60'],
  ['24h', '24 hours', '1440'],
  ['7d', '7 days', '10080'],
  ['30d', '30 days', '43200'],
];
const n = (v: any) => (v == null ? '—' : new Intl.NumberFormat('en-IN').format(v));
const ago = (t: any) => {
  const sec = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 1000));
  return sec < 60 ? `${sec}s ago` : sec < 3600 ? `${Math.floor(sec / 60)}m ago` : `${Math.floor(sec / 3600)}h ago`;
};

const ProductMetricsScreen = () => {
  const { product } = useRoute<RouteProp<AppStackParams, 'ProductMetrics'>>().params;
  const [platform, setPlatform] = useState('web');
  const [range, setRange] = useState('24h');
  const [person, setPerson] = useState<any>(null);
  const q = useQuery({
    queryKey: ['metrics', product, platform, range],
    queryFn: () =>
      accountsAPI
        .metrics(product, {
          platform,
          // Nest HR takes any window in minutes, the others take fixed ranges.
          ...(product === 'hr' ? { window: RANGES.find(r => r[0] === range)![2] } : { range, liveMin: 10 }),
        })
        .then(r => r.data),
    refetchInterval: 30000,
    placeholderData: keepPreviousData,
  });
  const chips = (
    <>
      <FilterChips
        options={[
          { value: 'web', label: 'Web' },
          { value: 'app', label: 'App' },
        ]}
        value={platform}
        onChange={setPlatform}
      />
      <FilterChips options={RANGES.map(r => ({ value: r[0], label: r[1] }))} value={range} onChange={setRange} />
    </>
  );
  const d = q.data;
  if (q.isLoading) return <LoadingSpinner />;
  if (!d?.live)
    return (
      <View style={{ flex: 1, padding: 16 }}>
        {chips}
        <ErrorState error={q.error} onRetry={q.refetch} />
      </View>
    );
  const u = d.users || {};
  const a = d.api || {};
  const activity = asList(d.activity);
  const online = asList(d.live.online);

  return (
    <>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={false} onRefresh={() => void q.refetch()} />}
      >
        {chips}
        <Text style={s.sub}>Updates every 30 seconds · {fmtDateTime(d.generatedAt)}</Text>

        <SectionHeader title={`Online now (${n(d.live.total)})`} />
        {!online.length && <Text style={s.sub}>Nobody is online.</Text>}
        {online.slice(0, 30).map((o, i) => (
          <Card key={i} style={s.card} padding={12} onPress={() => setPerson(o)}>
            <Text style={s.title}>{o.who}</Text>
            <Text style={s.sub}>{[o.company, o.screen, ago(o.lastSeen)].filter(Boolean).join(' · ')}</Text>
          </Card>
        ))}
        {asList(d.live.byScreen).length > 0 && (
          <Bars title="Screens open now" rows={asList(d.live.byScreen).map(x => [x.screen, x.people])} />
        )}

        {activity.length > 0 && (
          <>
            <SectionHeader
              title={`${product === 'leads' ? 'Lead follow-ups' : 'Attendance'} (${activity.filter(c => c.marked > 0).length} of ${activity.length} companies)`}
            />
            {activity.map(c => (
              <Card key={c.id} style={s.card} padding={12}>
                <Text style={s.title}>{c.company}</Text>
                <Text style={[s.sub, { color: c.marked ? Colors.success : Colors.destructive }]}>
                  {c.marked ? `${c.marked} of ${c.employees} ${product === 'leads' ? 'worked on leads' : 'marked'}` : `Not used, ${c.employees} ${product === 'leads' ? 'team members' : 'employees'}`}
                </Text>
                <Text style={s.sub}>
                  {[
                    c.newLeads > 0 && `${n(c.newLeads)} new leads`,
                    c.lastMarked && `last ${product === 'leads' ? 'follow-up' : 'marked'} ${fmtDateTime(c.lastMarked)}`,
                    c.adminLastLogin && `admin login ${fmtDateTime(c.adminLastLogin)}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </Card>
            ))}
          </>
        )}

        <SectionHeader title="People" />
        <View style={s.grid}>
          <StatCard label="Active now" value={n(u.activeNow)} accent={Colors.success} />
          <StatCard label="Active in 24 hours" value={n(u.active24h)} sub={`${n(u.active7d)} in 7 days, ${n(u.active30d)} in 30`} />
          <StatCard label="All users" value={n(u.total)} />
          <StatCard label="Inactive 30 days" value={n(u.inactive30d)} accent={Colors.warning} />
        </View>
        <SectionHeader title="Speed and errors" />
        <View style={s.grid}>
          <StatCard label="Requests that worked" value={a.successRate == null ? '—' : `${a.successRate}%`} sub={`${n(a.requests24h)} in 24 hours`} accent={a.successRate != null && a.successRate < 98 ? Colors.destructive : Colors.success} />
          <StatCard label="Average response" value={a.avgMs == null ? '—' : `${n(a.avgMs)} ms`} sub={`${n(a.slowOver1s)} over 1 second`} />
          <StatCard label="Server errors" value={n(a.serverErrors)} sub={`${n(a.clientErrors)} client errors`} accent={a.serverErrors ? Colors.destructive : Colors.primary} />
          <StatCard label="Crashes in 24 hours" value={n(d.crashes?.last24h)} accent={d.crashes?.last24h ? Colors.destructive : Colors.success} />
        </View>

        <Columns
          title="Screen views by hour"
          data={asList(d.hourly).map(h => [
            new Date(h.hour).toLocaleTimeString('en-IN', { hour: 'numeric' }),
            Number(h.views) || 0,
          ])}
        />
        <Bars title="Most opened screens" rows={asList(d.topPages).map(p => [p.path, p.views])} />

        <SectionHeader title="Recent errors" />
        {!asList(d.crashes?.recent).length && <Text style={s.sub}>None.</Text>}
        {asList(d.crashes?.recent).map((c, i) => (
          <Card key={i} style={s.card} padding={12}>
            <Text style={s.title} numberOfLines={3}>
              {c.message || c.type}
            </Text>
            <Text style={s.sub}>{[c.type, c.path, fmtDateTime(c.ts)].filter(Boolean).join(' · ')}</Text>
          </Card>
        ))}

        {Object.entries(d.breakdowns || {})
          .filter(([, rows]) => asList(rows).length)
          .map(([k, rows]) => (
            <Bars key={k} title={DIM[k] || k} rows={asList(rows).slice(0, 8).map(r => [String(r.value), r.events])} />
          ))}
      </ScrollView>
      <Sheet visible={!!person} title={person?.who || ''} onClose={() => setPerson(null)}>
        {person && (
          <>
            <InfoRow label="Email" value={person.email} />
            <InfoRow label="Company" value={person.company} />
            <InfoRow label="Role" value={person.role} />
            <InfoRow label="Screen" value={person.screen} />
            <InfoRow label="Online since" value={fmtDateTime(person.since)} />
            <InfoRow label="Screens seen" value={person.pagesViewed} />
            <InfoRow label="IP address" value={person.ip} />
            <InfoRow label="Place" value={[person.city, person.region, person.country].filter(Boolean).join(', ')} />
            <InfoRow label="Network" value={person.isp} />
            <InfoRow label="Device" value={[person.browser, person.os, person.device].filter(Boolean).join(' · ')} />
          </>
        )}
      </Sheet>
    </>
  );
};

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  card: { marginBottom: 10 },
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 3, marginBottom: 4 },
});

export default ProductMetricsScreen;
