import React, { useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { changeLogAPI } from '../../api';
import { Card, EmptyState, LoadingSpinner, SearchBar, StatusBadge } from '../../components/common';
import { DateField, ErrorState, InfoRow, SelectField, Sheet } from '../../components/ui';
import { Colors } from '../../theme';
import { asList, fmtDateTime, idOf, titleCase } from '../../utils';

const ACTION: Record<string, string> = { POST: 'Added', PUT: 'Edited', PATCH: 'Edited', DELETE: 'Deleted' };
const show = (v: any) =>
  v === null || v === undefined || v === '' ? '—' : typeof v === 'object' ? JSON.stringify(v) : String(v);
// Records can hold whole pictures as text; nobody needs to read those.
const cut = (v: string, n = 400) => (v.length > n ? `${v.slice(0, n)}…` : v);

const ChangeLogScreen = () => {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const [entity, setEntity] = useState('');
  const [day, setDay] = useState('');
  const [open, setOpen] = useState<any>(null);
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 350);
    return () => clearTimeout(t);
  }, [text]);
  const { data, isLoading, error, refetch, isRefetching } = useQuery({
    queryKey: ['change-log', q, entity, day],
    queryFn: () => changeLogAPI.list({ q, entity, day }).then(r => r.data),
    placeholderData: keepPreviousData,
  });
  if (isLoading) return <LoadingSpinner />;
  if (error && !data) return <ErrorState error={error} onRetry={refetch} />;
  return (
    <>
      <FlatList
        data={asList(data?.rows)}
        keyExtractor={idOf}
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
        ListHeaderComponent={
          <>
            <SearchBar value={text} onChangeText={setText} placeholder="Person, IP or record name" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <SelectField
                  label="Section"
                  value={entity}
                  options={[
                    { value: '', label: 'All' },
                    ...asList(data?.entities).map(v => ({ value: v, label: titleCase(v) })),
                  ]}
                  onChange={setEntity}
                />
              </View>
              <View style={{ flex: 1 }}>
                <DateField label="Day" value={day} onChange={setDay} />
              </View>
            </View>
          </>
        }
        ListEmptyComponent={<EmptyState title="Nothing recorded" subtitle="Try another day or section." />}
        renderItem={({ item: r }) => (
          <Card style={{ marginBottom: 12 }} padding={14} onPress={() => setOpen(r)}>
            <View style={s.top}>
              <Text style={s.title}>{r.label || String(r.path || '').replace('/api/', '')}</Text>
              <StatusBadge status={ACTION[r.method] || r.method} />
            </View>
            <Text style={s.sub}>
              {[r.userName, titleCase(r.entity), r.ip, fmtDateTime(r.at)].filter(Boolean).join(' · ')}
            </Text>
          </Card>
        )}
      />
      <Sheet visible={!!open} title={open ? ACTION[open.method] || 'Change' : ''} onClose={() => setOpen(null)}>
        {open && (
          <>
            <InfoRow label="Who" value={[open.userName, open.role].filter(Boolean).join(' · ')} />
            <InfoRow label="When" value={fmtDateTime(open.at)} />
            <InfoRow label="IP address" value={open.ip} />
            <InfoRow label="Section" value={titleCase(open.entity)} />
            {asList(open.changes).map(c => (
              <View key={c.field} style={s.change}>
                <Text style={s.field}>{c.field}</Text>
                <Text style={s.from}>{cut(show(c.from))}</Text>
                <Text style={s.to}>{cut(show(c.to))}</Text>
              </View>
            ))}
            {!!open.data && (
              <Text selectable style={s.sub}>
                {cut(JSON.stringify(open.data, null, 2), 3000)}
              </Text>
            )}
          </>
        )}
      </Sheet>
    </>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  title: { flex: 1, fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 4, lineHeight: 18 },
  change: { borderTopWidth: 1, borderTopColor: Colors.divider, paddingVertical: 8 },
  field: { fontSize: 12, color: Colors.mutedForeground },
  from: { fontSize: 13, color: Colors.destructive, textDecorationLine: 'line-through' },
  to: { fontSize: 13, color: Colors.success },
});

export default ChangeLogScreen;
