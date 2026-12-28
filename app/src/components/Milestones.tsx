import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { milestonesAPI } from '../api';
import { Colors } from '../theme';
import { asList, confirm, daysUntil, fmtDate, fmtDateTime, idOf, openUrl, showError } from '../utils';
import { useTeam } from '../utils/lookups';
import { Button, Card, StatusBadge } from './common';
import { Field, FormSheet } from './ui';

const LABEL: Record<string, string> = {
  planned: 'Not started',
  'in-progress': 'In progress',
  submitted: 'Submitted',
  approved: 'Approved',
  revision: 'Changes asked',
};

/** One piece of project work. Owners do it, managers check it. */
export const MilestoneCard = ({
  m,
  canWork,
  canManage,
  onChanged,
}: {
  m: any;
  canWork: boolean;
  canManage: boolean;
  onChanged: () => void;
}) => {
  const team = useTeam();
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<'note' | 'submit' | 'reject' | 'edit' | null>(null);
  const status = m.status || 'planned';
  const left = daysUntil(m.dueDate);
  const late = status !== 'approved' && left !== null && left < 0;

  const act = async (data: any) => {
    await milestonesAPI.act(idOf(m), data);
    onChanged();
  };
  const tap = async (data: any) => {
    setBusy(true);
    try {
      await act(data);
    } catch (e) {
      showError(e, 'Not done');
    } finally {
      setBusy(false);
    }
  };

  const forms: Record<string, { title: string; fields: Field[]; initial: any; send: (v: any) => any }> = {
    note: {
      title: 'Add an update',
      fields: [{ name: 'note', label: 'What is done so far', type: 'multiline', required: true }],
      initial: { note: '' },
      send: v => ({ action: 'note', note: v.note }),
    },
    submit: {
      title: 'Submit for checking',
      fields: [
        { name: 'link', label: 'Link to the work', type: 'url', placeholder: 'https://' },
        { name: 'note', label: 'Note', type: 'multiline' },
      ],
      initial: { link: m.link || '', note: '' },
      send: v => ({ action: 'submit', ...v }),
    },
    reject: {
      title: 'Ask for changes',
      fields: [{ name: 'note', label: 'What needs to change', type: 'multiline', required: true }],
      initial: { note: '' },
      send: v => ({ action: 'reject', note: v.note }),
    },
    edit: {
      title: 'Edit milestone',
      fields: [
        {
          name: 'ownerId',
          label: 'Given to',
          type: 'select',
          options: [{ value: '', label: 'Nobody yet' }, ...team.options],
        },
        { name: 'dueDate', label: 'Due date', type: 'date' },
        { name: 'weight', label: 'Weight (1 to 100)', type: 'number', required: true },
      ],
      initial: {
        ownerId: m.ownerId || '',
        dueDate: m.dueDate || '',
        weight: String(m.weight || ''),
      },
      send: v => ({
        action: 'edit',
        ...v,
        dueDate: v.dueDate || '',
        ownerName: team.find(v.ownerId)?.name || '',
      }),
    },
  };
  const f = sheet ? forms[sheet] : null;

  return (
    <Card style={{ marginBottom: 12 }} padding={14}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{m.title}</Text>
          <Text style={s.sub}>
            {[m.projectTitle, m.ownerName || (canManage ? 'Nobody yet' : ''), m.weight && `${m.weight}%`]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {!!m.dueDate && (
            <Text style={[s.sub, late && { color: Colors.destructive }]}>
              Due {fmtDate(m.dueDate)}
              {late ? ` · ${-left!} days late` : ''}
            </Text>
          )}
        </View>
        <StatusBadge status={LABEL[status] || status} />
      </View>
      {!!m.link && (
        <Text style={s.link} onPress={() => openUrl(m.link)} numberOfLines={1}>
          {m.link}
        </Text>
      )}
      {asList(m.updates)
        .slice(-3)
        .map((u, i) => (
          <Text key={i} style={s.note}>
            {u.note}
            <Text style={s.when}>{`  ${fmtDateTime(u.at)}`}</Text>
          </Text>
        ))}
      <View style={s.row}>
        {canWork && ['planned', 'revision'].includes(status) && (
          <Button label="Start" size="sm" loading={busy} onPress={() => tap({ action: 'start' })} />
        )}
        {canWork && !['approved', 'submitted'].includes(status) && (
          <>
            <Button label="Add update" size="sm" variant="outline" onPress={() => setSheet('note')} />
            <Button label="Submit" size="sm" variant="success" onPress={() => setSheet('submit')} />
          </>
        )}
        {canManage && status === 'submitted' && (
          <>
            <Button
              label="Approve"
              size="sm"
              variant="success"
              loading={busy}
              onPress={() => tap({ action: 'approve' })}
            />
            <Button label="Ask changes" size="sm" variant="outline" onPress={() => setSheet('reject')} />
          </>
        )}
        {canManage && (
          <>
            <Button label="Edit" size="sm" variant="outline" onPress={() => setSheet('edit')} />
            <Button
              label="Delete"
              size="sm"
              variant="destructive"
              onPress={() =>
                confirm('Delete milestone?', m.title, 'Delete', () =>
                  milestonesAPI
                    .delete(idOf(m))
                    .then(onChanged)
                    .catch(e => showError(e, 'Not deleted')),
                )
              }
            />
          </>
        )}
      </View>
      {f && (
        <FormSheet
          visible
          title={f.title}
          fields={f.fields}
          initial={f.initial}
          onClose={() => setSheet(null)}
          onSubmit={v => act(f.send(v))}
        />
      )}
    </Card>
  );
};

const s = StyleSheet.create({
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 3 },
  link: { fontSize: 13, color: Colors.primary, marginTop: 8 },
  note: { fontSize: 13, color: Colors.gray700, marginTop: 6 },
  when: { fontSize: 11, color: Colors.mutedForeground },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
});
