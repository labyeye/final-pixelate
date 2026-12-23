import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { dbManagerAPI } from '../../api';
import { Button, Card, EmptyState, Input, LoadingSpinner } from '../../components/common';
import { ErrorState, SelectField, Sheet } from '../../components/ui';
import { Colors } from '../../theme';
import { asList, confirm, errorText, showError } from '../../utils';

const PAGE = 20;
const keyOf = (d: any) => (typeof d?._id === 'object' ? d._id?.$oid ?? JSON.stringify(d._id) : String(d?._id));

const DbManagerScreen = () => {
  const qc = useQueryClient();
  const [db, setDb] = useState('');
  const [col, setCol] = useState('');
  const [draft, setDraft] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);
  const [edit, setEdit] = useState<{ id?: any; text: string } | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);

  const dbs = useQuery({ queryKey: ['db'], queryFn: () => dbManagerAPI.get({}).then(r => r.data) });
  const cols = useQuery({
    queryKey: ['db', db],
    queryFn: () => dbManagerAPI.get({ db }).then(r => r.data),
    enabled: !!db,
  });
  const docs = useQuery({
    queryKey: ['db', db, col, filter, page],
    queryFn: () =>
      dbManagerAPI
        .get({ db, col, ...(filter ? { filter } : {}), skip: page * PAGE, limit: PAGE })
        .then(r => r.data),
    enabled: !!db && !!col,
  });
  if (dbs.isLoading) return <LoadingSpinner />;
  if (!dbs.data) return <ErrorState error={dbs.error} onRetry={dbs.refetch} />;

  const refresh = () => qc.invalidateQueries({ queryKey: ['db', db] });
  const save = async () => {
    let doc: any;
    try {
      doc = JSON.parse(edit!.text);
    } catch {
      return setProblem('This is not valid JSON. Check the commas and quotes.');
    }
    setBusy(true);
    setProblem('');
    try {
      await dbManagerAPI.write(
        edit!.id === undefined ? { op: 'insert', db, col, doc } : { op: 'replace', db, col, id: edit!.id, doc },
      );
      setEdit(null);
      refresh();
    } catch (e) {
      setProblem(errorText(e, 'Not saved.'));
    } finally {
      setBusy(false);
    }
  };
  const total = Number(docs.data?.total || 0);

  return (
    <>
      <FlatList
        data={col ? asList(docs.data?.docs) : []}
        keyExtractor={keyOf}
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={docs.isRefetching} onRefresh={refresh} />}
        ListHeaderComponent={
          <>
            <Card style={{ marginBottom: 14, backgroundColor: '#FEF2F2' }} padding={12}>
              <Text style={s.warn}>This is the live database. Changes here cannot be undone.</Text>
            </Card>
            <SelectField
              label="Database"
              value={db}
              options={asList(dbs.data.databases).map((d: any) => {
                const name = d?.name ?? String(d);
                return { value: name, label: name };
              })}
              onChange={v => {
                setDb(v);
                setCol('');
                setPage(0);
              }}
            />
            {!!db && (
              <SelectField
                label="Collection"
                value={col}
                placeholder={cols.isLoading ? 'Loading' : 'Choose'}
                options={asList(cols.data?.collections).map(c => ({ value: c.name, label: `${c.name} (${c.count})` }))}
                onChange={v => {
                  setCol(v);
                  setFilter('');
                  setDraft('');
                  setPage(0);
                }}
              />
            )}
            {!!col && (
              <>
                <Input
                  label="Filter (JSON)"
                  placeholder='{"status":"active"}'
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={draft}
                  onChangeText={setDraft}
                  returnKeyType="search"
                  onSubmitEditing={() => {
                    setPage(0);
                    setFilter(draft.trim());
                  }}
                />
                <View style={s.row}>
                  <Button
                    label="Search"
                    size="sm"
                    onPress={() => {
                      setPage(0);
                      setFilter(draft.trim());
                    }}
                  />
                  <Button label="+ Add document" size="sm" variant="outline" onPress={() => setEdit({ text: '{\n  \n}' })} />
                </View>
                {docs.error && <Text style={s.warn}>{errorText(docs.error)}</Text>}
                {docs.isLoading ? <LoadingSpinner /> : <Text style={s.count}>{total} documents</Text>}
              </>
            )}
          </>
        }
        ListEmptyComponent={
          col && !docs.isLoading && !docs.error ? <EmptyState title="No documents" subtitle="Change the filter." /> : undefined
        }
        renderItem={({ item }) => (
          <Card
            style={{ marginBottom: 12 }}
            padding={12}
            onPress={() => {
              setProblem('');
              setEdit({ id: item._id, text: JSON.stringify(item, null, 2) });
            }}
          >
            <Text style={s.json} numberOfLines={6}>
              {JSON.stringify(item, null, 1).slice(0, 500)}
            </Text>
          </Card>
        )}
        ListFooterComponent={
          total > PAGE && col ? (
            <View style={s.row}>
              <Button label="Previous" size="sm" variant="outline" disabled={!page} onPress={() => setPage(page - 1)} />
              <Button
                label="Next"
                size="sm"
                variant="outline"
                disabled={(page + 1) * PAGE >= total}
                onPress={() => setPage(page + 1)}
              />
            </View>
          ) : undefined
        }
      />
      <Sheet
        visible={!!edit}
        title={edit?.id === undefined ? 'Add document' : 'Edit document'}
        onClose={() => setEdit(null)}
        footer={
          <View style={[s.row, { marginBottom: 0 }]}>
            <Button
              label="Save"
              loading={busy}
              onPress={() => confirm('Save to the live database?', `${db} · ${col}`, 'Save', save, false)}
            />
            {edit?.id !== undefined && (
              <Button
                label="Delete"
                variant="destructive"
                onPress={() =>
                  confirm('Delete this document?', 'It cannot be brought back.', 'Delete', () => {
                    dbManagerAPI
                      .write({ op: 'delete', db, col, id: edit!.id })
                      .then(() => {
                        setEdit(null);
                        refresh();
                      })
                      .catch(e => showError(e, 'Not deleted'));
                  })
                }
              />
            )}
          </View>
        }
      >
        {!!problem && <Text style={s.warn}>{problem}</Text>}
        <Input
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          value={edit?.text ?? ''}
          onChangeText={text => setEdit(e => (e ? { ...e, text } : e))}
          style={{ minHeight: 280, textAlignVertical: 'top', fontSize: 13 }}
        />
      </Sheet>
    </>
  );
};

const s = StyleSheet.create({
  warn: { fontSize: 13, color: Colors.destructive },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  count: { fontSize: 12, color: Colors.mutedForeground, marginBottom: 10 },
  json: { fontSize: 12, color: Colors.gray700 },
});

export default DbManagerScreen;
