import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { TouchableOpacity } from 'react-native';
import { Plus } from 'lucide-react-native';
import { invoicesAPI } from '../../api';
import { StatCard } from '../../components/common';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import {
  fmtDate,
  idOf,
  invoiceDue,
  invoicePaid,
  invoiceTotal,
  isBilled,
  money,
  normStatus,
  shortMoney,
} from '../../utils';

const sum = (list: any[], f: (i: any) => number) => list.reduce((n, i) => n + f(i), 0);
const isLate = (i: any) =>
  invoiceDue(i) > 0 && !!i.dueDate && new Date(i.dueDate).getTime() < Date.now() - 86400000;

const InvoicingScreen = () => {
  const navigation = useNavigation<any>();
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          hitSlop={10}
          accessibilityLabel="New invoice"
          onPress={() => navigation.navigate('InvoiceForm', {})}
        >
          <Plus size={24} color={Colors.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);
  return (
    <ResourceScreen
      config={{
        queryKey: ['invoices'],
        noun: 'Invoice',
        list: () => invoicesAPI.getAll().then(r => r.data),
        remove: id => invoicesAPI.delete(id),
        removeNote: 'The invoice moves to Trash. You can restore it from there.',
        title: i => i.clientName || i.title || 'Invoice',
        subtitle: i =>
          [
            i.invoiceNo,
            money(invoiceTotal(i)),
            invoiceDue(i) > 0 ? `${money(invoiceDue(i))} due ${fmtDate(i.dueDate)}` : null,
          ]
            .filter(Boolean)
            .join(' · '),
        search: i => `${i.clientName} ${i.title} ${i.invoiceNo} ${i.projectTitle}`,
        badge: i => (isLate(i) ? 'OVERDUE' : i.status || 'DUE'),
        filters: ['all', 'due', 'overdue', 'partial', 'paid', 'draft', 'cancelled'].map(v => ({
          value: v,
          label: v[0].toUpperCase() + v.slice(1),
        })),
        matches: (i, f) =>
          f === 'due'
            ? invoiceDue(i) > 0
            : f === 'overdue'
            ? isLate(i)
            : normStatus(i.status) === f,
        header: list => {
          const billed = list.filter(isBilled);
          return (
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
              <StatCard style={{ minWidth: 0 }} label="Billed" value={shortMoney(sum(billed, invoiceTotal))} />
              <StatCard style={{ minWidth: 0 }} label="Paid" value={shortMoney(sum(billed, invoicePaid))} />
              <StatCard style={{ minWidth: 0 }} label="Due" value={shortMoney(sum(billed, invoiceDue))} />
            </View>
          );
        },
        actions: i => [
          { label: 'Open', onPress: () => navigation.navigate('InvoiceDetail', { id: idOf(i) }) },
          { label: 'Edit', onPress: () => navigation.navigate('InvoiceForm', { id: idOf(i) }) },
        ],
        emptyHint: 'Use + at the top to make the first one.',
      }}
    />
  );
};

export default InvoicingScreen;
