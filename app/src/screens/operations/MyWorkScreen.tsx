import React, { useState } from 'react';
import { FlatList, RefreshControl } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { milestonesAPI } from '../../api';
import { EmptyState, FilterChips, LoadingSpinner } from '../../components/common';
import { MilestoneCard } from '../../components/Milestones';
import { ErrorState } from '../../components/ui';
import { asList, idOf } from '../../utils';

const MyWorkScreen = () => {
  const qc = useQueryClient();
  const [filter, setFilter] = useState('open');
  const q = useQuery({ queryKey: ['my-work'], queryFn: () => milestonesAPI.mine().then(r => r.data) });
  if (q.isLoading) return <LoadingSpinner />;
  if (q.error && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const items = asList(q.data).filter(m =>
    filter === 'open' ? m.status !== 'approved' : m.status === 'approved',
  );
  return (
    <FlatList
      data={items}
      keyExtractor={idOf}
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} />}
      ListHeaderComponent={
        <FilterChips
          options={[
            { value: 'open', label: 'To do' },
            { value: 'done', label: 'Approved' },
          ]}
          value={filter}
          onChange={setFilter}
        />
      }
      ListEmptyComponent={
        <EmptyState
          title={filter === 'open' ? 'Nothing to do right now' : 'Nothing approved yet'}
          subtitle="Work given to you on a project shows up here."
        />
      }
      renderItem={({ item }) => (
        <MilestoneCard
          m={item}
          canWork
          canManage={false}
          onChanged={() => {
            qc.invalidateQueries({ queryKey: ['my-work'] });
            qc.invalidateQueries({ queryKey: ['milestones'] });
          }}
        />
      )}
    />
  );
};

export default MyWorkScreen;
