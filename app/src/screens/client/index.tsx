import React, { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  deliverablesAPI,
  invoicesAPI,
  paymentsAPI,
  projectReviewAPI,
  projectsAPI,
  quotationsAPI,
  supportAPI,
  tasksAPI,
} from '../../api';
import {
  Button,
  Card,
  EmptyState,
  LoadingSpinner,
  SectionHeader,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { Bar, ErrorState, FormSheet, InfoRow, Sheet, pickImage } from '../../components/ui';
import { HomeHeader } from '../../components/ui/menu';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { useAuth } from '../../context/AuthContext';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import {
  asList,
  confirm,
  fmtDate,
  fmtDateTime,
  idOf,
  invoiceDue,
  invoicePaid,
  invoiceTotal,
  isBilled,
  money,
  normStatus,
  openUrl,
  quotationTotal,
  shortMoney,
  showError,
} from '../../utils';
import { InvoiceLines, shareInvoice } from '../finance/InvoiceDetailScreen';
import { QuotationPrice, QuotationText } from '../sales/QuotationDetailScreen';

const useList = (key: string, fn: () => Promise<any>) =>
  useQuery({ queryKey: [key], queryFn: () => fn().then(r => r.data) });
const useMyProjects = () => useList('projects', projectsAPI.getAll);
const useMyInvoices = () => useList('invoices', invoicesAPI.getAll);

const STAGES = ['Confirmed', 'Development', 'Testing', 'Delivered'];
export const stageOf = (p: any) => {
  const st = normStatus(p.status);
  if (st === 'completed') return 3;
  if (st === 'testing' || p.testStatus === 'APPROVED') return 2;
  return st === 'in progress' ? 1 : 0;
};

const Steps = ({ at }: { at: number }) => (
  <View style={s.steps} accessible accessibilityLabel={`Stage: ${STAGES[at]}`}>
    {STAGES.map((label, i) => (
      <View key={label} style={s.step}>
        <View style={[s.dot, i <= at && { backgroundColor: Colors.primary }]} />
        <Text style={[s.stepText, i === at && { color: Colors.primary }]}>{label}</Text>
      </View>
    ))}
  </View>
);

const ProjectCard = ({ p }: { p: any }) => {
  const navigation = useNavigation<any>();
  return (
    <Card style={s.card} onPress={() => navigation.navigate('ClientProject', { id: idOf(p) })}>
      <Text style={s.title}>{p.title}</Text>
      {!!p.deliveryDate && <Text style={s.sub}>Delivery {fmtDate(p.deliveryDate)}</Text>}
      <Steps at={stageOf(p)} />
      <Bar value={Number(p.progress) || 0} />
      <Text style={s.sub}>{Math.round(Number(p.progress) || 0)}% done</Text>
      {p.testStatus === 'WAITING' && <Text style={s.wait}>Waiting for you: check the test link</Text>}
    </Card>
  );
};

export const ClientHomeScreen = () => {
  const { user } = useAuth();
  const navigation = useNavigation<any>();
  const projects = useMyProjects();
  const invoices = useMyInvoices();
  const list = asList(projects.data);
  const due = asList(invoices.data).filter(isBilled).reduce((n, i) => n + invoiceDue(i), 0);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.background }} edges={['top']}>
      <HomeHeader title={`Hello, ${(user?.name || '').split(' ')[0]}`} />
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={
          <RefreshControl
            refreshing={projects.isRefetching}
            onRefresh={() => {
              projects.refetch();
              invoices.refetch();
            }}
          />
        }
      >
        <View style={s.stats}>
          <StatCard style={s.stat} label="Projects" value={list.length} onPress={() => navigation.navigate('ClientProjects')} />
          <StatCard style={s.stat} label="Invoices" value={asList(invoices.data).length} onPress={() => navigation.navigate('ClientInvoices')} />
          <StatCard style={s.stat} label="To pay" value={shortMoney(due)} accent={due ? Colors.warning : Colors.success} onPress={() => navigation.navigate('ClientInvoices')} />
        </View>
        <SectionHeader title="Your projects" />
        {projects.isLoading ? (
          <LoadingSpinner />
        ) : projects.error && !projects.data ? (
          <ErrorState error={projects.error} onRetry={projects.refetch} />
        ) : list.length ? (
          list.map(p => <ProjectCard key={idOf(p)} p={p} />)
        ) : (
          <EmptyState title="No projects yet" subtitle="Your projects show up here once they start." />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

export const ClientProjectsScreen = () => {
  const q = useMyProjects();
  if (q.isLoading) return <LoadingSpinner />;
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  return (
    <ScrollView
      contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}
    >
      {asList(q.data).map(p => (
        <ProjectCard key={idOf(p)} p={p} />
      ))}
      {!asList(q.data).length && (
        <EmptyState title="No projects yet" subtitle="Your projects show up here once they start." />
      )}
    </ScrollView>
  );
};

/** Sends a screenshot of a payment for one invoice. */
const ProofButton = ({ i }: { i: any }) => {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const proofs = useList('payment-proofs', paymentsAPI.proofs);
  const last = asList(proofs.data).find(p => String(p.invoiceId) === idOf(i));
  if (invoiceDue(i) <= 0 || normStatus(i.status) === 'cancelled') return null;
  if (last?.status === 'PENDING')
    return <Text style={s.wait}>Your payment screenshot is being checked.</Text>;
  const send = async () => {
    const img = await pickImage(1600);
    if (!img) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', { uri: img.uri, type: img.type, name: img.name } as any);
      form.append('invoiceId', idOf(i));
      form.append('amount', String(invoiceDue(i)));
      await paymentsAPI.uploadProof(form);
      await qc.invalidateQueries({ queryKey: ['payment-proofs'] });
      Alert.alert('Screenshot sent', 'We will check it and confirm.');
    } catch (e) {
      showError(e, 'Not sent');
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {last?.status === 'REJECTED' && (
        <Text style={s.bad}>Not verified{last.reason ? `: ${last.reason}` : ''}. Send it again.</Text>
      )}
      <Button label="I have paid, send screenshot" size="sm" loading={busy} onPress={send} style={{ marginTop: 10 }} />
    </>
  );
};

const InvoiceCard = ({ i, onOpen }: { i: any; onOpen: () => void }) => (
  <Card style={s.card} padding={14} onPress={onOpen}>
    <View style={s.top}>
      <Text style={[s.title, { flex: 1 }]}>{i.invoiceNo || i.title}</Text>
      <StatusBadge status={i.status || 'DUE'} />
    </View>
    <Text style={s.sub}>
      {[
        money(invoiceTotal(i)),
        invoiceDue(i) > 0 && `${money(invoiceDue(i))} due${i.dueDate ? ` by ${fmtDate(i.dueDate)}` : ''}`,
      ]
        .filter(Boolean)
        .join(' · ')}
    </Text>
    <ProofButton i={i} />
  </Card>
);

const InvoiceSheet = ({ i, onClose }: { i: any; onClose: () => void }) => (
  <Sheet visible={!!i} title={i?.invoiceNo || 'Invoice'} onClose={onClose}>
    {i && (
      <>
        <InfoRow label="For" value={i.title} />
        <InfoRow label="Date" value={fmtDate(i.createdAt)} />
        <InfoRow label="Due date" value={i.dueDate && fmtDate(i.dueDate)} />
        <View style={{ height: 12 }} />
        <InvoiceLines i={i} />
        {asList(i.paymentHistory).map((p, n) => (
          <InfoRow key={n} label={`Paid ${fmtDate(p.date)}`} value={[money(p.amount), p.mode].filter(Boolean).join(' · ')} />
        ))}
        <Button label="Share details" variant="outline" onPress={() => shareInvoice(i)} style={{ marginTop: 14 }} />
      </>
    )}
  </Sheet>
);

export const ClientInvoicesScreen = () => {
  const q = useMyInvoices();
  const [open, setOpen] = useState<any>(null);
  if (q.isLoading) return <LoadingSpinner />;
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const list = asList(q.data);
  const billed = list.filter(isBilled);
  const sum = (f: (i: any) => number) => shortMoney(billed.reduce((n, i) => n + f(i), 0));
  return (
    <>
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}
      >
        <View style={s.stats}>
          <StatCard style={s.stat} label="Billed" value={sum(invoiceTotal)} />
          <StatCard style={s.stat} label="Paid" value={sum(invoicePaid)} accent={Colors.success} />
          <StatCard style={s.stat} label="Due" value={sum(invoiceDue)} accent={Colors.warning} />
        </View>
        {list.map(i => (
          <InvoiceCard key={idOf(i)} i={i} onOpen={() => setOpen(i)} />
        ))}
        {!list.length && <EmptyState title="No invoices yet" subtitle="Your bills show up here." />}
      </ScrollView>
      <InvoiceSheet i={open} onClose={() => setOpen(null)} />
    </>
  );
};

export const ClientProjectScreen = () => {
  const { id } = useRoute<RouteProp<AppStackParams, 'ClientProject'>>().params;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const q = useMyProjects();
  const invoices = useMyInvoices();
  const files = useQuery({
    queryKey: ['deliverables', id],
    queryFn: () => deliverablesAPI.forProject(id).then(r => r.data),
  });
  const [asking, setAsking] = useState(false);
  const [open, setOpen] = useState<any>(null);
  if (q.isLoading) return <LoadingSpinner />;
  const p = asList(q.data).find(x => idOf(x) === id);
  if (!p) return <ErrorState error={q.error || new Error('This project was not found.')} onRetry={q.refetch} />;
  const bills = asList(invoices.data).filter(i => String(i.projectId) === id);
  const review = async (data: any) => {
    await projectReviewAPI(id, data);
    qc.invalidateQueries({ queryKey: ['projects'] });
  };
  return (
    <>
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}
      >
        <Card style={s.card}>
          <Text style={s.big}>{p.title}</Text>
          <Steps at={stageOf(p)} />
          <Bar value={Number(p.progress) || 0} />
          <Text style={s.sub}>{Math.round(Number(p.progress) || 0)}% done</Text>
          <InfoRow label="Delivery" value={p.deliveryDate && fmtDate(p.deliveryDate)} />
          <InfoRow label="Amount" value={p.amount ? money(p.amount) : null} />
        </Card>

        {!!p.testStatus && (
          <>
            <SectionHeader title={p.testStatus === 'WAITING' ? 'Waiting for you' : 'Testing'} />
            <Card style={s.card}>
              <Text style={s.title}>
                {p.testStatus === 'APPROVED'
                  ? 'You approved this project.'
                  : p.testStatus === 'CHANGES'
                  ? 'We are making the changes you asked for.'
                  : 'Please open the test link and check everything.'}
              </Text>
              {!!p.testUrl && (
                <Button label="Open test link" size="sm" variant="outline" style={{ marginTop: 10 }} onPress={() => openUrl(p.testUrl)} />
              )}
              {p.testStatus === 'WAITING' && (
                <View style={s.row}>
                  <Button
                    label="Approve"
                    size="sm"
                    variant="success"
                    onPress={() =>
                      confirm(
                        'Approve this project?',
                        'This tells us the work is complete.',
                        'Approve',
                        () => {
                          review({ action: 'approve' }).catch(e => showError(e, 'Not approved'));
                        },
                        false,
                      )
                    }
                  />
                  <Button label="Ask for changes" size="sm" variant="outline" onPress={() => setAsking(true)} />
                </View>
              )}
              {asList(p.revisions).map((r, i) => (
                <Text key={i} style={s.note}>
                  Change {i + 1}: {r.note}
                </Text>
              ))}
            </Card>
          </>
        )}

        <SectionHeader title="Your files" />
        <Card style={s.card} padding={14}>
          {asList(files.data).map(f => (
            <Text
              key={idOf(f)}
              style={[s.link, f.locked && { color: Colors.mutedForeground }]}
              onPress={f.locked ? undefined : () => openUrl(f.fileUrl)}
            >
              {f.title}
              {f.locked ? ' · opens after full payment' : ''}
            </Text>
          ))}
          {!asList(files.data).length && <Text style={s.sub}>Nothing shared yet.</Text>}
        </Card>

        {bills.length > 0 && <SectionHeader title="Payments" />}
        {bills.map(i => (
          <InvoiceCard key={idOf(i)} i={i} onOpen={() => setOpen(i)} />
        ))}
        <Button label="Need help?" variant="outline" onPress={() => navigation.navigate('ClientSupport')} />
      </ScrollView>
      <InvoiceSheet i={open} onClose={() => setOpen(null)} />
      <FormSheet
        visible={asking}
        title="Ask for changes"
        submitLabel="Send"
        fields={[{ name: 'note', label: 'What needs to change?', type: 'multiline', required: true }]}
        initial={{ note: '' }}
        onClose={() => setAsking(false)}
        onSubmit={v => review({ action: 'changes', note: v.note })}
      />
    </>
  );
};

export const ClientProgressScreen = () => {
  const projects = useMyProjects();
  const tasks = useList('tasks', tasksAPI.getAll);
  if (projects.isLoading) return <LoadingSpinner />;
  if (projects.error && !projects.data)
    return <ErrorState error={projects.error} onRetry={projects.refetch} />;
  const list = asList(projects.data);
  const todo = asList(tasks.data);
  return (
    <ScrollView
      contentContainerStyle={s.content}
      refreshControl={
        <RefreshControl
          refreshing={projects.isRefetching}
          onRefresh={() => {
            projects.refetch();
            tasks.refetch();
          }}
        />
      }
    >
      <View style={s.stats}>
        <StatCard style={s.stat} label="In progress" value={list.filter(p => stageOf(p) < 3).length} />
        <StatCard style={s.stat} label="Delivered" value={list.filter(p => stageOf(p) === 3).length} accent={Colors.success} />
      </View>
      {list.map(p => (
        <ProjectCard key={idOf(p)} p={p} />
      ))}
      {!list.length && <EmptyState title="Nothing running yet" subtitle="Progress shows up once work starts." />}
      {todo.length > 0 && (
        <>
          <SectionHeader
            title={`Tasks (${todo.filter(t => t.status === 'completed').length} of ${todo.length} done)`}
          />
          {todo.map(t => (
            <Card key={idOf(t)} style={s.card} padding={14}>
              <View style={s.top}>
                <Text style={[s.title, { flex: 1 }]}>{t.title}</Text>
                <StatusBadge status={t.status} />
              </View>
              {!!t.dueDate && <Text style={s.sub}>Due {fmtDate(t.dueDate)}</Text>}
            </Card>
          ))}
        </>
      )}
    </ScrollView>
  );
};

export const ClientQuotationsScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['quotations'],
      noun: 'Quotation',
      list: () => quotationsAPI.getAll().then(r => r.data),
      title: q => q.title || q.quoteId,
      subtitle: q => [q.quoteId, fmtDate(q.date || q.createdAt), money(quotationTotal(q))].filter(Boolean).join(' · '),
      badge: q => q.status,
      detail: q => [
        ['Number', q.quoteId],
        ['Date', fmtDate(q.date || q.createdAt)],
      ],
      detailExtra: q => (
        <View style={{ marginTop: 12 }}>
          <QuotationPrice q={q} />
          <QuotationText q={q} />
        </View>
      ),
      emptyHint: 'Quotations we send you show up here.',
    }}
  />
);

const CATEGORIES = ['General', 'Technical', 'Billing', 'Feature Request'];

export const ClientSupportScreen = () => {
  const { user } = useAuth();
  return (
    <ResourceScreen
      config={{
        queryKey: ['support-tickets'],
        noun: 'Request',
        list: () => supportAPI.getAll().then(r => r.data),
        create: v =>
          supportAPI.create({
            ...v,
            client: user?.name || '',
            clientId: user?.clientId,
            status: 'new',
            tags: [],
            activity: [
              {
                type: 'status_change',
                user: user?.name || 'Client',
                message: 'Ticket created',
                timestamp: new Date(),
                newValue: 'new',
              },
            ],
          }),
        fields: [
          { name: 'title', label: 'What is it about?', required: true },
          { name: 'description', label: 'Tell us more', type: 'multiline', required: true },
          { name: 'category', label: 'Type', type: 'select', options: CATEGORIES.map(v => ({ value: v, label: v })) },
          {
            name: 'priority',
            label: 'How urgent?',
            type: 'select',
            options: [
              { value: 'low', label: 'Can wait' },
              { value: 'medium', label: 'Normal' },
              { value: 'high', label: 'Soon' },
              { value: 'urgent', label: 'Urgent' },
            ],
          },
        ],
        defaults: { category: 'General', priority: 'medium' },
        // Tickets made on the website use subject and message.
        title: t => t.title || t.subject || 'Request',
        subtitle: t => [t.ticketNumber, t.category, fmtDate(t.createdAt)].filter(Boolean).join(' · '),
        badge: t => t.status || 'new',
        detail: t => [
          ['Details', t.description || t.message],
          ...asList(t.activity).map(a => [fmtDateTime(a.timestamp), `${a.user}: ${a.message}`] as [string, any]),
        ],
        emptyHint: 'Use + to ask us anything.',
      }}
    />
  );
};

const s = StyleSheet.create({
  content: { padding: 16, paddingBottom: 60 },
  card: { marginBottom: 14 },
  stats: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  stat: { minWidth: 0 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  big: { fontSize: 18, color: Colors.black },
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 5 },
  wait: { fontSize: 13, color: Colors.warning, marginTop: 8 },
  bad: { fontSize: 13, color: Colors.destructive, marginTop: 8 },
  note: { fontSize: 13, color: Colors.gray700, marginTop: 8 },
  link: { fontSize: 14, color: Colors.primary, paddingVertical: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  steps: { flexDirection: 'row', marginVertical: 12 },
  step: { flex: 1, alignItems: 'center', gap: 5 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: Colors.black },
  stepText: { fontSize: 10, color: Colors.mutedForeground },
});
