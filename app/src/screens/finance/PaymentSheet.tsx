import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { paymentsAPI } from '../../api';
import { Field, FormSheet } from '../../components/ui';
import { dayInput, idOf, invoiceDue, isoDay, money } from '../../utils';

const MODES = ['UPI', 'Bank Transfer', 'Cash', 'Cheque', 'Card', 'Other'].map(v => ({
  value: v,
  label: v,
}));

/** Add a payment, or edit one (`edit` holds its invoice and position). */
export const PaymentSheet = ({
  visible,
  onClose,
  invoice,
  invoices = [],
  edit,
}: {
  visible: boolean;
  onClose: () => void;
  invoice?: any;
  invoices?: any[];
  edit?: { invoiceId: string; index: number; payment: any } | null;
}) => {
  const qc = useQueryClient();
  const fields: Field[] = [
    {
      name: 'invoiceId',
      label: 'Invoice',
      type: 'select',
      required: true,
      show: () => !invoice && !edit,
      options: invoices
        .filter(i => invoiceDue(i) > 0)
        .map(i => ({
          value: idOf(i),
          label: `${i.invoiceNo || ''} · ${i.clientName || i.title || ''} · ${money(invoiceDue(i))} due`,
        })),
    },
    { name: 'amount', label: 'Amount ₹', type: 'number', required: true },
    { name: 'date', label: 'Date', type: 'date', required: true },
    { name: 'mode', label: 'Paid by', type: 'select', options: MODES, required: true },
    { name: 'remarks', label: 'Reference or note' },
  ];
  const p = edit?.payment;
  return (
    <FormSheet
      visible={visible}
      title={edit ? 'Edit payment' : 'Record payment'}
      fields={fields}
      initial={{
        invoiceId: invoice ? idOf(invoice) : '',
        amount: p ? String(p.amount) : invoice ? String(invoiceDue(invoice)) : '',
        date: p ? dayInput(p.date) : isoDay(new Date()),
        mode: p?.mode || 'UPI',
        remarks: p?.remarks || '',
      }}
      onClose={onClose}
      onSubmit={async v => {
        if (!(v.amount > 0)) throw new Error('Enter an amount above zero.');
        if (edit) await paymentsAPI.update(edit.invoiceId, edit.index, v);
        else await paymentsAPI.create({ ...v, invoiceId: invoice ? idOf(invoice) : v.invoiceId });
        await Promise.all([
          qc.invalidateQueries({ queryKey: ['invoices'] }),
          qc.invalidateQueries({ queryKey: ['invoice'] }),
        ]);
      }}
    />
  );
};
