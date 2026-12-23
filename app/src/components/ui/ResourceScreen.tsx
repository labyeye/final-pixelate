import React, { ReactNode, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';
import {
  Button,
  Card,
  EmptyState,
  FilterChips,
  LoadingSpinner,
  RowActions,
  SearchBar,
  StatusBadge,
} from '../common';
import {
  ErrorState,
  Field,
  FormSheet,
  InfoRow,
  Option,
  Sheet,
  emptyForm,
  toForm,
} from './index';
import { Colors } from '../../theme';
import { asList, confirm, idOf, showError } from '../../utils';

export type RowAction = {
  label: string;
  variant?: 'primary' | 'outline' | 'success' | 'destructive';
  /** Return a promise to refresh the list once it is done. */
  onPress: () => void | Promise<any>;
};

export type ResourceConfig = {
  queryKey: readonly unknown[];
  /** Name of one record, e.g. "Agreement". */
  noun: string;
  list: () => Promise<any>;
  create?: (data: any, form: any) => Promise<any>;
  update?: (id: string, data: any, form: any, item: any) => Promise<any>;
  remove?: (id: string, item: any) => Promise<any>;
  removeNote?: string;
  fields?: Field[];
  defaults?: any;
  initial?: (item: any) => any;
  title: (item: any) => string;
  subtitle?: (item: any) => string | undefined;
  badge?: (item: any) => string | undefined;
  image?: (item: any) => string | undefined;
  /** Rows shown when a record is opened. */
  detail?: (item: any) => [string, any][];
  detailExtra?: (item: any, close: () => void) => ReactNode;
  actions?: (item: any) => RowAction[];
  search?: (item: any) => string;
  filters?: Option[];
  matches?: (item: any, filter: string) => boolean;
  header?: (items: any[]) => ReactNode;
  emptyHint?: string;
  refetchInterval?: number;
};

/** List + search + filter + open + add/edit/delete, for one kind of record. */
export const ResourceScreen = ({ config: c }: { config: ResourceConfig }) => {
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState(c.filters?.[0]?.value ?? 'all');
  const [form, setForm] = useState<{ item?: any } | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState('');

  const query = useQuery({
    queryKey: c.queryKey,
    queryFn: () => c.list().then(asList),
    refetchInterval: c.refetchInterval,
  });
  const items = useMemo(() => asList(query.data), [query.data]);
  const refresh = () => qc.invalidateQueries({ queryKey: c.queryKey });

  const text = c.search ?? ((i: any) => `${c.title(i)} ${c.subtitle?.(i) ?? ''}`);
  const needle = q.trim().toLowerCase();
  const shown = items.filter(
    i =>
      (!needle || text(i).toLowerCase().includes(needle)) &&
      (!c.filters || filter === 'all' || c.matches?.(i, filter)),
  );
  const open = openId ? items.find(i => idOf(i) === openId) : null;

  const run = async (key: string, a: RowAction) => {
    if (busy) return;
    try {
      const r = a.onPress();
      if (!r) return;
      setBusy(key);
      await r;
      await refresh();
    } catch (e) {
      showError(e, 'Not done');
    } finally {
      setBusy('');
    }
  };

  const askRemove = (item: any) =>
    confirm(
      `Delete ${c.noun.toLowerCase()}?`,
      c.removeNote || `"${c.title(item)}" will be deleted.`,
      'Delete',
      async () => {
        try {
          await c.remove!(idOf(item), item);
          setOpenId(null);
          await refresh();
        } catch (e) {
          showError(e, 'Not deleted');
        }
      },
    );

  const buttons = (item: any) => {
    const list = c.actions?.(item) ?? [];
    return list.length ? (
      <View style={s.actions}>
        {list.map(a => (
          <Button
            key={a.label}
            label={a.label}
            size="sm"
            variant={a.variant || 'outline'}
            loading={busy === idOf(item) + a.label}
            onPress={() => run(idOf(item) + a.label, a)}
          />
        ))}
      </View>
    ) : null;
  };

  const editable = (item: any) => (
    <RowActions
      onEdit={
        c.update && c.fields
          ? () => {
              setOpenId(null);
              setForm({ item });
            }
          : undefined
      }
      onDelete={c.remove ? () => askRemove(item) : undefined}
    />
  );

  return (
    <View style={s.screen}>
      <FlatList
        data={shown}
        keyExtractor={(i, n) => idOf(i) || String(n)}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={Colors.primary}
          />
        }
        ListHeaderComponent={
          <View>
            {items.length > 0 && c.header?.(items)}
            <SearchBar value={q} onChangeText={setQ} />
            {c.filters && (
              <FilterChips options={c.filters} value={filter} onChange={setFilter} />
            )}
          </View>
        }
        ListEmptyComponent={
          query.isLoading ? (
            <LoadingSpinner />
          ) : query.isError ? (
            <ErrorState error={query.error} onRetry={query.refetch} />
          ) : (
            <EmptyState
              title={items.length ? 'Nothing matches' : `No ${c.noun.toLowerCase()} yet`}
              subtitle={items.length ? 'Change the search or the filter.' : c.emptyHint}
            />
          )
        }
        renderItem={({ item }) => {
          const img = c.image?.(item);
          const badge = c.badge?.(item);
          const sub = c.subtitle?.(item);
          return (
            <Card
              style={s.card}
              padding={14}
              onPress={c.detail || c.detailExtra ? () => setOpenId(idOf(item)) : undefined}
            >
              <View style={s.row}>
                {!!img && <Image source={{ uri: img }} style={s.thumb} resizeMode="contain" />}
                <View style={s.flex}>
                  <Text style={s.title} numberOfLines={2}>
                    {c.title(item)}
                  </Text>
                  {!!sub && (
                    <Text style={s.sub} numberOfLines={3}>
                      {sub}
                    </Text>
                  )}
                </View>
                <View style={s.side}>
                  {!!badge && <StatusBadge status={badge} />}
                  {editable(item)}
                </View>
              </View>
              {buttons(item)}
            </Card>
          );
        }}
      />

      {c.create && c.fields && (
        <TouchableOpacity
          style={s.fab}
          onPress={() => setForm({})}
          accessibilityRole="button"
          accessibilityLabel={`Add ${c.noun.toLowerCase()}`}
        >
          <Plus size={26} color={Colors.white} />
        </TouchableOpacity>
      )}

      {c.fields && (
        <FormSheet
          visible={!!form}
          title={form?.item ? `Edit ${c.noun.toLowerCase()}` : `New ${c.noun.toLowerCase()}`}
          fields={c.fields}
          initial={
            form?.item
              ? { ...toForm(c.fields, form.item), ...c.initial?.(form.item) }
              : { ...emptyForm(c.fields), ...c.defaults }
          }
          onClose={() => setForm(null)}
          onSubmit={async (values, raw) => {
            if (form?.item) await c.update!(idOf(form.item), values, raw, form.item);
            else await c.create!(values, raw);
            await refresh();
          }}
        />
      )}

      <Sheet
        visible={!!open}
        title={open ? c.title(open) : ''}
        onClose={() => setOpenId(null)}
      >
        {open && (
          <>
            {(c.detail?.(open) ?? []).map(([label, value]) => (
              <InfoRow key={label} label={label} value={value} />
            ))}
            {c.detailExtra?.(open, () => setOpenId(null))}
            {buttons(open)}
          </>
        )}
      </Sheet>
    </View>
  );
};

/** For buttons that open something and do not change the list. */
export const quietly = (fn: () => Promise<any>) => () => {
  fn().catch(e => Alert.alert('Could not open', e?.message || 'Try again.'));
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 110 },
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', gap: 12 },
  thumb: { width: 48, height: 48, borderRadius: 6 },
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 3, lineHeight: 17 },
  side: { alignItems: 'flex-end', gap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 34,
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderRightWidth: 4,
    borderBottomWidth: 4,
    borderColor: Colors.black,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
