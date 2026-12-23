import React, { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deliverablesAPI,
  invoicesAPI,
  milestonesAPI,
  projectReviewAPI,
  projectsAPI,
} from '../../api';
import {
  Button,
  Card,
  FilterChips,
  LoadingSpinner,
  SectionHeader,
  StatusBadge,
} from '../../components/common';
import { MilestoneCard } from '../../components/Milestones';
import { Bar, ErrorState, FormSheet, InfoRow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import {
  asList,
  confirm,
  fmtDate,
  idOf,
  invoiceDue,
  invoiceTotal,
  money,
  normStatus,
  openUrl,
  showError,
  titleCase,
} from '../../utils';
import { useClients, useTeam } from '../../utils/lookups';
import { PROJECT_STATUSES, projectForm, projectPayload, useProjectFields } from '../resources';

const TEMPLATES = [
  { value: 'full-stack', label: 'Full Stack' },
  { value: 'video', label: 'Video Editing' },
  { value: 'marketing', label: 'Digital Marketing' },
];

type SheetName = 'edit' | 'review' | 'milestone' | 'dates' | 'file';

const ProjectDetailScreen = () => {
  const { id } = useRoute<RouteProp<AppStackParams, 'ProjectDetail'>>().params;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const { user, isAdmin } = useAuth();
  const clients = useClients();
  const team = useTeam();
  const fields = useProjectFields();
  const [sheet, setSheet] = useState<SheetName | null>(null);

  const q = useQuery({
    queryKey: ['project', id],
    queryFn: () => projectsAPI.getById(id).then(r => r.data),
  });
  const work = useQuery({
    queryKey: ['milestones', id],
    queryFn: () => milestonesAPI.forProject(id).then(r => r.data),
  });
  const files = useQuery({
    queryKey: ['deliverables', id],
    queryFn: () => deliverablesAPI.forProject(id).then(r => r.data),
  });
  const invoices = useQuery({
    queryKey: ['invoices'],
    queryFn: () => invoicesAPI.getAll().then(r => r.data),
    enabled: isAdmin || user?.role === 'finance',
  });

  if (q.isLoading) return <LoadingSpinner />;
  const p = q.data;
  if (!p) return <ErrorState error={q.error} onRetry={q.refetch} />;

  const refresh = () =>
    [
      ['project', id],
      ['projects'],
      ['milestones', id],
      ['my-work'],
      ['deliverables', id],
    ].forEach(queryKey => qc.invalidateQueries({ queryKey }));
  const update = async (data: any) => {
    await projectsAPI.update(id, data);
    refresh();
  };
  const bills = asList(invoices.data).filter(i => String(i.projectId) === idOf(p));
  const items = asList(work.data?.items);
  const progress = items.length ? work.data?.progress : p.progress;
  const people = asList(p.assignees)
    .map(a => team.find(a?.id ?? a)?.name || a?.name)
    .filter(Boolean);
  const status = PROJECT_STATUSES.find(x => normStatus(x) === normStatus(p.status)) || 'BACKLOG';
  const addWork = (data: any) => milestonesAPI.add(id, data).then(refresh);

  return (
    <>
      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={refresh} />}
      >
        <Card style={s.card}>
          <View style={s.top}>
            <Text style={s.title}>{p.title || 'Project'}</Text>
            <StatusBadge status={p.status || 'BACKLOG'} />
          </View>
          <Text style={s.sub}>{Math.round(Number(progress) || 0)}% done</Text>
          <Bar value={Number(progress) || 0} />
          <View style={{ height: 10 }} />
          <InfoRow label="Client" value={clients.find(p.clientId)?.name || p.clientName} />
          <InfoRow label="Delivery" value={p.deliveryDate && fmtDate(p.deliveryDate)} />
          <InfoRow label="Amount" value={p.amount ? money(p.amount) : null} />
          <InfoRow label="Team" value={people.join(', ')} />
          <InfoRow label="Services" value={asList(p.services).map(x => x.name).filter(Boolean).join(', ')} />
          {!!p.workUrl && (
            <Text style={s.link} onPress={() => openUrl(p.workUrl)}>
              {p.workUrl}
            </Text>
          )}
          <View style={s.row}>
            <Button label="Edit" size="sm" variant="outline" onPress={() => setSheet('edit')} />
            <Button
              label="Delete"
              size="sm"
              variant="destructive"
              onPress={() =>
                confirm('Delete project?', `"${p.title}" will be deleted.`, 'Delete', () =>
                  projectsAPI
                    .delete(id)
                    .then(() => {
                      qc.invalidateQueries({ queryKey: ['projects'] });
                      navigation.goBack();
                    })
                    .catch(e => showError(e, 'Not deleted')),
                )
              }
            />
          </View>
        </Card>

        <SectionHeader title="Stage" />
        <FilterChips
          options={PROJECT_STATUSES.map(v => ({ value: v, label: titleCase(v) }))}
          value={status}
          onChange={v => {
            if (v !== status) update({ status: v }).catch(e => showError(e));
          }}
        />

        <SectionHeader title="Milestones" />
        {items.map(m => (
          <MilestoneCard
            key={idOf(m)}
            m={m}
            canManage={!!work.data?.canManage}
            canWork={!!work.data?.canManage || String(m.ownerId) === String(work.data?.me)}
            onChanged={refresh}
          />
        ))}
        {!items.length && !work.isLoading && <Text style={s.empty}>No milestones yet.</Text>}
        {work.data?.canManage && (
          <View style={[s.row, { marginBottom: 16 }]}>
            {!items.length &&
              TEMPLATES.map(t => (
                <Button
                  key={t.value}
                  label={`Use ${t.label}`}
                  size="sm"
                  variant="outline"
                  onPress={() => addWork({ template: t.value }).catch(e => showError(e))}
                />
              ))}
            <Button label="+ Milestone" size="sm" onPress={() => setSheet('milestone')} />
            <Button label="Dates" size="sm" variant="outline" onPress={() => setSheet('dates')} />
          </View>
        )}

        <SectionHeader title="Client testing" />
        <Card style={s.card} padding={14}>
          <InfoRow
            label="Status"
            value={
              (
                {
                  WAITING: 'Waiting for the client',
                  APPROVED: 'Client approved',
                  CHANGES: 'Client asked for changes',
                } as any
              )[p.testStatus] || 'Not sent yet'
            }
          />
          {!!p.testUrl && (
            <Text style={s.link} onPress={() => openUrl(p.testUrl)}>
              {p.testUrl}
            </Text>
          )}
          {asList(p.revisions).map((r, i) => (
            <Text key={i} style={s.note}>
              {r.note} · {fmtDate(r.at)}
            </Text>
          ))}
          <View style={s.row}>
            <Button
              label={p.testUrl ? 'Send again' : 'Send for testing'}
              size="sm"
              onPress={() => setSheet('review')}
            />
          </View>
        </Card>

        <SectionHeader title="Files shared with client" />
        <Card style={s.card} padding={14}>
          {asList(files.data).map(f => (
            <Text key={idOf(f)} style={s.link} onPress={() => openUrl(f.fileUrl)}>
              {f.title}
              {f.kind === 'final' ? ' · final, locked until paid' : ''}
            </Text>
          ))}
          {!asList(files.data).length && <Text style={s.empty}>Nothing shared yet.</Text>}
          <View style={s.row}>
            <Button label="+ Share a file" size="sm" onPress={() => setSheet('file')} />
          </View>
        </Card>

        {(isAdmin || user?.role === 'finance') && (
          <>
            <SectionHeader title="Invoices" />
            {bills.map(i => (
              <Card
                key={idOf(i)}
                style={s.card}
                padding={14}
                onPress={() => navigation.navigate('InvoiceDetail', { id: idOf(i) })}
              >
                <View style={s.top}>
                  <Text style={s.billTitle}>
                    {i.invoiceNo} · {money(invoiceTotal(i))}
                  </Text>
                  <StatusBadge status={i.status || 'DUE'} />
                </View>
                {invoiceDue(i) > 0 && <Text style={s.sub}>{money(invoiceDue(i))} due</Text>}
              </Card>
            ))}
            <Button
              label="+ Invoice"
              size="sm"
              variant="outline"
              onPress={() => navigation.navigate('InvoiceForm', { projectId: idOf(p) })}
            />
          </>
        )}
      </ScrollView>

      <FormSheet
        visible={sheet === 'edit'}
        title="Edit project"
        fields={fields}
        initial={{
          title: p.title || '',
          clientId: String(p.clientId || ''),
          deliveryDate: String(p.deliveryDate || '').slice(0, 10),
          amount: String(p.amount ?? ''),
          progress: String(p.progress ?? ''),
          workUrl: p.workUrl || '',
          ...projectForm(p),
        }}
        onClose={() => setSheet(null)}
        onSubmit={v => update(projectPayload(v, p))}
      />
      <FormSheet
        visible={sheet === 'review'}
        title="Send for testing"
        submitLabel="Send to the client"
        fields={[
          {
            name: 'testUrl',
            label: 'Test link',
            type: 'url',
            required: true,
            placeholder: 'https://',
            hint: 'The client gets this link and can approve it or ask for changes.',
          },
        ]}
        initial={{ testUrl: p.testUrl || p.workUrl || '' }}
        onClose={() => setSheet(null)}
        onSubmit={async v => {
          const { data } = await projectReviewAPI(id, { action: 'send', testUrl: v.testUrl });
          refresh();
          if (!data?.notified)
            Alert.alert(
              'Saved, but not sent on WhatsApp',
              'The client has no number, or has not messaged in the last 24 hours. Send them the link yourself.',
            );
        }}
      />
      <FormSheet
        visible={sheet === 'milestone'}
        title="New milestone"
        fields={[
          { name: 'title', label: 'Title', required: true },
          { name: 'weight', label: 'Weight (1 to 100)', type: 'number', required: true },
          { name: 'dueDate', label: 'Due date', type: 'date' },
          { name: 'ownerId', label: 'Given to', type: 'select', options: team.options },
        ]}
        initial={{ title: '', weight: '10', dueDate: '', ownerId: '' }}
        onClose={() => setSheet(null)}
        onSubmit={v =>
          addWork({
            ...v,
            dueDate: v.dueDate || '',
            ownerId: v.ownerId || '',
            ownerName: team.find(v.ownerId)?.name || '',
          })
        }
      />
      <FormSheet
        visible={sheet === 'dates'}
        title="Project dates"
        fields={[
          { name: 'startDate', label: 'Start date', type: 'date' },
          { name: 'deliveryDate', label: 'Delivery date', type: 'date' },
        ]}
        initial={{
          startDate: String(work.data?.startDate || '').slice(0, 10),
          deliveryDate: String(work.data?.deliveryDate || p.deliveryDate || '').slice(0, 10),
        }}
        onClose={() => setSheet(null)}
        onSubmit={v => addWork({ startDate: v.startDate || '', deliveryDate: v.deliveryDate || '' })}
      />
      <FormSheet
        visible={sheet === 'file'}
        title="Share a file"
        fields={[
          { name: 'title', label: 'Name', required: true },
          { name: 'fileUrl', label: 'Link', type: 'url', required: true, placeholder: 'https://' },
          {
            name: 'final',
            label: 'Final file',
            type: 'switch',
            hint: 'Opens for the client only after full payment.',
          },
        ]}
        initial={{ title: '', fileUrl: '', final: false }}
        onClose={() => setSheet(null)}
        onSubmit={async v => {
          await deliverablesAPI.create({
            projectId: id,
            title: v.title,
            fileUrl: v.fileUrl,
            status: 'client-review',
            kind: v.final ? 'final' : 'proof',
          });
          refresh();
        }}
      />
    </>
  );
};

const s = StyleSheet.create({
  content: { padding: 16, paddingBottom: 60 },
  card: { marginBottom: 14 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 6 },
  title: { flex: 1, fontSize: 18, color: Colors.black },
  billTitle: { flex: 1, fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginBottom: 5 },
  link: { fontSize: 14, color: Colors.primary, paddingVertical: 5 },
  note: { fontSize: 13, color: Colors.gray700, marginTop: 6 },
  empty: { fontSize: 13, color: Colors.mutedForeground, marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
});

export default ProjectDetailScreen;
