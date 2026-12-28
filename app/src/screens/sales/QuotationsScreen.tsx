import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';
import { TouchableOpacity } from 'react-native';
import { quotationsAPI } from '../../api';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import { fmtDate, idOf, money, normStatus, quotationTotal } from '../../utils';
import { useClients } from '../../utils/lookups';

const QuotationsScreen = () => {
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const clients = useClients();
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          hitSlop={10}
          accessibilityLabel="New quotation"
          onPress={() => navigation.navigate('QuotationForm', {})}
        >
          <Plus size={24} color={Colors.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);
  const client = (q: any) => clients.find(q.clientId)?.name || q.clientName || '';
  return (
    <ResourceScreen
      config={{
        queryKey: ['quotations'],
        noun: 'Quotation',
        list: () => quotationsAPI.getAll().then(r => r.data),
        remove: async id => {
          await quotationsAPI.delete(id);
          qc.invalidateQueries({ queryKey: ['trash'] });
        },
        title: q => q.title || q.quoteId || 'Quotation',
        subtitle: q =>
          [q.quoteId, client(q), fmtDate(q.date || q.createdAt), money(quotationTotal(q))]
            .filter(Boolean)
            .join(' · '),
        search: q => `${q.title} ${q.quoteId} ${client(q)}`,
        badge: q => q.status || 'DRAFT',
        filters: ['all', 'draft', 'pending', 'approved', 'rejected', 'converted'].map(v => ({
          value: v,
          label: v[0].toUpperCase() + v.slice(1),
        })),
        matches: (q, f) => normStatus(q.status || 'draft') === f,
        actions: q => [
          {
            label: 'Open',
            onPress: () => navigation.navigate('QuotationDetail', { id: idOf(q) }),
          },
          {
            label: 'Edit',
            onPress: () => navigation.navigate('QuotationForm', { id: idOf(q) }),
          },
        ],
        emptyHint: 'Use + at the top to write the first one.',
      }}
    />
  );
};

export default QuotationsScreen;
