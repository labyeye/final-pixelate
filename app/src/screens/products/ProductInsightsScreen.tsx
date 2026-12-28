import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { accountsAPI, productsAPI } from '../../api';
import { LoadingSpinner, SectionHeader, StatCard } from '../../components/common';
import { ErrorState } from '../../components/ui';
import { Bars, Columns } from '../../components/ui/charts';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, money, shortMoney, titleCase } from '../../utils';

const DAY = 86400000;

const count = (xs: any[], key: (x: any) => string | undefined): [string, number][] => {
  const m: Record<string, number> = {};
  xs.forEach(x => {
    const k = key(x) || 'Not set';
    m[k] = (m[k] || 0) + 1;
  });
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
};
/** Last six calendar months, oldest first. */
const byMonth = (
  xs: any[],
  date: (x: any) => any,
  val: (x: any) => number = () => 1,
): [string, number][] =>
  Array.from({ length: 6 }, (_, i) => {
    const now = new Date();
    const m = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const total = xs
      .filter(x => {
        const t = date(x) ? new Date(date(x)) : null;
        return t && t.getFullYear() === m.getFullYear() && t.getMonth() === m.getMonth();
      })
      .reduce((n, x) => n + val(x), 0);
    return [m.toLocaleDateString('en-IN', { month: 'short' }), total];
  });

const ProductInsightsScreen = () => {
  const { product } = useRoute<RouteProp<AppStackParams, 'ProductInsights'>>().params;
  const acc = useQuery({
    queryKey: ['accounts', product],
    queryFn: () => accountsAPI.list(product).then(r => r.data),
  });
  const inv = useQuery({
    queryKey: ['product-invoices', product, 'all'],
    queryFn: () => productsAPI.getInvoices(product).then(r => r.data),
    enabled: productsAPI.hasInvoices(product),
  });
  if (acc.isLoading) return <LoadingSpinner />;
  if (!acc.data?.accounts) return <ErrorState error={acc.error} onRetry={acc.refetch} />;

  const accounts = asList(acc.data.accounts);
  const invoices = inv.data ? asList(inv.data.invoices) : null;
  const now = Date.now();
  const within = (d: any, days: number) => !!d && now - new Date(d).getTime() <= days * DAY;
  const left = (a: any) => (a.validTill ? (new Date(a.validTill).getTime() - now) / DAY : Infinity);
  const n = (f: (a: any) => boolean) => accounts.filter(f).length;
  const paid = asList(invoices).filter(i => i.status === 'paid');
  const unpaid = asList(invoices).filter(i => i.status !== 'paid');
  const sum = (xs: any[]) => xs.reduce((t, i) => t + (Number(i.amount) || 0), 0);
  const features = accounts.flatMap(a =>
    asList(a.features).map(f => String(f).replace(/ \d+$/, '')),
  );
  const soon = accounts
    .filter(a => left(a) >= 0 && left(a) <= 60)
    .sort((a, b) => left(a) - left(b))
    .slice(0, 10);

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      refreshControl={
        <RefreshControl
          refreshing={acc.isRefetching}
          onRefresh={() => {
            acc.refetch();
            if (productsAPI.hasInvoices(product)) inv.refetch();
          }}
        />
      }
    >
      {invoices && (
        <>
          <SectionHeader title="Revenue" />
          <View style={s.grid}>
            <StatCard label="All time" value={shortMoney(sum(paid))} sub={`${paid.length} paid invoices`} accent={Colors.success} />
            <StatCard label="Last 30 days" value={shortMoney(sum(paid.filter(i => within(i.issuedDate, 30))))} />
            <StatCard label="Unpaid" value={shortMoney(sum(unpaid))} sub={`${unpaid.length} invoices`} accent={Colors.destructive} />
            <StatCard label="Average invoice" value={paid.length ? money(Math.round(sum(paid) / paid.length)) : '—'} />
          </View>
        </>
      )}
      <SectionHeader title="Accounts" />
      <View style={s.grid}>
        <StatCard label="Total" value={accounts.length} sub={`${n(a => a.status === 'active')} active · ${n(a => /^trial/.test(a.status || ''))} trial`} />
        <StatCard label="New in 30 days" value={n(a => within(a.createdAt, 30))} sub={`${n(a => within(a.createdAt, 7))} this week`} accent={Colors.success} />
        <StatCard label="Ending in 30 days" value={n(a => left(a) >= 0 && left(a) <= 30)} sub={`${n(a => left(a) >= 0 && left(a) <= 7)} within a week`} accent={Colors.warning} />
        <StatCard label="Expired" value={n(a => left(a) < 0)} accent={Colors.destructive} />
        <StatCard label="Logged in this week" value={n(a => within(a.lastLogin, 7))} accent={Colors.success} />
        <StatCard label="Inactive 30+ days" value={n(a => !within(a.lastLogin, 30))} accent={Colors.warning} />
        <StatCard label="Terms accepted" value={n(a => a.terms === 'accepted')} sub={`${n(a => a.terms === 'pending' || a.terms === 'partial')} pending`} />
        {accounts.some(a => Array.isArray(a.features)) && (
          <StatCard label="Using geo tracking" value={n(a => asList(a.features).length > 0)} />
        )}
      </View>
      <Columns title="New accounts per month" data={byMonth(accounts, a => a.createdAt)} />
      {invoices && (
        <Columns
          title="Revenue per month"
          data={byMonth(paid, i => i.issuedDate, i => Number(i.amount) || 0)}
          format={shortMoney}
          color={Colors.success}
        />
      )}
      <Bars title="Plans" rows={count(accounts, a => a.plan)} />
      <Bars title="Status" rows={count(accounts, a => titleCase(a.status))} />
      <Bars title="Terms" rows={count(accounts, a => titleCase(a.terms))} />
      {features.length > 0 && <Bars title="Features in use" rows={count(features, f => f)} />}
      <Bars title="Ending next (days left)" rows={soon.map(a => [a.name, Math.ceil(left(a))])} />
    </ScrollView>
  );
};

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
});

export default ProductInsightsScreen;
