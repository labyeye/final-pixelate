import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { projectsAPI } from '../../api';
import { Card, LoadingSpinner, SectionHeader } from '../../components/common';
import { Bar, ErrorState, SelectField } from '../../components/ui';
import { Colors } from '../../theme';
import { asList, fmtDate, idOf, normStatus, showError, titleCase } from '../../utils';
import { PROJECT_STATUSES } from '../resources';

const TimelineScreen = () => {
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['projects'], queryFn: () => projectsAPI.getAll().then(r => r.data) });
  if (q.isLoading) return <LoadingSpinner />;
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const stage = (p: any) =>
    PROJECT_STATUSES.find(v => normStatus(v) === normStatus(p.status)) || 'BACKLOG';
  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}
    >
      {PROJECT_STATUSES.map(st => {
        const list = asList(q.data).filter(p => stage(p) === st);
        return (
          <View key={st} style={{ marginBottom: 14 }}>
            <SectionHeader title={`${titleCase(st)} (${list.length})`} />
            {!list.length && <Text style={s.sub}>No projects here.</Text>}
            {list.map(p => (
              <Card
                key={idOf(p)}
                style={{ marginBottom: 12 }}
                padding={14}
                onPress={() => navigation.navigate('ProjectDetail', { id: idOf(p) })}
              >
                <Text style={s.title}>{p.title}</Text>
                <Text style={s.sub}>
                  {[p.clientName, p.deliveryDate && `delivery ${fmtDate(p.deliveryDate)}`].filter(Boolean).join(' · ')}
                </Text>
                <Bar value={Number(p.progress) || 0} />
                <View style={{ marginTop: 12 }}>
                  <SelectField
                    label="Move to"
                    value={st}
                    options={PROJECT_STATUSES.map(v => ({ value: v, label: titleCase(v) }))}
                    onChange={v => {
                      if (v !== st)
                        projectsAPI
                          .update(idOf(p), { status: v })
                          .then(() => qc.invalidateQueries({ queryKey: ['projects'] }))
                          .catch(e => showError(e, 'Not moved'));
                    }}
                  />
                </View>
              </Card>
            ))}
          </View>
        );
      })}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 3, marginBottom: 8 },
});

export default TimelineScreen;
