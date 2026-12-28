import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accessAPI, settingsAPI } from '../../api';
import { Button, Card, LoadingSpinner, SectionHeader } from '../../components/common';
import { ErrorState, Field, FormSheet, InfoRow, Sheet, SwitchRow } from '../../components/ui';
import { clientItems, navGroups } from '../../navigation/nav-config';
import { Colors } from '../../theme';
import { asList, errorText } from '../../utils';

const NUMBERING: [string, string, string, number][] = [
  ['invoice', 'Invoices', 'KHT/', 10],
  ['receipt', 'Receipts', 'RCPT/', 1],
  ['quotation', 'Quotations', 'PXL-', 1],
];
// Staff never see Nest HR, whatever is ticked here.
const staffGroups = navGroups.filter(g => g.title !== 'Nest HR');

const SettingsScreen = () => {
  const qc = useQueryClient();
  const staff = useQuery({ queryKey: ['staff-access'], queryFn: () => accessAPI.staff().then(r => r.data) });
  const client = useQuery({ queryKey: ['client-access'], queryFn: () => accessAPI.client().then(r => r.data) });
  const numbers = useQuery({ queryKey: ['settings'], queryFn: () => settingsAPI.get().then(r => r.data) });
  const [person, setPerson] = useState<any>(null); // staff member, or { client: true }
  const [pages, setPages] = useState<string[]>([]);
  const [numbering, setNumbering] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (staff.isLoading || numbers.isLoading) return <LoadingSpinner />;
  if (!staff.data) return <ErrorState error={staff.error} onRetry={staff.refetch} />;

  const open = (p: any, allowed: string[]) => {
    setError('');
    setPages(allowed);
    setPerson(p);
  };
  const save = async () => {
    setBusy(true);
    setError('');
    try {
      if (person.client) await accessAPI.saveClient(pages);
      else {
        const old = person.pagePermissions || {};
        await accessAPI.saveStaff({
          userId: person.id,
          pagePermissions: Object.fromEntries(pages.map(h => [h, { ...old[h], view: true }])),
        });
      }
      await qc.invalidateQueries({ queryKey: [person.client ? 'client-access' : 'staff-access'] });
      setPerson(null);
    } catch (e) {
      setError(errorText(e, 'Not saved.'));
    } finally {
      setBusy(false);
    }
  };
  const toggle = (href: string, on: boolean) =>
    setPages(old => (on ? [...new Set([...old, href])] : old.filter(h => h !== href)));

  const current = (k: string, prefix: string, start: number) => ({
    prefix: numbers.data?.[`${k}Prefix`] ?? prefix,
    start: numbers.data?.[`${k}StartNumber`] ?? start,
  });
  const fields: Field[] = NUMBERING.flatMap(([k, label]) => [
    { name: `${k}Prefix`, label: `${label}: prefix`, required: true },
    { name: `${k}StartNumber`, label: `${label}: first number`, type: 'number', required: true },
  ]);

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        <SectionHeader title="What staff can open" />
        {asList(staff.data).map(p => (
          <Card key={p.id} style={s.card} padding={14} onPress={() => open(p, asList(p.allowedPages))}>
            <Text style={s.title}>{p.name}</Text>
            <Text style={s.sub}>
              {p.email} · {asList(p.allowedPages).length} pages
            </Text>
          </Card>
        ))}
        {!asList(staff.data).length && <Text style={s.sub}>No staff logins yet.</Text>}

        <SectionHeader title="Client portal" />
        <Card
          style={s.card}
          padding={14}
          onPress={() => open({ client: true, name: 'Client portal' }, asList(client.data?.allowedClientPages))}
        >
          <Text style={s.title}>Pages clients can open</Text>
          <Text style={s.sub}>{asList(client.data?.allowedClientPages).length} pages</Text>
        </Card>

        <SectionHeader title="Document numbers" />
        <Card style={s.card} padding={14}>
          {NUMBERING.map(([k, label, prefix, start]) => {
            const c = current(k, prefix, start);
            return <InfoRow key={k} label={label} value={`${c.prefix}, starts at ${c.start}`} />;
          })}
          <Button label="Change" size="sm" variant="outline" style={{ marginTop: 12 }} onPress={() => setNumbering(true)} />
        </Card>
      </ScrollView>

      <Sheet
        visible={!!person}
        title={person?.name || ''}
        onClose={() => setPerson(null)}
        footer={
          <>
            {!!error && <Text style={s.error}>{error}</Text>}
            <Button label="Save" size="lg" loading={busy} onPress={save} />
          </>
        }
      >
        {(person?.client ? [{ title: 'Pages', items: clientItems }] : staffGroups).map(g => (
          <React.Fragment key={g.title}>
            <Text style={s.group}>{g.title}</Text>
            {g.items.map(i => (
              <SwitchRow key={i.href} label={i.label} value={pages.includes(i.href)} onChange={v => toggle(i.href, v)} />
            ))}
          </React.Fragment>
        ))}
      </Sheet>
      <FormSheet
        visible={numbering}
        title="Document numbers"
        fields={fields}
        initial={Object.fromEntries(
          NUMBERING.flatMap(([k, , prefix, start]) => {
            const c = current(k, prefix, start);
            return [
              [`${k}Prefix`, String(c.prefix)],
              [`${k}StartNumber`, String(c.start)],
            ];
          }),
        )}
        onClose={() => setNumbering(false)}
        onSubmit={async v => {
          await settingsAPI.update(v);
          qc.invalidateQueries({ queryKey: ['settings'] });
        }}
      />
    </>
  );
};

const s = StyleSheet.create({
  card: { marginBottom: 12 },
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 3 },
  group: { fontSize: 13, color: Colors.primary, marginTop: 16, marginBottom: 6 },
  error: { fontSize: 13, color: Colors.destructive, marginBottom: 8 },
});

export default SettingsScreen;
