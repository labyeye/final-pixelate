import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supportAPI } from '../../api';
import { Button, Card, FilterChips, Input, LoadingSpinner, SectionHeader, StatusBadge } from '../../components/common';
import { ErrorState, InfoRow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, fmtDate, fmtDateTime, showError, titleCase } from '../../utils';
import { TICKET_STATUSES } from '../resources';

const SupportDetailScreen = () => {
  const { id } = useRoute<RouteProp<AppStackParams, 'SupportDetail'>>().params;
  const { user } = useAuth();
  const qc = useQueryClient();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: t, isLoading, error, refetch } = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => supportAPI.getById(id).then(r => r.data),
  });
  if (isLoading) return <LoadingSpinner />;
  if (!t) return <ErrorState error={error} onRetry={refetch} />;
  const status = t.status || 'new';

  const save = async (activity: any, extra: any = {}) => {
    setBusy(true);
    try {
      await supportAPI.update(id, {
        ...extra,
        activity: { user: user?.name || 'Staff', timestamp: new Date(), ...activity },
      });
      ['ticket', 'support-tickets', 'product-tickets'].forEach(k =>
        qc.invalidateQueries({ queryKey: [k] }),
      );
      return true;
    } catch (e) {
      showError(e);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <Card style={s.card}>
        <View style={s.top}>
          <Text style={s.title}>{t.title || t.subject}</Text>
          <StatusBadge status={status} />
        </View>
        <InfoRow label="Number" value={t.ticketNumber} />
        <InfoRow label="Client" value={t.client || t.clientName} />
        <InfoRow label="Priority" value={titleCase(t.priority)} />
        <InfoRow label="Category" value={t.category} />
        <InfoRow label="Assigned to" value={t.assignedTo} />
        <InfoRow label="Due" value={t.dueDate && fmtDate(t.dueDate)} />
        <Text style={s.text}>{t.description || t.message}</Text>
      </Card>
      <SectionHeader title="Status" />
      <FilterChips
        options={TICKET_STATUSES.map(v => ({ value: v, label: titleCase(v) }))}
        value={status}
        onChange={v => {
          if (v !== status && !busy)
            save(
              { type: 'status_change', message: `Status changed to ${titleCase(v)}`, oldValue: status, newValue: v },
              { status: v },
            );
        }}
      />
      <SectionHeader title="Activity" />
      {asList(t.activity).map((a, i) => (
        <Card key={i} style={s.card} padding={12}>
          <Text style={s.text2}>{a.message}</Text>
          <Text style={s.when}>{[a.user, fmtDateTime(a.timestamp)].filter(Boolean).join(' · ')}</Text>
        </Card>
      ))}
      <Input label="Add a reply" multiline value={text} onChangeText={setText} style={{ minHeight: 90, textAlignVertical: 'top' }} />
      <Button
        label="Send"
        loading={busy}
        disabled={!text.trim()}
        onPress={async () => {
          const ok = await save(
            { type: 'comment', message: text.trim() },
            status === 'new' ? { status: 'in_progress' } : {},
          );
          if (ok) setText('');
        }}
      />
    </ScrollView>
  );
};

const s = StyleSheet.create({
  card: { marginBottom: 12 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 8 },
  title: { flex: 1, fontSize: 18, color: Colors.black },
  text: { fontSize: 14, color: Colors.gray700, lineHeight: 21, marginTop: 10 },
  text2: { fontSize: 14, color: Colors.black, lineHeight: 20 },
  when: { fontSize: 11, color: Colors.mutedForeground, marginTop: 5 },
});

export default SupportDetailScreen;
