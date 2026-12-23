import React from 'react';
import { FlatList, RefreshControl, Text } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsAPI } from '../../api';
import { Button, Card, EmptyState, LoadingSpinner } from '../../components/common';
import { ErrorState } from '../../components/ui';
import { Colors } from '../../theme';
import { asList, fmtDateTime, idOf, showError } from '../../utils';

const NotificationsScreen = () => {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsAPI.unread().then(r => r.data),
  });
  if (q.isLoading) return <LoadingSpinner />;
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const items = asList(q.data);
  const done = (p: Promise<any>) =>
    p
      .then(() => qc.invalidateQueries({ queryKey: ['notifications'] }))
      .catch(e => showError(e, 'Not marked'));
  return (
    <FlatList
      data={items}
      keyExtractor={idOf}
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}
      ListHeaderComponent={
        items.length ? (
          <Button
            label="Mark all as read"
            size="sm"
            variant="outline"
            style={{ marginBottom: 14 }}
            onPress={() => done(notificationsAPI.readAll())}
          />
        ) : undefined
      }
      ListEmptyComponent={<EmptyState title="Nothing new" subtitle="You have read everything." />}
      renderItem={({ item: n }) => (
        <Card style={{ marginBottom: 12 }} padding={14} onPress={() => done(notificationsAPI.read(idOf(n)))}>
          <Text style={{ fontSize: 15, color: Colors.black }}>{n.title || 'Notification'}</Text>
          {!!(n.message || n.body) && (
            <Text style={{ fontSize: 13, color: Colors.gray700, marginTop: 4 }}>{n.message || n.body}</Text>
          )}
          <Text style={{ fontSize: 11, color: Colors.mutedForeground, marginTop: 6 }}>
            {fmtDateTime(n.createdAt)} · tap to mark as read
          </Text>
        </Card>
      )}
    />
  );
};

export default NotificationsScreen;
