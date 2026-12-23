import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { quotationActions, quotationsAPI } from '../../api';
import { Button, Card, LoadingSpinner, StatusBadge } from '../../components/common';
import { ErrorState, InfoRow } from '../../components/ui';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import {
  asList,
  confirm,
  fmtDate,
  money,
  normStatus,
  openApiFile,
  quotationRows,
  quotationTotal,
  showError,
} from '../../utils';
import { useClients } from '../../utils/lookups';

/** The written parts of a quotation. Also used on the client's own page. */
export const QuotationText = ({ q }: { q: any }) => {
  const parts: [string, any][] = [
    ['Objective', q.objective],
    ['Purpose', q.purpose],
    ['Scope', q.scope],
    ['Deliverables', q.deliverables],
    [
      'Timeline',
      asList(q.timeline).map(t =>
        [t.phase, t.description, t.duration].filter(Boolean).join(' · '),
      ),
    ],
    ['Modules', asList(q.modules).map(m => m.moduleName)],
    ['Payment terms', q.paymentTerms],
    ['Notes', q.notes],
  ];
  return (
    <>
      {parts.map(([label, v]) => {
        const lines = (Array.isArray(v) ? v : String(v || '').split('\n'))
          .map(x => String(x || '').trim())
          .filter(Boolean);
        return lines.length ? (
          <Card key={label} style={s.card} padding={14}>
            <Text style={s.head}>{label}</Text>
            {lines.map((l, i) => (
              <Text key={i} style={s.text}>
                {Array.isArray(v) ? `• ${l}` : l}
              </Text>
            ))}
          </Card>
        ) : null;
      })}
    </>
  );
};

export const QuotationPrice = ({ q }: { q: any }) => (
  <Card style={s.card} padding={14}>
    <Text style={s.head}>Price</Text>
    {quotationRows(q).map((r, i) => (
      <View key={i} style={s.line}>
        <Text style={s.flexText}>{r.name}</Text>
        <Text style={s.text}>{money(r.amount)}</Text>
      </View>
    ))}
    <View style={[s.line, s.total]}>
      <Text style={s.totalText}>Total</Text>
      <Text style={s.totalText}>{money(quotationTotal(q))}</Text>
    </View>
  </Card>
);

const QuotationDetailScreen = () => {
  const { id } = useRoute<RouteProp<AppStackParams, 'QuotationDetail'>>().params;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const clients = useClients();
  const [busy, setBusy] = useState('');
  const { data: q, isLoading, error, refetch } = useQuery({
    queryKey: ['quotation', id],
    queryFn: () => quotationsAPI.getById(id).then(r => r.data),
  });
  if (isLoading) return <LoadingSpinner />;
  if (!q) return <ErrorState error={error} onRetry={refetch} />;

  const run = async (key: string, fn: () => Promise<any>) => {
    setBusy(key);
    try {
      const r = await fn();
      const note = [r?.data?.conversion, r?.data?.welcome, r?.data?.result]
        .filter(x => typeof x === 'string' && x)
        .join('\n');
      if (note) Alert.alert('Done', note);
      ['quotation', 'quotations', 'projects', 'invoices'].forEach(k =>
        qc.invalidateQueries({ queryKey: [k] }),
      );
    } catch (e) {
      showError(e, 'Not done');
    } finally {
      setBusy('');
    }
  };
  const status = normStatus(q.status || 'draft');
  const setStatus = (v: string) => () => quotationsAPI.update(id, { status: v });
  const client = clients.find(q.clientId);

  return (
    <ScrollView contentContainerStyle={s.content}>
      <Card style={s.card}>
        <View style={s.top}>
          <Text style={s.title}>{q.title || 'Quotation'}</Text>
          <StatusBadge status={q.status || 'DRAFT'} />
        </View>
        <InfoRow label="Quotation no." value={q.quoteId} />
        <InfoRow label="Client" value={client?.name || q.clientName} />
        <InfoRow label="Date" value={fmtDate(q.date || q.createdAt)} />
        <InfoRow label="Written by" value={q.createdByName} />
      </Card>
      <QuotationPrice q={q} />
      <QuotationText q={q} />

      <View style={s.actions}>
        <Button
          label="Open PDF"
          loading={busy === 'pdf'}
          onPress={() =>
            run('pdf', () =>
              openApiFile('/generate-quotation-pdf', `Quotation-${q.quoteId || id}.pdf`, {
                method: 'POST',
                body: { quotationId: id },
              }),
            )
          }
        />
        <Button
          label="Edit"
          variant="outline"
          onPress={() => navigation.navigate('QuotationForm', { id })}
        />
        {status === 'draft' && (
          <Button
            label="Mark as pending"
            variant="outline"
            loading={busy === 'pending'}
            onPress={() => run('pending', setStatus('PENDING'))}
          />
        )}
        {['draft', 'pending', 'rejected'].includes(status) && (
          <Button
            label="Approve"
            variant="success"
            loading={busy === 'approve'}
            onPress={() =>
              confirm(
                'Approve this quotation?',
                `This creates the project and its advance invoice, and emails ${
                  client?.name || 'the client'
                } their portal login.`,
                'Approve',
                () => run('approve', setStatus('APPROVED')),
                false,
              )
            }
          />
        )}
        {['draft', 'pending'].includes(status) && (
          <Button
            label="Reject"
            variant="destructive"
            loading={busy === 'reject'}
            onPress={() => run('reject', setStatus('REJECTED'))}
          />
        )}
        {status === 'approved' && (
          <>
            <Button
              label="Create project"
              variant="outline"
              loading={busy === 'convert'}
              onPress={() => run('convert', () => quotationActions.convert(id))}
            />
            <Button
              label="Send login mail"
              variant="outline"
              loading={busy === 'welcome'}
              onPress={() =>
                confirm(
                  'Send the login mail?',
                  `${client?.name || 'The client'} will be emailed their portal login.`,
                  'Send',
                  () => run('welcome', () => quotationActions.welcomeMail(id)),
                  false,
                )
              }
            />
            {(['email', 'whatsapp'] as const).map(ch => (
              <Button
                key={ch}
                label={`Welcome letter · ${ch === 'email' ? 'Email' : 'WhatsApp'}`}
                variant="outline"
                loading={busy === ch}
                onPress={() =>
                  confirm(
                    'Send the welcome letter?',
                    `It goes to ${client?.name || 'the client'} by ${ch}.`,
                    'Send',
                    () => run(ch, () => quotationActions.welcomeLetter(id, ch)),
                    false,
                  )
                }
              />
            ))}
          </>
        )}
      </View>
    </ScrollView>
  );
};

const s = StyleSheet.create({
  content: { padding: 16, paddingBottom: 60 },
  card: { marginBottom: 12 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 8 },
  title: { flex: 1, fontSize: 18, color: Colors.black },
  head: { fontSize: 13, fontWeight: '700', color: Colors.black, marginBottom: 8 },
  text: { fontSize: 14, color: Colors.gray700, lineHeight: 20 },
  flexText: { flex: 1, fontSize: 14, color: Colors.gray700 },
  line: { flexDirection: 'row', gap: 12, paddingVertical: 5 },
  total: {
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    marginTop: 4,
    paddingTop: 10,
    justifyContent: 'space-between',
  },
  totalText: { fontSize: 16, color: Colors.black },
  actions: { gap: 10, marginTop: 6 },
});

export default QuotationDetailScreen;
