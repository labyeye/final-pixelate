import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Button, Card, Input } from '../common';
import { Colors } from '../../theme';
import { money } from '../../utils';

export type Line = { name: string; hsnCode: string; qty: string; rate: string; tax: string };
export const emptyLine = (): Line => ({ name: '', hsnCode: '', qty: '1', rate: '', tax: '0' });
export const lineAmount = (l: Line) =>
  Number(l.qty || 0) * Number(l.rate || 0) * (1 + Number(l.tax || 0) / 100);
export const linesProblem = (lines: Line[]) =>
  !lines.some(l => l.name.trim())
    ? 'Add at least one item.'
    : lines.some(l => l.name.trim() && [l.qty, l.rate, l.tax].some(v => isNaN(Number(v))))
    ? 'Quantity, rate and tax must be numbers.'
    : null;

/** Rows for an invoice (HSN) or a quotation (tax per row). */
export const LineItems = ({
  lines,
  onChange,
  hsn,
  tax,
}: {
  lines: Line[];
  onChange: (l: Line[]) => void;
  hsn?: boolean;
  tax?: boolean;
}) => {
  const set = (i: number, patch: Partial<Line>) =>
    onChange(lines.map((l, n) => (n === i ? { ...l, ...patch } : l)));
  return (
    <View style={{ marginBottom: 12 }}>
      {lines.map((l, i) => (
        <Card key={i} style={{ marginBottom: 10 }} padding={12}>
          <View style={s.head}>
            <Text style={s.n}>Item {i + 1}</Text>
            <Text style={s.n}>{money(lineAmount(l))}</Text>
          </View>
          <Input value={l.name} onChangeText={name => set(i, { name })} placeholder="Description" />
          <View style={s.row}>
            <Input
              containerStyle={s.cell}
              label="Qty"
              keyboardType="decimal-pad"
              value={l.qty}
              onChangeText={qty => set(i, { qty })}
            />
            <Input
              containerStyle={s.wide}
              label="Rate ₹"
              keyboardType="decimal-pad"
              value={l.rate}
              onChangeText={rate => set(i, { rate })}
              placeholder="0"
            />
            {hsn && (
              <Input
                containerStyle={s.wide}
                label="HSN"
                value={l.hsnCode}
                onChangeText={hsnCode => set(i, { hsnCode })}
                placeholder="998314"
              />
            )}
            {tax && (
              <Input
                containerStyle={s.cell}
                label="Tax %"
                keyboardType="decimal-pad"
                value={l.tax}
                onChangeText={t => set(i, { tax: t })}
              />
            )}
          </View>
          {lines.length > 1 && (
            <TouchableOpacity
              onPress={() => onChange(lines.filter((_, n) => n !== i))}
              hitSlop={8}
            >
              <Text style={s.remove}>Remove item</Text>
            </TouchableOpacity>
          )}
        </Card>
      ))}
      <Button
        label="+ Add item"
        size="sm"
        variant="outline"
        onPress={() => onChange([...lines, emptyLine()])}
      />
    </View>
  );
};

const s = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  n: { fontSize: 12, color: Colors.mutedForeground },
  row: { flexDirection: 'row', gap: 8 },
  cell: { flex: 1 },
  wide: { flex: 1.6 },
  remove: { fontSize: 12, color: Colors.destructive },
});
