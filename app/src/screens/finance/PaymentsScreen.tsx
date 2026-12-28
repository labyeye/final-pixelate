import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { Plus } from 'lucide-react-native';
import { invoicesAPI, paymentsAPI } from '../../api';
import { Button, Card, SectionHeader, StatCard } from '../../components/common';
import { FormSheet } from '../../components/ui';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import {
  asList,
  confirm,
  fmtDate,
  fmtDateTime,
  idOf,
  invoiceDue,
  money,
  openApiFile,
  shortMoney,
  showError,
} from '../../utils';
import { PaymentSheet } from './PaymentSheet';

const PaymentsScreen = () => {
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const [adding, setAdding] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const [rejecting, setRejecting] = useState<any>(null);
  const invoices = asList(
    useQuery({ queryKey: ['invoices'], queryFn: () => invoicesAPI.getAll().then(r => r.data) })
      .data,
  );
  const proofs = asList(
    useQuery({ queryKey: ['payment-proofs'], queryFn: () => paymentsAPI.proofs().then(r => r.data) })
      .data,
  ).filter(p => p.status === 'PENDING');

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity hitSlop={10} accessibilityLabel="Record payment" onPress={() => setAdding(true)}>
          <Plus size={24} color={Colors.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const afterProof = () =>
    ['payment-proofs', 'invoices', 'invoice'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));

  const list = (all: any[]) =>
    asList(all)
      .flatMap(i =>
        asList(i.paymentHistory).map((p, index) => ({
          ...p,
          _id: `${idOf(i)}:${index}`,
          index,
          invoiceId: idOf(i),
          invoiceNo: i.invoiceNo,
          clientName: i.clientName || i.title,
        })),
      )
      .sort((x, y) => new Date(y.date || 0).getTime() - new Date(x.date || 0).getTime());

  return (
    <>
      <ResourceScreen
        config={{
          // Shares the invoices cache prefix, so any invoice change refreshes this too.
          queryKey: ['invoices', 'payments'],
          noun: 'Payment',
          list: () => invoicesAPI.getAll().then(r => list(r.data)),
          remove: (_, p) =>
            paymentsAPI
              .delete(p.invoiceId, p.index)
              .then(() => qc.invalidateQueries({ queryKey: ['invoices'] })),
          removeNote: 'The amount will be taken off the invoice.',
          title: p => `${money(p.amount)} · ${p.clientName || 'Client'}`,
          subtitle: p =>
            [p.invoiceNo, fmtDate(p.date), p.mode, p.remarks].filter(Boolean).join(' · '),
          actions: p => [
            { label: 'Edit', onPress: () => setEdit({ invoiceId: p.invoiceId, index: p.index, payment: p }) },
            { label: 'Invoice', onPress: () => navigation.navigate('InvoiceDetail', { id: p.invoiceId }) },
          ],
          header: all => (
            <View style={s.stats}>
              <StatCard label="Received" value={shortMoney(all.reduce((n, p) => n + Number(p.amount || 0), 0))} accent={Colors.success} />
              <StatCard label="Still due" value={shortMoney(invoices.reduce((n, i) => n + invoiceDue(i), 0))} accent={Colors.warning} />
            </View>
          ),
          emptyHint: 'Use + at the top to record money you received.',
        }}
      />
      {proofs.length > 0 && (
        <View style={s.proofs}>
          <SectionHeader title={`Screenshots to check (${proofs.length})`} />
          {proofs.slice(0, 1).map(p => (
            <Card key={idOf(p)} padding={12}>
              <Text style={s.title}>
                {money(p.amount)} · {p.clientName}
              </Text>
              <Text style={s.sub}>
                {[p.invoiceNo, p.reference, fmtDateTime(p.createdAt)].filter(Boolean).join(' · ')}
              </Text>
              <View style={s.row}>
                <Button
                  label="View"
                  size="sm"
                  variant="outline"
                  onPress={() =>
                    openApiFile(
                      `/payment-proofs/${idOf(p)}`,
                      `proof-${idOf(p)}.${p.mime === 'application/pdf' ? 'pdf' : (p.mime || 'image/jpeg').split('/')[1]}`,
                      { mime: p.mime },
                    ).catch(e => showError(e, 'Could not open'))
                  }
                />
                <Button
                  label="Approve"
                  size="sm"
                  variant="success"
                  onPress={() =>
                    confirm(
                      'Approve this payment?',
                      `${money(p.amount)} is added to ${p.invoiceNo} and the client is told.`,
                      'Approve',
                      () =>
                        paymentsAPI
                          .reviewProof(idOf(p), { action: 'approve' })
                          .then(afterProof)
                          .catch(e => showError(e)),
                      false,
                    )
                  }
                />
                <Button label="Reject" size="sm" variant="destructive" onPress={() => setRejecting(p)} />
              </View>
            </Card>
          ))}
        </View>
      )}
      <FormSheet
        visible={!!rejecting}
        title="Reject screenshot"
        fields={[{ name: 'reason', label: 'Reason (the client sees this)', type: 'multiline', required: true }]}
        initial={{ reason: '' }}
        submitLabel="Reject and tell the client"
        onClose={() => setRejecting(null)}
        onSubmit={async v => {
          await paymentsAPI.reviewProof(idOf(rejecting), { action: 'reject', reason: v.reason });
          afterProof();
        }}
      />
      <PaymentSheet
        visible={adding || !!edit}
        invoices={invoices}
        edit={edit}
        onClose={() => {
          setAdding(false);
          setEdit(null);
        }}
      />
    </>
  );
};

const s = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  proofs: {
    padding: 16,
    paddingBottom: 30,
    borderTopWidth: 2,
    borderTopColor: Colors.black,
    backgroundColor: '#FFFBEB',
  },
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 3 },
  row: { flexDirection: 'row', gap: 8, marginTop: 10 },
});

export default PaymentsScreen;
