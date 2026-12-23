import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { emiAPI } from '../../api';
import { Button, StatCard } from '../../components/common';
import { Option } from '../../components/ui';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import { asList, confirm, fmtDate, idOf, isoDay, money, shortMoney, showError } from '../../utils';

const CATEGORIES: Option[] = [
  { value: 'equipment', label: 'Equipment and hardware' },
  { value: 'vehicle', label: 'Vehicle' },
  { value: 'software', label: 'Software or device' },
  { value: 'office', label: 'Office or property' },
  { value: 'camera', label: 'Camera and gear' },
  { value: 'other', label: 'Other' },
];
const METHODS: Option[] = [
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'upi', label: 'UPI' },
  { value: 'credit_card', label: 'Credit card' },
  { value: 'debit_card', label: 'Debit card' },
  { value: 'auto_debit', label: 'Auto debit' },
  { value: 'cheque', label: 'Cheque' },
];
const paidCount = (e: any) => asList(e.schedule).filter(r => r.status === 'paid').length;
const next = (e: any) => asList(e.schedule).find(r => r.status !== 'paid');

/** Marks one month paid or not paid, and closes the EMI after the last one. */
export const markMonth = (e: any, index: number, paid: boolean) => {
  const schedule = asList(e.schedule).map((r, i) =>
    i === index ? { ...r, status: paid ? 'paid' : 'pending', paidOn: paid ? isoDay(new Date()) : null } : r,
  );
  const paidMonths = schedule.filter(r => r.status === 'paid').length;
  return { schedule, paidMonths, status: paidMonths >= schedule.length ? 'completed' : 'active' };
};

const EMITrackerScreen = () => {
  const qc = useQueryClient();
  const mark = (e: any, i: number, paid: boolean) =>
    emiAPI
      .update(idOf(e), markMonth(e, i, paid))
      .then(() => qc.invalidateQueries({ queryKey: ['emi'] }))
      .catch(err => showError(err));
  return (
    <ResourceScreen
      config={{
        queryKey: ['emi'],
        noun: 'EMI',
        list: () => emiAPI.getAll().then(r => r.data),
        create: v => emiAPI.create(v),
        update: (id, v) => emiAPI.update(id, v),
        remove: id => emiAPI.delete(id),
        fields: [
          { name: 'itemName', label: 'What was bought', required: true },
          { name: 'category', label: 'Category', type: 'select', options: CATEGORIES },
          { name: 'vendor', label: 'Bought from' },
          { name: 'totalAmount', label: 'Total price ₹', type: 'number', required: true },
          { name: 'downPayment', label: 'Down payment ₹', type: 'number' },
          { name: 'emiAmount', label: 'EMI per month ₹', type: 'number', required: true },
          { name: 'totalMonths', label: 'Months', type: 'number', required: true },
          { name: 'interestRate', label: 'Interest %', type: 'number' },
          { name: 'startDate', label: 'Start date', type: 'date', required: true },
          { name: 'paymentMethod', label: 'Paid through', type: 'select', options: METHODS },
          { name: 'note', label: 'Note', type: 'multiline' },
        ],
        defaults: { category: 'equipment', paymentMethod: 'bank_transfer', startDate: isoDay(new Date()) },
        title: e => e.itemName,
        subtitle: e =>
          [
            `${money(e.emiAmount)} a month`,
            `${paidCount(e)} of ${asList(e.schedule).length || e.totalMonths || 0} paid`,
            next(e) && `next ${fmtDate(next(e).dueDate)}`,
          ]
            .filter(Boolean)
            .join(' · '),
        badge: e => e.status || 'active',
        header: list => {
          const active = list.filter(e => e.status !== 'completed');
          return (
            <View style={s.stats}>
              <StatCard label="EMI every month" value={shortMoney(active.reduce((n, e) => n + Number(e.emiAmount || 0), 0))} />
              <StatCard
                label="Still to pay"
                accent={Colors.warning}
                value={shortMoney(
                  active.reduce(
                    (n, e) =>
                      n +
                      asList(e.schedule)
                        .filter(r => r.status !== 'paid')
                        .reduce((t, r) => t + Number(r.amount || 0), 0),
                    0,
                  ),
                )}
              />
            </View>
          );
        },
        detail: e => [
          ['Bought from', e.vendor],
          ['Total price', money(e.totalAmount)],
          ['Down payment', money(e.downPayment)],
          ['Interest', e.interestRate ? `${e.interestRate}%` : null],
          ['Note', e.note],
        ],
        detailExtra: e => (
          <View style={{ marginTop: 14 }}>
            {asList(e.schedule).map((r, i) => {
              const paid = r.status === 'paid';
              return (
                <View key={i} style={s.month}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.title}>
                      {fmtDate(r.dueDate)} · {money(r.amount)}
                    </Text>
                    {paid && <Text style={s.sub}>Paid {fmtDate(r.paidOn)}</Text>}
                  </View>
                  <Button
                    label={paid ? 'Undo' : 'Mark paid'}
                    size="sm"
                    variant={paid ? 'outline' : 'success'}
                    onPress={() =>
                      paid
                        ? confirm('Mark as not paid?', fmtDate(r.dueDate), 'Not paid', () => {
                            mark(e, i, false);
                          })
                        : mark(e, i, true)
                    }
                  />
                </View>
              );
            })}
          </View>
        ),
      }}
    />
  );
};

const s = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  month: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  title: { fontSize: 14, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 2 },
});

export default EMITrackerScreen;
