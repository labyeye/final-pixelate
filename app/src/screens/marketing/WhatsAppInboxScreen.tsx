import React, { useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { whatsappAPI } from '../../api';
import { Badge, Card, EmptyState, LoadingSpinner, SearchBar } from '../../components/common';
import { ErrorState } from '../../components/ui';
import { Chat } from '../../components/ui/Chat';
import { Colors } from '../../theme';
import { asList, fmtDateTime } from '../../utils';

const WhatsAppInboxScreen = () => {
  const qc = useQueryClient();
  const [active, setActive] = useState<any>(null);
  const [search, setSearch] = useState('');
  const list = useQuery({
    queryKey: ['wa-inbox'],
    queryFn: () => whatsappAPI.getInbox().then(r => r.data),
    refetchInterval: 15000,
  });
  const thread = useQuery({
    queryKey: ['wa-inbox', active?.phone],
    queryFn: () => whatsappAPI.getThread(active.phone).then(r => r.data),
    enabled: !!active,
    refetchInterval: 10000,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['wa-inbox'] });
  if (list.isLoading) return <LoadingSpinner />;
  if (list.error && !list.data) return <ErrorState error={list.error} onRetry={list.refetch} />;
  if (active)
    return (
      <Chat
        name={active.contactName}
        phone={String(active.phone)}
        windowOpen={thread.data ? !!thread.data.windowOpen : true}
        messages={asList(thread.data?.messages).map((m, i) => ({
          id: String(m._id ?? i),
          mine: m.messageType === 'sent',
          text: m.message,
          at: m.timestamp,
          status: m.status,
        }))}
        onBack={() => setActive(null)}
        onSend={text =>
          whatsappAPI.reply({ phone: active.phone, contactName: active.contactName, text }).then(refresh)
        }
      />
    );
  const q = search.trim().toLowerCase();
  return (
    <FlatList
      data={asList(list.data?.conversations).filter(
        c => !q || `${c.contactName} ${c.phone}`.toLowerCase().includes(q),
      )}
      keyExtractor={c => String(c.phone)}
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} />}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Name or number" />
        </View>
      }
      ListEmptyComponent={<EmptyState title="No conversations" subtitle="WhatsApp messages from people show up here." />}
      renderItem={({ item: c }) => {
        const unread = Number(c.unreadCount ?? 0);
        return (
          <Card
            style={{ marginBottom: 12 }}
            padding={14}
            onPress={() => {
              setActive(c);
              if (unread) whatsappAPI.markRead(c.phone).then(refresh, () => {});
            }}
          >
            <View style={s.row}>
              <Text style={s.title}>{c.contactName || c.phone}</Text>
              {unread > 0 && <Badge label={String(unread)} />}
            </View>
            <Text style={s.sub} numberOfLines={2}>
              {c.lastMessage}
            </Text>
            <Text style={s.when}>{fmtDateTime(c.lastTimestamp)}</Text>
          </Card>
        );
      }}
    />
  );
};

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 15, color: Colors.black },
  sub: { fontSize: 13, color: Colors.gray700, marginTop: 3 },
  when: { fontSize: 11, color: Colors.mutedForeground, marginTop: 4 },
});

export default WhatsAppInboxScreen;
