import React, { useState } from 'react';
import { ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { invoicesAPI, paymentsAPI } from '../../api';
import {
  Button,
  Card,
  LoadingSpinner,
  RowActions,
  StatusBadge,
} from '../../components/common';
import { ErrorState, InfoRow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import {
  asList,
  confirm,
  fmtDate,
  invoiceDue,
  invoicePaid,
  invoiceTotal,
  money,
  showError,
} from '../../utils';
import { PaymentSheet } from './PaymentSheet';

export const shareInvoice = (i: any) =>
  Share.share({
    message: [
      `Invoice ${i.invoiceNo || ''}`.trim(),
      i.clientName && `For: ${i.clientName}`,
      ...asList(i.lineItems).map(l => `• ${l.description || l.name}: ${money(l.amount)}`),
      `Total: ${money(invoiceTotal(i))}`,
      `Paid: ${money(invoicePaid(i))}`,
      `Due: ${money(invoiceDue(i))}${i.dueDate ? ` by ${fmtDate(i.dueDate)}` : ''}`,
    ]
      .filter(Boolean)
      .join('\n'),
  }).catch(() => {});

export const InvoiceLines = ({ i }: { i: any }) => (
  <Card style={s.card} padding={14}>
    <Text style={s.head}>Items</Text>
    {asList(i.lineItems).map((l, n) => (
      <View key={n} style={s.line}>
        <Text style={s.lineName}>
          {l.description || l.name}
          {Number(l.quantity) > 1 ? ` × ${l.quantity}` : ''}
        </Text>
        <Text style={s.lineName2}>{money(l.amount ?? Number(l.price) * Number(l.quantity || 1))}</Text>
      </View>
    ))}
    <View style={s.rule} />
    {Number(i.discount) > 0 && <InfoRow label="Discount" value={`− ${money(i.discount)}`} />}
    <InfoRow
      label={i.gstPercent ? `GST ${i.gstPercent}%` : 'Tax'}
      value={money(invoiceTotal(i) - Math.max(0, Number(i.amount || 0) - Number(i.discount || 0)))}
    />
    <InfoRow label="Total" value={money(invoiceTotal(i))} />
    <InfoRow label="Paid" value={money(invoicePaid(i))} />
    <InfoRow label="Due" value={money(invoiceDue(i))} />
  </Card>
);

const InvoiceDetailScreen = () => {
  const { id } = useRoute<RouteProp<AppStackParams, 'InvoiceDetail'>>().params;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const { isAdmin, user } = useAuth();
  const manage = isAdmin || user?.role === 'finance';
  const [paying, setPaying] = useState(false);
  const [edit, setEdit] = useState<any>(null);
  const { data: i, isLoading, error, refetch } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => invoicesAPI.getById(id).then(r => r.data),
  });
  if (isLoading) return <LoadingSpinner />;
  if (!i) return <ErrorState error={error} onRetry={refetch} />;
  const refresh = () =>
    ['invoice', 'invoices'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));
  const payments = asList(i.paymentHistory);

  return (
    <>
      <ScrollView contentContainerStyle={s.content}>
        <Card style={s.card}>
          <View style={s.top}>
            <Text style={s.title}>{i.clientName || i.title || 'Invoice'}</Text>
            <StatusBadge status={i.status || 'DUE'} />
          </View>
          <InfoRow label="Invoice no." value={i.invoiceNo} />
          <InfoRow label="Project" value={i.projectTitle} />
          <InfoRow label="Issued" value={fmtDate(i.issueDate || i.createdAt)} />
          <InfoRow label="Due date" value={i.dueDate ? fmtDate(i.dueDate) : null} />
          <InfoRow label="Renewal" value={i.renewalDate ? fmtDate(i.renewalDate) : null} />
          <InfoRow label="GST no." value={i.clientGst} />
        </Card>
        <InvoiceLines i={i} />

        <Card style={s.card} padding={14}>
          <Text style={s.head}>Payments</Text>
          {!payments.length && <Text style={s.muted}>Nothing received yet.</Text>}
          {payments.map((p, index) => (
            <View key={index} style={s.line}>
              <View style={{ flex: 1 }}>
                <Text style={s.lineName2}>{money(p.amount)}</Text>
                <Text style={s.muted}>
                  {[fmtDate(p.date), p.mode, p.remarks].filter(Boolean).join(' · ')}
                </Text>
              </View>
              {manage && (
                <RowActions
                  onEdit={() => setEdit({ invoiceId: id, index, payment: p })}
                  onDelete={() =>
                    confirm(
                      'Delete this payment?',
                      `${money(p.amount)} will be taken off the paid amount.`,
                      'Delete',
                      () =>
                        paymentsAPI
                          .delete(id, index)
                          .then(refresh)
                          .catch(e => showError(e, 'Not deleted')),
                    )
                  }
                />
              )}
            </View>
          ))}
        </Card>

        <View style={{ gap: 10 }}>
          {manage && invoiceDue(i) > 0 && (
            <Button label="Record payment" variant="success" onPress={() => setPaying(true)} />
          )}
          <Button label="Share details" variant="outline" onPress={() => shareInvoice(i)} />
          {manage && (
            <>
              <Button
                label="Edit"
                variant="outline"
                onPress={() => navigation.navigate('InvoiceForm', { id })}
              />
              <Button
                label="Delete"
                variant="destructive"
                onPress={() =>
                  confirm('Delete invoice?', 'It moves to Trash.', 'Delete', () =>
                    invoicesAPI
                      .delete(id)
                      .then(() => {
                        qc.invalidateQueries({ queryKey: ['invoices'] });
                        navigation.goBack();
                      })
                      .catch(e => showError(e, 'Not deleted')),
                  )
                }
              />
            </>
          )}
        </View>
      </ScrollView>
      <PaymentSheet
        visible={paying || !!edit}
        invoice={i}
        edit={edit}
        onClose={() => {
          setPaying(false);
          setEdit(null);
        }}
      />
    </>
  );
};

const s = StyleSheet.create({
  content: { padding: 16, paddingBottom: 60 },
  card: { marginBottom: 12 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 8 },
  title: { flex: 1, fontSize: 18, color: Colors.black },
  head: { fontSize: 13, fontWeight: '700', color: Colors.black, marginBottom: 8 },
  line: { flexDirection: 'row', gap: 12, paddingVertical: 6, alignItems: 'center' },
  lineName: { flex: 1, fontSize: 14, color: Colors.gray700 },
  lineName2: { fontSize: 14, color: Colors.black },
  rule: { height: 1, backgroundColor: Colors.divider, marginVertical: 8 },
  muted: { fontSize: 12, color: Colors.mutedForeground },
});

export default InvoiceDetailScreen;
