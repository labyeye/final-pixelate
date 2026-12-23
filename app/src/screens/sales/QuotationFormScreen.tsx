import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { modulesAPI, quotationsAPI } from '../../api';
import { Button, LoadingSpinner, SectionHeader } from '../../components/common';
import {
  Field,
  FormFields,
  emptyForm,
  formProblem,
  fromForm,
  toForm,
} from '../../components/ui';
import {
  Line,
  LineItems,
  emptyLine,
  lineAmount,
  linesProblem,
} from '../../components/ui/LineItems';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, errorText, isoDay, money, quotationRows } from '../../utils';
import { useClients } from '../../utils/lookups';

const QuotationFormScreen = () => {
  const id = useRoute<RouteProp<AppStackParams, 'QuotationForm'>>().params?.id;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const clients = useClients();
  const { data: moduleList } = useQuery({
    queryKey: ['modules'],
    queryFn: () => modulesAPI.getAll().then(r => r.data),
  });
  const modules = asList(moduleList);

  const top: Field[] = [
    { name: 'clientId', label: 'Client', type: 'select', options: clients.options, required: true },
    { name: 'title', label: 'Title', required: true },
    { name: 'subtitle', label: 'Subtitle' },
    { name: 'date', label: 'Date', type: 'date', required: true },
  ];
  const rest: Field[] = [
    { name: 'objective', label: 'Objective', type: 'multiline' },
    { name: 'purpose', label: 'Purpose', type: 'multiline' },
    { name: 'scope', label: 'Scope (one per line)', type: 'lines' },
    { name: 'deliverables', label: 'Deliverables (one per line)', type: 'lines' },
    {
      name: 'timelineText',
      label: 'Timeline (one per line)',
      type: 'lines',
      placeholder: 'Design | Wireframes and UI | 2 weeks',
      hint: 'Phase | description | duration',
    },
    {
      name: 'moduleNames',
      label: 'Modules',
      type: 'multiselect',
      options: modules.filter(m => m.name).map(m => ({ value: m.name, label: m.name })),
    },
    { name: 'paymentTerms', label: 'Payment terms', type: 'multiline' },
    { name: 'notes', label: 'Notes', type: 'multiline' },
  ];
  const fields = [...top, ...rest];

  const [form, setForm] = useState<any>({ ...emptyForm(fields), date: isoDay(new Date()) });
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const { data: old, isLoading } = useQuery({
    queryKey: ['quotation', id],
    queryFn: () => quotationsAPI.getById(id!).then(r => r.data),
    enabled: !!id,
  });
  useEffect(() => {
    if (!old) return;
    setForm({
      ...toForm(fields, old),
      timelineText: asList(old.timeline)
        .map(t => [t.phase, t.description, t.duration].map(x => x || '').join(' | '))
        .filter(t => t.replace(/[|\s]/g, ''))
        .join('\n'),
      moduleNames: asList(old.modules).map(m => m.moduleName).filter(Boolean),
    });
    const priced = asList(old.lineItems).filter(l => l.name || l.total);
    setLines(
      priced.length
        ? priced.map(l => ({
            ...emptyLine(),
            name: l.name || '',
            qty: String(l.qty ?? 1),
            rate: String(l.unitPrice ?? 0),
            tax: String(l.tax ?? 0),
          }))
        : quotationRows(old).length
        ? quotationRows(old).map(r => ({ ...emptyLine(), name: r.name, rate: String(r.amount) }))
        : [emptyLine()],
    );
    // Fill once, when the quotation arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [old]);

  const save = async () => {
    const problem = formProblem(fields, form) || linesProblem(lines);
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    try {
      const { timelineText, moduleNames, ...values } = fromForm(fields, form);
      const known = asList(old?.modules);
      const data = {
        ...values,
        timeline: timelineText.map((t: string) => {
          const [phase = '', description = '', duration = ''] = t.split('|').map(x => x.trim());
          return { phase, description, duration };
        }),
        modules: moduleNames.map(
          (name: string) =>
            known.find(m => m.moduleName === name) || {
              moduleName: name,
              description: modules.find(m => m.name === name)?.description || '',
              status: 'Planned',
            },
        ),
        lineItems: lines
          .filter(l => l.name.trim())
          .map(l => ({
            name: l.name.trim(),
            qty: Number(l.qty || 1),
            unitPrice: Number(l.rate || 0),
            tax: Number(l.tax || 0),
            total: lineAmount(l),
          })),
      };
      const { data: saved } = id
        ? await quotationsAPI.update(id, data)
        : await quotationsAPI.create({ ...data, services: [], status: 'DRAFT' });
      await qc.invalidateQueries({ queryKey: ['quotations'] });
      if (id) {
        qc.invalidateQueries({ queryKey: ['quotation', id] });
        navigation.goBack();
      } else navigation.replace('QuotationDetail', { id: String(saved._id || saved.id) });
    } catch (e) {
      setError(errorText(e, 'The quotation was not saved.'));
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
        <FormFields fields={top} form={form} onChange={setForm} />
        <SectionHeader title="Price" />
        <LineItems lines={lines} onChange={setLines} tax />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
          <Text style={{ fontSize: 16, color: Colors.black }}>Total</Text>
          <Text style={{ fontSize: 16, color: Colors.black }}>
            {money(lines.reduce((n, l) => n + lineAmount(l), 0))}
          </Text>
        </View>
        <SectionHeader title="Details" />
        <FormFields fields={rest} form={form} onChange={setForm} />
        {!!error && <Text style={{ color: Colors.destructive, marginBottom: 10 }}>{error}</Text>}
        <Button label={id ? 'Save changes' : 'Create quotation'} size="lg" loading={busy} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default QuotationFormScreen;
