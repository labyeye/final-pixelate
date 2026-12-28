import React, { useState } from 'react';
import { View } from 'react-native';
import { accountsAPI, Product } from '../../api';
import { FilterChips, StatCard } from '../../components/common';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { useQuery } from '@tanstack/react-query';
import { asList, daysUntil, openUrl } from '../../utils';
import { PRODUCT_NAME } from '../products/shared';

const ago = (d: any) => {
  const n = daysUntil(d);
  return n === null ? 'never' : n >= 0 ? 'today' : n === -1 ? 'yesterday' : `${-n} days ago`;
};
const time = (d: any) => (d ? new Date(d).getTime() : 0);

const VIEWS: Record<string, (a: any) => boolean> = {
  active: a => a.activeLogins > 0,
  quiet: a => a.health === 'Inactive',
  stale: a => asList(a.issues).some(i => i.startsWith('Nothing added') || i.endsWith('added')),
  unmarked: a => (a.notMarkedToday ?? 0) > 0,
};

const ProductHealthScreen = () => {
  const [product, setProduct] = useState<Product>('hr');
  const key = ['product-health', product];
  const load = () => accountsAPI.health(product).then(r => r.data);
  const { data } = useQuery({ queryKey: key, queryFn: load });
  const label = data?.recordLabel || 'Records';
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <FilterChips
          options={(['hr', 'leads', 'gym', 'play'] as Product[]).map(p => ({ value: p, label: PRODUCT_NAME[p] }))}
          value={product}
          onChange={v => setProduct(v as Product)}
        />
      </View>
      <ResourceScreen
        key={product}
        config={{
          queryKey: [...key, 'accounts'],
          noun: 'Account',
          list: () =>
            load().then(d => asList(d.accounts).sort((a, b) => time(b.lastLogin) - time(a.lastLogin))),
          title: a => a.name,
          subtitle: a =>
            [
              `last login ${ago(a.lastLogin)}`,
              `${a.records} ${label.toLowerCase()}`,
              ...asList(a.issues),
            ].join(' · '),
          search: a => `${a.name} ${a.email} ${a.phone}`,
          badge: a => a.health,
          filters: [
            { value: 'all', label: 'All' },
            { value: 'active', label: 'Logged in this week' },
            { value: 'quiet', label: 'Inactive' },
            { value: 'stale', label: `Not adding ${label.toLowerCase()}` },
            ...(data?.attendance ? [{ value: 'unmarked', label: 'Attendance pending' }] : []),
          ],
          matches: (a, f) => VIEWS[f](a),
          detail: a => [
            ['Email', a.email],
            ['Phone', a.phone],
            ['Joined', ago(a.joined)],
            ['Last login', ago(a.lastLogin)],
            ['Users this week', `${a.activeLogins} of ${a.logins}`],
            [label, a.records],
            ['Last added', ago(a.lastAdded)],
            ...(data?.attendance && a.records
              ? ([['Attendance today', `${a.markedToday} marked, ${a.notMarkedToday} not marked`]] as [string, any][])
              : []),
            ['Follow up', asList(a.issues).join('\n')],
          ],
          actions: a => (a.phone ? [{ label: 'Call', onPress: () => openUrl(`tel:${a.phone}`) }] : []),
          header: list => (
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
              <StatCard style={{ minWidth: 0 }} label="Accounts" value={list.length} />
              <StatCard style={{ minWidth: 0 }} label="Active" value={list.filter(VIEWS.active).length} />
              <StatCard style={{ minWidth: 0 }} label="Inactive" value={list.filter(VIEWS.quiet).length} />
            </View>
          ),
        }}
      />
    </View>
  );
};

export default ProductHealthScreen;
