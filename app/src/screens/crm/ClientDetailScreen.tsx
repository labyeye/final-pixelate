import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { clientsAPI, invoicesAPI, projectsAPI } from '../../api';
import { Button, Card, LoadingSpinner, SectionHeader, StatCard, StatusBadge } from '../../components/common';
import { ErrorState, FormSheet, InfoRow, toForm } from '../../components/ui';
import { canOpen } from '../../navigation/nav-config';
import { useAuth } from '../../context/AuthContext';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import {
  asList,
  confirm,
  fmtDate,
  idOf,
  invoiceDue,
  invoicePaid,
  invoiceTotal,
  isBilled,
  money,
  openUrl,
  shortMoney,
  showError,
} from '../../utils';
import { clientFields, clientPayload } from './ClientsScreen';

const ClientDetailScreen = () => {
  const { id } = useRoute<RouteProp<AppStackParams, 'ClientDetail'>>().params;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const seesMoney = canOpen(user, 'Invoicing');
  const seesWork = canOpen(user, 'Projects');
  const q = useQuery({ queryKey: ['client', id], queryFn: () => clientsAPI.getById(id).then(r => r.data) });
  const projects = useQuery({
    queryKey: ['projects'],
    queryFn: () => projectsAPI.getAll().then(r => r.data),
    enabled: seesWork,
  });
  const invoices = useQuery({
    queryKey: ['invoices'],
    queryFn: () => invoicesAPI.getAll().then(r => r.data),
    enabled: seesMoney,
  });
  if (q.isLoading) return <LoadingSpinner />;
  const c = q.data;
  if (!c) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const mine = (x: any) => String(x.clientId) === idOf(c);
  const work = asList(projects.data).filter(mine);
  const bills = asList(invoices.data).filter(mine);
  const sum = (f: (i: any) => number) => shortMoney(bills.filter(isBilled).reduce((n, i) => n + f(i), 0));
  const wa = String(c.whatsapp || c.phone || '').replace(/\D/g, '');

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        <Card style={s.card}>
          <View style={s.top}>
            <Text style={s.name}>{c.name}</Text>
            {!!c.status && <StatusBadge status={c.status} />}
          </View>
          <InfoRow label="Contact" value={[c.contactPerson, c.designation].filter(Boolean).join(', ')} />
          <InfoRow label="Phone" value={c.phone} />
          <InfoRow label="Email" value={c.email} />
          <InfoRow label="Website" value={c.website} />
          <InfoRow label="Industry" value={c.industry} />
          <InfoRow label="Address" value={[c.address, c.city, c.state, c.pin].filter(Boolean).join(', ')} />
          <InfoRow label="GST" value={c.hasGst || c.gstNumber ? [c.gstNumber, c.gstCompanyName].filter(Boolean).join(' · ') : null} />
          <InfoRow label="Pan" value={c.pan} />
          <InfoRow label="Portal login" value={c.loginEmail || 'Not made yet'} />
          <InfoRow label="Notes" value={c.notes} />
          <View style={s.row}>
            {!!c.phone && <Button label="Call" size="sm" variant="outline" onPress={() => openUrl(`tel:${c.phone}`)} />}
            {!!wa && (
              <Button
                label="WhatsApp"
                size="sm"
                variant="success"
                onPress={() => openUrl(`https://wa.me/${wa.length === 10 ? `91${wa}` : wa}`)}
              />
            )}
            {!!c.email && <Button label="Email" size="sm" variant="outline" onPress={() => openUrl(`mailto:${c.email}`)} />}
          </View>
        </Card>

        {seesMoney && (
          <>
            <SectionHeader title="Money" />
            <View style={s.stats}>
              <StatCard style={s.stat} label="Billed" value={sum(invoiceTotal)} />
              <StatCard style={s.stat} label="Paid" value={sum(invoicePaid)} accent={Colors.success} />
              <StatCard style={s.stat} label="Due" value={sum(invoiceDue)} accent={Colors.warning} />
            </View>
          </>
        )}
        {seesWork && (
          <>
            <SectionHeader title={`Projects (${work.length})`} />
            {work.map(p => (
              <Card key={idOf(p)} style={s.card} padding={14} onPress={() => navigation.navigate('ProjectDetail', { id: idOf(p) })}>
                <View style={s.top}>
                  <Text style={s.title}>{p.title}</Text>
                  <StatusBadge status={p.status || 'BACKLOG'} />
                </View>
              </Card>
            ))}
          </>
        )}
        {seesMoney && (
          <>
            <SectionHeader title={`Invoices (${bills.length})`} />
            {bills.map(i => (
              <Card key={idOf(i)} style={s.card} padding={14} onPress={() => navigation.navigate('InvoiceDetail', { id: idOf(i) })}>
                <View style={s.top}>
                  <Text style={s.title}>
                    {i.invoiceNo} · {money(invoiceTotal(i))}
                  </Text>
                  <StatusBadge status={i.status || 'DUE'} />
                </View>
                <Text style={s.sub}>{fmtDate(i.createdAt)}</Text>
              </Card>
            ))}
          </>
        )}
        <View style={{ gap: 10, marginTop: 6 }}>
          <Button label="Edit" variant="outline" onPress={() => setEditing(true)} />
          <Button
            label="Delete"
            variant="destructive"
            onPress={() =>
              confirm('Delete client?', `"${c.name}" will be deleted.`, 'Delete', () => {
                clientsAPI
                  .delete(id)
                  .then(() => {
                    qc.invalidateQueries({ queryKey: ['clients'] });
                    navigation.goBack();
                  })
                  .catch(e => showError(e, 'Not deleted'));
              })
            }
          />
        </View>
      </ScrollView>
      <FormSheet
        visible={editing}
        title="Edit client"
        fields={clientFields}
        initial={{ ...toForm(clientFields, c), loginPassword: '' }}
        onClose={() => setEditing(false)}
        onSubmit={async v => {
          await clientsAPI.update(id, clientPayload(v));
          ['client', 'clients'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));
        }}
      />
    </>
  );
};

const s = StyleSheet.create({
  card: { marginBottom: 12 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  name: { flex: 1, fontSize: 20, color: Colors.black, marginBottom: 8 },
  title: { flex: 1, fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  stat: { minWidth: 0 },
});

export default ClientDetailScreen;
