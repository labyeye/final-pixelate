import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { careersAPI } from '../../api';
import { Card, FilterChips, LoadingSpinner, SectionHeader, StatusBadge } from '../../components/common';
import { ErrorState, InfoRow } from '../../components/ui';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, fmtDate, idOf, openApiFile, openUrl, showError, titleCase } from '../../utils';

const APPLICATION_STATUSES = [
  'pending',
  'reviewing',
  'shortlisted',
  'interview',
  'offered',
  'hired',
  'joined',
  'rejected',
].map(value => ({
  value,
  label: titleCase(value),
}));

const resumeMime = (name = '') =>
  /\.docx$/i.test(name)
    ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    : /\.doc$/i.test(name)
      ? 'application/msword'
      : 'application/pdf';

const lines = (v: any): string[] => (Array.isArray(v) ? v : v ? String(v).split('\n') : []).filter(Boolean);

const CareerDetailScreen = () => {
  const { id } = useRoute<RouteProp<AppStackParams, 'CareerDetail'>>().params;
  const job = useQuery({ queryKey: ['career', id], queryFn: () => careersAPI.getById(id).then(r => r.data) });
  const apps = useQuery({
    queryKey: ['career-apps', id],
    queryFn: () => careersAPI.getApplications(id).then(r => r.data),
  });
  const qc = useQueryClient();
  const setStatus = (appId: string, status: string) =>
    careersAPI
      .setApplicationStatus(appId, status)
      .then(() => qc.invalidateQueries({ queryKey: ['career-apps', id] }))
      .catch(e => showError(e));
  if (job.isLoading) return <LoadingSpinner />;
  const j = job.data;
  if (!j) return <ErrorState error={job.error} onRetry={job.refetch} />;
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
      <Card style={s.card}>
        <View style={s.top}>
          <Text style={s.title}>{j.title}</Text>
          <StatusBadge status={j.status || 'active'} />
        </View>
        <InfoRow label="Department" value={titleCase(j.department)} />
        <InfoRow label="Place" value={j.location} />
        <InfoRow label="Type" value={j.type} />
        <InfoRow label="Experience" value={j.experience} />
        <InfoRow label="Salary" value={j.salaryType === 'unpaid' ? 'Unpaid' : j.salary} />
        <InfoRow label="Length" value={j.duration} />
        {!!j.description && <Text style={s.text}>{j.description}</Text>}
      </Card>
      {(
        [
          ['Requirements', j.requirements],
          ['Responsibilities', j.responsibilities],
        ] as [string, any][]
      ).map(([label, v]) =>
        lines(v).length ? (
          <Card key={label} style={s.card}>
            <Text style={s.head}>{label}</Text>
            {lines(v).map((l, i) => (
              <Text key={i} style={s.line}>
                • {l}
              </Text>
            ))}
          </Card>
        ) : null,
      )}
      <SectionHeader title={`Applications (${asList(apps.data).length})`} />
      {asList(apps.data).map((a, i) => (
        <Card key={idOf(a) || i} style={s.card} padding={14}>
          <Text style={s.head}>{a.name || a.applicantName || a.fullName}</Text>
          <InfoRow label="Email" value={a.email} />
          <InfoRow label="Phone" value={a.phone} />
          <InfoRow label="Applied" value={(a.appliedAt || a.createdAt) && fmtDate(a.appliedAt || a.createdAt)} />
          {!!(a.message || a.coverLetter) && <Text style={s.line}>{a.message || a.coverLetter}</Text>}
          {!!a.hasResume && (
            <Text
              style={s.link}
              onPress={() =>
                openApiFile(`/applications/${idOf(a)}/resume`, a.resumeName || 'resume.pdf', {
                  mime: resumeMime(a.resumeName),
                }).catch(e => showError(e))
              }>
              Open resume
            </Text>
          )}
          {!a.hasResume && !!(a.resumeUrl || a.resume) && (
            <Text style={s.link} onPress={() => openUrl(a.resumeUrl || a.resume)}>
              Open resume
            </Text>
          )}
          {!!a.portfolioUrl && (
            <Text style={s.link} onPress={() => openUrl(a.portfolioUrl)}>
              Open portfolio
            </Text>
          )}
          {!!a.linkedinUrl && (
            <Text style={s.link} onPress={() => openUrl(a.linkedinUrl)}>
              Open LinkedIn
            </Text>
          )}
          <View style={{ marginTop: 12 }}>
            <FilterChips
              options={APPLICATION_STATUSES}
              value={a.status || 'pending'}
              onChange={v => setStatus(idOf(a), v)}
            />
          </View>
        </Card>
      ))}
      {!asList(apps.data).length && <Text style={s.line}>No applications yet.</Text>}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  card: { marginBottom: 12 },
  top: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', marginBottom: 8 },
  title: { flex: 1, fontSize: 18, color: Colors.black },
  head: { fontSize: 15, color: Colors.black, marginBottom: 6 },
  text: { fontSize: 14, color: Colors.gray700, lineHeight: 21, marginTop: 10 },
  line: { fontSize: 14, color: Colors.gray700, lineHeight: 21 },
  link: { fontSize: 14, color: Colors.primary, marginTop: 8 },
});

export default CareerDetailScreen;
