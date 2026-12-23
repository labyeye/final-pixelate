import React from 'react';
import { TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Plus } from 'lucide-react-native';
import { bookingsAPI } from '../../api';
import { ResourceScreen, RowAction } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import { ask, asList, fmtDate, idOf, money, normStatus, titleCase } from '../../utils';

const STATUSES = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
const NEXT: Record<string, [string, string]> = {
  pending: ['confirmed', 'Confirm'],
  confirmed: ['in_progress', 'Start'],
  'in progress': ['completed', 'Complete'],
};

const BookingsScreen = () => {
  const navigation = useNavigation<any>();
  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity hitSlop={10} accessibilityLabel="New booking" onPress={() => navigation.navigate('BookingForm')}>
          <Plus size={24} color={Colors.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);
  const invoice = (b: any) => b.invoiceId || b.invoice?._id;
  return (
    <ResourceScreen
      config={{
        queryKey: ['bookings'],
        noun: 'Booking',
        list: () => bookingsAPI.getAll().then(r => r.data),
        title: b => b.title || 'Booking',
        subtitle: b =>
          [
            b.clientName || b.client?.name,
            asList(b.schedule)[0]?.date && fmtDate(asList(b.schedule)[0].date),
            money(b.totalAmount),
          ]
            .filter(Boolean)
            .join(' · '),
        badge: b => b.status || 'pending',
        filters: [{ value: 'all', label: 'All' }, ...STATUSES.map(v => ({ value: v, label: titleCase(v) }))],
        matches: (b, f) => normStatus(b.status || 'pending') === normStatus(f),
        detail: b => [
          ['Client', b.clientName || b.client?.name],
          ['Project', b.projectTitle || b.project?.title],
          ['Due date', b.dueDate && fmtDate(b.dueDate)],
          ...asList(b.schedule).map(
            d =>
              [
                fmtDate(d.date),
                [d.startTime && `${d.startTime} to ${d.endTime}`, d.venueName, d.venueAddress]
                  .filter(Boolean)
                  .join(' · ') || 'No venue yet',
              ] as [string, any],
          ),
          ...asList(b.items).map(
            i =>
              [`${i.name} × ${i.quantity}`, money(Number(i.quantity) * Number(i.rate))] as [string, any],
          ),
          ['Notes', b.notes],
        ],
        actions: b => {
          const st = normStatus(b.status || 'pending');
          const next = NEXT[st];
          const list: RowAction[] = [];
          if (next)
            list.push({
              label: next[1],
              variant: 'success',
              onPress: () => bookingsAPI.setStatus(idOf(b), next[0]),
            });
          if (invoice(b))
            list.push({
              label: 'Invoice',
              onPress: () => navigation.navigate('InvoiceDetail', { id: String(invoice(b)) }),
            });
          else if (st !== 'cancelled')
            list.push({ label: 'Make invoice', onPress: () => bookingsAPI.retryInvoice(idOf(b)) });
          if (!['completed', 'cancelled'].includes(st))
            list.push({
              label: 'Cancel',
              variant: 'destructive',
              onPress: () =>
                ask('Cancel this booking?', b.title, 'Cancel booking', () =>
                  bookingsAPI.setStatus(idOf(b), 'cancelled'),
                ),
            });
          return list;
        },
      }}
    />
  );
};

export default BookingsScreen;
