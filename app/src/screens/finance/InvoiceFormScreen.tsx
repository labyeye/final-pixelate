import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { invoicesAPI } from '../../api';
import { Button, Card, LoadingSpinner, SectionHeader } from '../../components/common';
import { Field, FormFields, InfoRow, formProblem } from '../../components/ui';
import { Line, LineItems, emptyLine, linesProblem } from '../../components/ui/LineItems';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, dayInput, errorText, money } from '../../utils';
import { useClients, useProjects } from '../../utils/lookups';

const DEFAULT_HSN = '998314';

const InvoiceFormScreen = () => {
  const params = useRoute<RouteProp<AppStackParams, 'InvoiceForm'>>().params;
  const id = params?.id;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const clients = useClients();
  const projects = useProjects();

  const fields: Field[] = [
    { name: 'clientId', label: 'Client', type: 'select', options: clients.options, required: true },
    {
      name: 'projectId',
      label: 'Project',
      type: 'select',
      options: f => [
        { value: '', label: 'No project' },
        ...projects.items
          .filter(p => !f.clientId || String(p.clientId) === f.clientId)
          .map(p => ({ value: String(p._id || p.id), label: p.title || 'Untitled' })),
      ],
    },
    { name: 'dueDate', label: 'Due date', type: 'date', required: true },
    { name: 'renewalDate', label: 'Renewal date', type: 'date' },
  ];
  const money2: Field[] = [
    { name: 'discount', label: 'Discount ₹', type: 'number', placeholder: '0' },
    { name: 'applyGst', label: 'Add GST', type: 'switch' },
    { name: 'gstPercent', label: 'GST %', type: 'number', show: f => f.applyGst },
    {
      name: 'status',
      label: 'Status',
      type: 'select',
      show: () => !!id,
      options: ['DUE', 'DRAFT', 'PARTIAL', 'PAID', 'OVERDUE', 'CANCELLED'].map(v => ({
        value: v,
        label: v[0] + v.slice(1).toLowerCase(),
      })),
      hint: 'To record money received, use "Record payment" on the invoice.',
    },
  ];

  const [form, setForm] = useState<any>({
    clientId: '',
    projectId: params?.projectId || '',
    dueDate: '',
    renewalDate: '',
    discount: '',
    applyGst: true,
    gstPercent: '18',
    status: 'DUE',
  });
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { data: old, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => invoicesAPI.getById(id!).then(r => r.data),
    enabled: !!id,
  });
  useEffect(() => {
    if (!old) return;
    setForm({
      clientId: String(old.clientId || ''),
      projectId: String(old.projectId || ''),
      dueDate: dayInput(old.dueDate),
      renewalDate: dayInput(old.renewalDate),
      discount: String(old.discount || ''),
      applyGst: old.applyGst ?? Number(old.tax || 0) > 0,
      gstPercent: String(old.gstPercent ?? 18),
      status: String(old.status || 'DUE').toUpperCase(),
    });
    const rows = asList(old.lineItems);
    setLines(
      rows.length
        ? rows.map(l => ({
            ...emptyLine(),
            name: l.description || l.name || '',
            hsnCode: l.hsnCode || '',
            qty: String(l.quantity ?? 1),
            rate: String(l.price ?? l.rate ?? 0),
          }))
        : [{ ...emptyLine(), name: old.title || 'Services', rate: String(old.amount || 0) }],
    );
  }, [old]);

  const used = lines.filter(l => l.name.trim());
  const amount = used.reduce((n, l) => n + Number(l.qty || 0) * Number(l.rate || 0), 0);
  const discount = Math.max(0, Number(form.discount || 0));
  const taxable = Math.max(0, amount - discount);
  const tax = form.applyGst ? (taxable * Number(form.gstPercent || 0)) / 100 : 0;

  const save = async () => {
    const problem =
      formProblem([...fields, ...money2], form) ||
      linesProblem(lines) ||
      (amount <= 0 ? 'The total must be more than zero.' : null);
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      const c = clients.find(form.clientId);
      const data: any = {
        clientId: form.clientId,
        clientName: c?.name || old?.clientName || '',
        clientAddress: c?.address || '',
        clientCity: c?.city || '',
        clientState: c?.state || '',
        clientPin: c?.pin || '',
        clientGst: c?.gst || c?.gstin || c?.gstNumber || '',
        title: used[0].name.trim(),
        lineItems: used.map(l => ({
          description: l.name.trim(),
          hsnCode: l.hsnCode.trim() || DEFAULT_HSN,
          quantity: Number(l.qty || 1),
          price: Number(l.rate || 0),
          unit: 'Nos',
          discount: 0,
          amount: Number(l.qty || 1) * Number(l.rate || 0),
        })),
        hsnCode: used[0].hsnCode.trim() || DEFAULT_HSN,
        amount,
        discount,
        applyGst: !!form.applyGst,
        gstPercent: Number(form.gstPercent || 0),
        tax,
        dueDate: form.dueDate,
        renewalDate: form.renewalDate || null,
        ...(form.projectId ? { projectId: form.projectId } : {}),
      };
      if (id) await invoicesAPI.update(id, { ...data, status: form.status });
      // The server sets the invoice number and date.
      else await invoicesAPI.create({ ...data, status: 'DUE' });
      await qc.invalidateQueries({ queryKey: ['invoices'] });
      if (id) qc.invalidateQueries({ queryKey: ['invoice', id] });
      navigation.goBack();
    } catch (e) {
      setError(errorText(e, 'The invoice was not saved.'));
    } finally {
      setBusy(false);
    }
  };

  if (id && isLoading) return <LoadingSpinner />;
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
      >
        <FormFields fields={fields} form={form} onChange={setForm} />
        <SectionHeader title="Items" />
        <LineItems lines={lines} onChange={setLines} hsn />
        <FormFields fields={money2} form={form} onChange={setForm} />
        <Card style={{ marginBottom: 14 }} padding={14}>
          <InfoRow label="Items" value={money(amount)} />
          {discount > 0 && <InfoRow label="Discount" value={`− ${money(discount)}`} />}
          {form.applyGst && <InfoRow label="GST" value={money(tax)} />}
          <InfoRow label="Total" value={money(taxable + tax)} />
        </Card>
        {!!error && <Text style={{ color: Colors.destructive, marginBottom: 10 }}>{error}</Text>}
        <Button label={id ? 'Save changes' : 'Create invoice'} size="lg" loading={busy} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default InvoiceFormScreen;
