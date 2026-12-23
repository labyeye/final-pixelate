import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingsAPI } from '../../api';
import { Button, Card, Input, LoadingSpinner, SectionHeader } from '../../components/common';
import {
  DateField,
  ErrorState,
  Field,
  FormFields,
  InfoRow,
  MultiSelectField,
  SelectField,
  formProblem,
} from '../../components/ui';
import { Line, LineItems, emptyLine, linesProblem } from '../../components/ui/LineItems';
import { Colors } from '../../theme';
import { asList, errorText, idOf, money } from '../../utils';

type Day = {
  date: string;
  startTime: string;
  endTime: string;
  venueName: string;
  venueAddress: string;
  teamMemberIds: string[];
  inventory: { inventoryId: string; quantity: string }[];
};
const newDay = (): Day => ({
  date: '',
  startTime: '',
  endTime: '',
  venueName: '',
  venueAddress: '',
  teamMemberIds: [],
  inventory: [],
});
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const BookingFormScreen = () => {
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const o = useQuery({
    queryKey: ['booking-options'],
    queryFn: () => bookingsAPI.options().then(r => r.data),
  });
  const [form, setForm] = useState<any>({
    clientId: '',
    projectId: '',
    title: '',
    dueDate: '',
    discount: '',
    gstRate: '18',
    notes: '',
  });
  const [days, setDays] = useState<Day[]>([newDay()]);
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (o.isLoading) return <LoadingSpinner />;
  if (!o.data) return <ErrorState error={o.error} onRetry={o.refetch} />;
  const pick = (list: any[], label: (x: any) => string) =>
    asList(list).map(x => ({ value: String(x.id ?? x._id), label: label(x) }));
  const stock = pick(o.data.inventory, x => `${x.itemName} (${x.quantityAvailable} ${x.unit || ''})`);
  const services = asList(o.data.services);

  const top: Field[] = [
    { name: 'clientId', label: 'Client', type: 'select', required: true, options: pick(o.data.clients, x => x.name) },
    {
      name: 'projectId',
      label: 'Project',
      type: 'select',
      options: f => [
        { value: '', label: 'No project' },
        ...pick(
          asList(o.data.projects).filter(p => String(p.clientId) === f.clientId),
          x => x.title,
        ),
      ],
    },
    { name: 'title', label: 'Title', required: true, placeholder: 'Product shoot' },
    { name: 'dueDate', label: 'Payment due date', type: 'date', required: true },
  ];
  const last: Field[] = [
    { name: 'discount', label: 'Discount ₹', type: 'number', placeholder: '0' },
    { name: 'gstRate', label: 'GST %', type: 'number' },
    { name: 'notes', label: 'Notes', type: 'multiline' },
  ];
  const set = (i: number, patch: Partial<Day>) =>
    setDays(days.map((d, n) => (n === i ? { ...d, ...patch } : d)));

  const amount = lines.reduce((n, l) => n + Number(l.qty || 0) * Number(l.rate || 0), 0);
  const taxable = Math.max(0, amount - Number(form.discount || 0));
  const total = taxable * (1 + Number(form.gstRate || 0) / 100);

  const save = async () => {
    const dayProblem = days
      .map((d, i) =>
        !d.date
          ? `Choose a date for day ${i + 1}.`
          : (d.startTime || d.endTime) && !(TIME.test(d.startTime) && TIME.test(d.endTime))
          ? `Day ${i + 1}: write both times like 09:30, or leave both empty.`
          : null,
      )
      .find(Boolean);
    const problem = formProblem([...top, ...last], form) || dayProblem || linesProblem(lines);
    if (problem) return setError(problem);
    setBusy(true);
    setError('');
    const done = () => {
      ['bookings', 'invoices'].forEach(k => qc.invalidateQueries({ queryKey: [k] }));
      navigation.goBack();
    };
    try {
      await bookingsAPI.create({
        clientId: form.clientId,
        projectId: form.projectId || null,
        title: form.title.trim(),
        dueDate: form.dueDate,
        schedule: days.map(({ inventory, ...d }) => ({
          ...d,
          inventoryItems: inventory
            .filter(x => x.inventoryId)
            .map(x => ({ inventoryId: x.inventoryId, quantity: Number(x.quantity || 1) })),
        })),
        items: lines
          .filter(l => l.name.trim())
          .map(l => ({
            name: l.name.trim(),
            description: '',
            hsnCode: l.hsnCode.trim(),
            quantity: Number(l.qty || 1),
            rate: Number(l.rate || 0),
          })),
        discount: Number(form.discount || 0),
        gstRate: Number(form.gstRate || 0),
        notes: form.notes.trim(),
      });
      done();
    } catch (e: any) {
      // The booking itself was saved; only its invoice is missing.
      if (e?.response?.data?.invoiceRetryAvailable) {
        Alert.alert('Booking saved', 'Its invoice could not be made. Use "Make invoice" on the booking.');
        done();
      } else setError(errorText(e, 'The booking was not saved.'));
    } finally {
      setBusy(false);
    }
  };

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

        <SectionHeader title="Days" />
        {days.map((d, i) => (
          <Card key={i} style={{ marginBottom: 12 }} padding={12}>
            <DateField label={`Day ${i + 1}`} value={d.date} onChange={date => set(i, { date })} />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Input
                containerStyle={{ flex: 1 }}
                label="From"
                placeholder="09:30"
                value={d.startTime}
                onChangeText={startTime => set(i, { startTime })}
              />
              <Input
                containerStyle={{ flex: 1 }}
                label="To"
                placeholder="17:00"
                value={d.endTime}
                onChangeText={endTime => set(i, { endTime })}
              />
            </View>
            <Input label="Venue" value={d.venueName} onChangeText={venueName => set(i, { venueName })} />
            <Input
              label="Venue address"
              value={d.venueAddress}
              onChangeText={venueAddress => set(i, { venueAddress })}
            />
            <MultiSelectField
              label="Team"
              value={d.teamMemberIds}
              options={pick(o.data.teamMembers, x => x.name)}
              onChange={teamMemberIds => set(i, { teamMemberIds })}
            />
            {d.inventory.map((x, n) => (
              <View key={n} style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 2 }}>
                  <SelectField
                    label="Equipment"
                    value={x.inventoryId}
                    options={[{ value: '', label: 'None' }, ...stock]}
                    onChange={inventoryId =>
                      set(i, {
                        inventory: d.inventory.map((y, k) => (k === n ? { ...y, inventoryId } : y)),
                      })
                    }
                  />
                </View>
                <Input
                  containerStyle={{ flex: 1 }}
                  label="Qty"
                  keyboardType="number-pad"
                  value={x.quantity}
                  onChangeText={quantity =>
                    set(i, {
                      inventory: d.inventory.map((y, k) => (k === n ? { ...y, quantity } : y)),
                    })
                  }
                />
              </View>
            ))}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                label="+ Equipment"
                size="sm"
                variant="outline"
                onPress={() =>
                  set(i, { inventory: [...d.inventory, { inventoryId: '', quantity: '1' }] })
                }
              />
              {days.length > 1 && (
                <Button
                  label="Remove day"
                  size="sm"
                  variant="destructive"
                  onPress={() => setDays(days.filter((_, n) => n !== i))}
                />
              )}
            </View>
          </Card>
        ))}
        <Button label="+ Add day" size="sm" variant="outline" onPress={() => setDays([...days, newDay()])} />

        <View style={{ height: 16 }} />
        <SectionHeader title="Items" />
        {services.length > 0 && (
          <SelectField
            label="Add from services"
            value=""
            placeholder="Pick a service"
            options={services.map(x => ({ value: idOf(x), label: x.name }))}
            onChange={v => {
              const x = services.find(y => idOf(y) === v);
              if (!x) return;
              const line = { ...emptyLine(), name: x.name, hsnCode: x.hsnCode || '', rate: String(x.price || '') };
              setLines([...lines.filter(l => l.name.trim()), line]);
            }}
          />
        )}
        <LineItems lines={lines} onChange={setLines} hsn />
        <FormFields fields={last} form={form} onChange={setForm} />
        <Card style={{ marginBottom: 14 }} padding={14}>
          <InfoRow label="Items" value={money(amount)} />
          <InfoRow label="GST" value={money(total - taxable)} />
          <InfoRow label="Total" value={money(total)} />
        </Card>
        {!!error && <Text style={{ color: Colors.destructive, marginBottom: 10 }}>{error}</Text>}
        <Button label="Save booking" size="lg" loading={busy} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default BookingFormScreen;
