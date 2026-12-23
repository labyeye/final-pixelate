import React, { useState } from 'react';
import { View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { expensesAPI, fixedExpensesAPI } from '../../api';
import { FilterChips, StatCard } from '../../components/common';
import { FormSheet, Option } from '../../components/ui';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import { asList, fmtDate, idOf, isoDay, money, shortMoney } from '../../utils';
import { useProjects, useTeam } from '../../utils/lookups';

const CATEGORIES: Option[] = [
  { value: 'salary', label: 'Salary' },
  { value: 'inventory', label: 'Inventory and stock' },
  { value: 'office', label: 'Office and rent' },
  { value: 'software', label: 'Software and subscriptions' },
  { value: 'marketing', label: 'Marketing and ads' },
  { value: 'utilities', label: 'Utilities and bills' },
  { value: 'travel', label: 'Travel' },
  { value: 'equipment', label: 'Equipment' },
  { value: 'freelancer', label: 'Freelancer' },
  { value: 'legal', label: 'Legal' },
  { value: 'food', label: 'Food and entertainment' },
  { value: 'miscellaneous', label: 'Other' },
];
const METHODS: Option[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank_transfer', label: 'Bank transfer' },
  { value: 'upi', label: 'UPI' },
  { value: 'credit_card', label: 'Credit card' },
  { value: 'debit_card', label: 'Debit card' },
  { value: 'cheque', label: 'Cheque' },
  { value: 'other', label: 'Other' },
];
const label = (o: Option[], v: string) => o.find(x => x.value === v)?.label || v;
const when = (e: any) => new Date(e.date || e.createdAt || 0).getTime();
const thisMonth = () => isoDay(new Date()).slice(0, 7);
const paidIn = (e: any, month: string) =>
  asList(e.payments).find(p => p.month === month && p.status === 'paid');
const MONTHS: Option[] = Array.from({ length: 13 }, (_, i) => {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() + 1 - i, 1);
  return {
    value: isoDay(d).slice(0, 7),
    label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
  };
});

const Everyday = () => {
  const team = useTeam();
  const projects = useProjects();
  const none = { value: '', label: 'None' };
  return (
    <ResourceScreen
      config={{
        queryKey: ['expenses'],
        noun: 'Expense',
        list: () => expensesAPI.getAll().then(r => asList(r.data).sort((a, b) => when(b) - when(a))),
        create: v => expensesAPI.create(v),
        update: (id, v) => expensesAPI.update(id, v),
        remove: id => expensesAPI.delete(id),
        fields: [
          { name: 'title', label: 'What was it for', required: true },
          { name: 'amount', label: 'Amount ₹', type: 'number', required: true },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'category', label: 'Category', type: 'select', options: CATEGORIES, required: true },
          { name: 'paymentMethod', label: 'Paid through', type: 'select', options: METHODS, required: true },
          {
            name: 'status',
            label: 'Status',
            type: 'select',
            required: true,
            options: [
              { value: 'paid', label: 'Paid' },
              { value: 'pending', label: 'Pending' },
              { value: 'cancelled', label: 'Cancelled' },
            ],
          },
          { name: 'vendor', label: 'Paid to' },
          { name: 'staffMemberId', label: 'Team member', type: 'select', options: [none, ...team.options] },
          { name: 'linkedProjectId', label: 'Project', type: 'select', options: [none, ...projects.options] },
          { name: 'reference', label: 'Reference' },
          { name: 'photo', label: 'Bill photo', type: 'image', imageSize: 1000 },
          { name: 'note', label: 'Note', type: 'multiline' },
        ],
        defaults: { date: isoDay(new Date()), category: 'office', paymentMethod: 'cash', status: 'paid' },
        title: e => e.title,
        subtitle: e =>
          [money(e.amount), label(CATEGORIES, e.category), fmtDate(e.date || e.createdAt), e.vendor]
            .filter(Boolean)
            .join(' · '),
        image: e => e.photo || undefined,
        badge: e => e.status || 'paid',
        filters: [{ value: 'all', label: 'All' }, ...CATEGORIES],
        matches: (e, f) => e.category === f,
        detail: e => [
          ['Amount', money(e.amount)],
          ['Date', fmtDate(e.date || e.createdAt)],
          ['Category', label(CATEGORIES, e.category)],
          ['Paid through', label(METHODS, e.paymentMethod)],
          ['Paid to', e.vendor],
          ['Team member', team.find(e.staffMemberId)?.name],
          ['Project', projects.find(e.linkedProjectId)?.title],
          ['Reference', e.reference],
          ['Note', e.note],
        ],
        header: list => {
          const paid = list.filter(e => !e.status || e.status === 'paid');
          const sum = (xs: any[]) => shortMoney(xs.reduce((n, e) => n + Number(e.amount || 0), 0));
          return (
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
              <StatCard
                label="This month"
                value={sum(paid.filter(e => isoDay(new Date(when(e))).startsWith(thisMonth())))}
              />
              <StatCard label="All time" value={sum(paid)} accent={Colors.warning} />
            </View>
          );
        },
      }}
    />
  );
};

const Fixed = () => {
  const qc = useQueryClient();
  const [paying, setPaying] = useState<any>(null);
  return (
    <>
      <ResourceScreen
        config={{
          queryKey: ['fixed-expenses'],
          noun: 'Fixed expense',
          list: () => fixedExpensesAPI.getAll().then(r => r.data),
          create: v => fixedExpensesAPI.create(v),
          update: (id, v) => fixedExpensesAPI.update(id, v),
          remove: id => fixedExpensesAPI.delete(id),
          fields: [
            { name: 'title', label: 'Name', required: true, placeholder: 'Office rent' },
            { name: 'amount', label: 'Amount every month ₹', type: 'number', required: true },
            { name: 'category', label: 'Category', type: 'select', options: CATEGORIES },
            { name: 'vendor', label: 'Paid to' },
            { name: 'paymentMethod', label: 'Paid through', type: 'select', options: METHODS },
            { name: 'logo', label: 'Logo', type: 'image', imageSize: 200 },
            { name: 'note', label: 'Note', type: 'multiline' },
            { name: 'active', label: 'Still running', type: 'switch' },
          ],
          defaults: { category: 'office', active: true },
          title: e => e.title,
          subtitle: e =>
            [`${money(e.amount)} a month`, label(CATEGORIES, e.category), e.vendor].filter(Boolean).join(' · '),
          image: e => e.logo || undefined,
          badge: e =>
            e.active === false ? 'Inactive' : paidIn(e, thisMonth()) ? 'Paid' : 'Pending',
          detail: e =>
            asList(e.payments)
              .filter(p => p.status === 'paid')
              .sort((a, b) => String(b.month).localeCompare(String(a.month)))
              .map(p => [
                label(MONTHS, p.month),
                [money(p.amount), p.paidDate && fmtDate(p.paidDate), p.transactionId].filter(Boolean).join(' · '),
              ]),
          actions: e =>
            e.active === false ? [] : [{ label: 'Record a month', onPress: () => setPaying(e) }],
          header: list => {
            const on = list.filter(e => e.active !== false);
            const sum = (xs: any[]) => shortMoney(xs.reduce((n, e) => n + Number(e.amount || 0), 0));
            return (
              <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                <StatCard label="Every month" value={sum(on)} />
                <StatCard
                  label="Left this month"
                  value={sum(on.filter(e => !paidIn(e, thisMonth())))}
                  accent={Colors.warning}
                />
              </View>
            );
          },
        }}
      />
      {paying && (
        <FormSheet
          visible
          title={paying.title}
          fields={[
            { name: 'month', label: 'Month', type: 'select', options: MONTHS, required: true },
            { name: 'amount', label: 'Amount ₹', type: 'number', required: true },
            { name: 'paidDate', label: 'Paid on', type: 'date', required: true },
            { name: 'paymentMethod', label: 'Paid through', type: 'select', options: METHODS },
            { name: 'invoiceNumber', label: 'Bill number' },
            { name: 'transactionId', label: 'Transaction ID' },
            { name: 'note', label: 'Note', hint: 'This also adds the payment to your expenses.' },
          ]}
          initial={{
            month: thisMonth(),
            amount: String(paying.amount || ''),
            paidDate: isoDay(new Date()),
            paymentMethod: paying.paymentMethod || '',
            invoiceNumber: '',
            transactionId: '',
            note: '',
          }}
          onClose={() => setPaying(null)}
          onSubmit={async v => {
            await fixedExpensesAPI.setPayment(idOf(paying), { ...v, status: 'paid' });
            ['fixed-expenses', 'expenses'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));
          }}
        />
      )}
    </>
  );
};

const ExpensesScreen = () => {
  const [tab, setTab] = useState('all');
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <FilterChips
          options={[
            { value: 'all', label: 'Expenses' },
            { value: 'fixed', label: 'Fixed expenses' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      {tab === 'all' ? <Everyday /> : <Fixed />}
    </View>
  );
};

export default ExpensesScreen;
