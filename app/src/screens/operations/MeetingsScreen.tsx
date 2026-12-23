import React, { useState } from 'react';
import { Text } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { meetingsAPI, usersAPI } from '../../api';
import { Card } from '../../components/common';
import { Field, FormSheet } from '../../components/ui';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import { ask, asList, dayInput, fmtDateTime, idOf, isoDay, normStatus, openUrl } from '../../utils';
import { useClients } from '../../utils/lookups';
import { useQueryClient } from '@tanstack/react-query';

const TIME = /^([01]?\d|2[0-3]):[0-5]\d$/;
const at = (day: string, time: string) => {
  if (!TIME.test(time)) throw new Error('Write the time like 15:30.');
  const [h, m] = time.split(':').map(Number);
  const [y, mo, d] = day.split('-').map(Number);
  return new Date(y, mo - 1, d, h, m);
};
const span = (v: any) => {
  const start = at(v.day, v.time);
  if (start.getTime() < Date.now()) throw new Error('Choose a time in the future.');
  return {
    startAt: start.toISOString(),
    endAt: new Date(start.getTime() + Number(v.minutes || 30) * 60000).toISOString(),
  };
};
const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

const when: Field[] = [
  { name: 'day', label: 'Date', type: 'date', required: true },
  { name: 'time', label: 'Time (24 hour)', required: true, placeholder: '15:30' },
  {
    name: 'minutes',
    label: 'Length',
    type: 'select',
    options: ['15', '30', '45', '60', '90', '120'].map(v => ({ value: v, label: `${v} minutes` })),
  },
];

const MeetingsScreen = () => {
  const qc = useQueryClient();
  const clients = useClients();
  const [syncError, setSyncError] = useState('');
  const [moving, setMoving] = useState<any>(null);
  const [closing, setClosing] = useState<any>(null);
  const staff = asList(
    useQuery({
      queryKey: ['user-directory'],
      queryFn: () => usersAPI.directory().then(r => r.data),
    }).data,
  ).filter(u => u.email);
  const refresh = () => qc.invalidateQueries({ queryKey: ['meetings'] });
  const upcoming = (m: any) =>
    normStatus(m.status) !== 'cancelled' &&
    normStatus(m.status) !== 'completed' &&
    new Date(m.endAt || m.startAt).getTime() > Date.now();

  return (
    <>
      <ResourceScreen
        config={{
          queryKey: ['meetings'],
          noun: 'Meeting',
          list: async () => {
            const { data } = await meetingsAPI.getAll(true);
            setSyncError(data?.syncError || '');
            return asList(data?.meetings).sort(
              (a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime(),
            );
          },
          create: v => {
            const c = clients.find(v.clientId);
            const extra = String(v.others || '')
              .split(/[\s,]+/)
              .filter(Boolean);
            const emails = [...new Set([...(v.people || []), ...(c?.email ? [c.email] : []), ...extra])];
            return meetingsAPI.create({
              title: v.title,
              agenda: v.agenda || '',
              ...span(v),
              emails,
              ...(c ? { clientId: v.clientId, clientName: c.name } : {}),
            });
          },
          fields: [
            { name: 'title', label: 'Title', required: true },
            ...when,
            {
              name: 'clientId',
              label: 'Client',
              type: 'select',
              options: [{ value: '', label: 'None' }, ...clients.options],
            },
            {
              name: 'people',
              label: 'Team',
              type: 'multiselect',
              options: staff.map(u => ({ value: u.email, label: u.name || u.email })),
            },
            { name: 'others', label: 'Other emails', placeholder: 'a@x.com, b@y.com' },
            {
              name: 'agenda',
              label: 'Agenda',
              type: 'multiline',
              hint: 'Everyone invited gets a calendar invite with the Meet link.',
            },
          ],
          defaults: { day: isoDay(new Date()), minutes: '30' },
          title: m => m.title || 'Meeting',
          subtitle: m => [fmtDateTime(m.startAt), m.clientName].filter(Boolean).join(' · '),
          badge: m => m.status || 'scheduled',
          filters: [
            { value: 'all', label: 'All' },
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'past', label: 'Past' },
          ],
          matches: (m, f) => upcoming(m) === (f === 'upcoming'),
          detail: m => [
            ['When', fmtDateTime(m.startAt)],
            ['Until', fmtDateTime(m.endAt)],
            ['Client', m.clientName],
            ['Agenda', m.agenda],
            ...asList(m.attendees).map(
              a => [a.response || 'invited', a.email] as [string, any],
            ),
            ['Notes', m.notes],
            ['To do', Array.isArray(m.actionItems) ? m.actionItems.join('\n') : m.actionItems],
          ],
          actions: m => [
            ...(m.meetLink && upcoming(m)
              ? [{ label: 'Join', variant: 'success' as const, onPress: () => openUrl(m.meetLink) }]
              : []),
            ...(upcoming(m)
              ? [
                  { label: 'Move', onPress: () => setMoving(m) },
                  {
                    label: 'Cancel',
                    variant: 'destructive' as const,
                    onPress: () =>
                      ask('Cancel this meeting?', 'Everyone invited is told.', 'Cancel meeting', () =>
                        meetingsAPI.update(idOf(m), { action: 'cancel' }),
                      ),
                  },
                ]
              : []),
            ...(!['cancelled', 'completed'].includes(normStatus(m.status))
              ? [{ label: 'Add notes', onPress: () => setClosing(m) }]
              : []),
          ],
          header: () =>
            syncError ? (
              <Card style={{ marginBottom: 12, backgroundColor: '#FFFBEB' }} padding={12}>
                <Text style={{ fontSize: 13, color: Colors.black }}>
                  Google Calendar did not sync: {syncError}
                </Text>
              </Card>
            ) : null,
        }}
      />
      {moving && (
        <FormSheet
          visible
          title="Move meeting"
          fields={when}
          initial={{
            day: dayInput(moving.startAt),
            time: hhmm(new Date(moving.startAt)),
            minutes: String(
              Math.round(
                (new Date(moving.endAt).getTime() - new Date(moving.startAt).getTime()) / 60000,
              ) || 30,
            ),
          }}
          onClose={() => setMoving(null)}
          onSubmit={async v => {
            await meetingsAPI.update(idOf(moving), { action: 'reschedule', ...span(v) });
            refresh();
          }}
        />
      )}
      {closing && (
        <FormSheet
          visible
          title="Finish meeting"
          fields={[
            { name: 'notes', label: 'What was decided', type: 'multiline' },
            { name: 'actionItems', label: 'What to do next', type: 'multiline' },
          ]}
          initial={{ notes: closing.notes || '', actionItems: closing.actionItems || '' }}
          onClose={() => setClosing(null)}
          onSubmit={async v => {
            await meetingsAPI.update(idOf(closing), { action: 'complete', ...v });
            refresh();
          }}
        />
      )}
    </>
  );
};

export default MeetingsScreen;
