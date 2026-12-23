import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Card } from '../common';
import { Colors } from '../../theme';

const plain = (v: number) => new Intl.NumberFormat('en-IN').format(v);

/** Upright bars, one per period, with the value above each. */
export const Columns = ({
  title,
  data,
  format = plain,
  color = Colors.primary,
}: {
  title: string;
  data: [string, number][];
  format?: (v: number) => string;
  color?: string;
}) => {
  const max = Math.max(1, ...data.map(d => d[1]));
  const many = data.length > 12;
  return (
    <Card style={s.card} padding={14}>
      <Text style={s.title}>{title}</Text>
      <View style={[s.columns, many && { gap: 2 }]}>
        {data.map(([label, v], i) => (
          <View key={label + i} style={s.column} accessible accessibilityLabel={`${label}: ${format(v)}`}>
            {!many && (
              <Text style={s.value} numberOfLines={1} adjustsFontSizeToFit>
                {v ? format(v) : ''}
              </Text>
            )}
            <View style={[s.bar, { height: Math.max(2, (v / max) * 110), backgroundColor: color }]} />
            {(!many || i % Math.ceil(data.length / 6) === 0) && (
              <Text style={[s.axis, many && s.axisWide]} numberOfLines={1}>
                {label}
              </Text>
            )}
          </View>
        ))}
      </View>
    </Card>
  );
};

/** Sideways bars for "which has the most". */
export const Bars = ({
  title,
  rows,
  format = plain,
}: {
  title: string;
  rows: [string, number][];
  format?: (v: number) => string;
}) => {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return (
    <Card style={s.card} padding={14}>
      <Text style={s.title}>{title}</Text>
      {!rows.length && <Text style={s.axis}>No data</Text>}
      {rows.map(([label, v], i) => (
        <View key={label + i} style={s.row}>
          <View style={s.rowText}>
            <Text style={s.rowLabel} numberOfLines={1}>
              {label}
            </Text>
            <Text style={s.rowLabel}>{format(v)}</Text>
          </View>
          <View style={s.track}>
            <View style={[s.fill, { width: `${(v / max) * 100}%` }]} />
          </View>
        </View>
      ))}
    </Card>
  );
};

const s = StyleSheet.create({
  card: { marginBottom: 12 },
  title: { fontSize: 13, fontWeight: '700', color: Colors.black, marginBottom: 12 },
  columns: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 150 },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  bar: { width: '100%', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  value: { fontSize: 10, color: Colors.black, marginBottom: 3 },
  axis: { fontSize: 11, color: Colors.mutedForeground, marginTop: 4 },
  axisWide: { width: 44, textAlign: 'center', height: 14 },
  row: { marginBottom: 10 },
  rowText: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  rowLabel: { fontSize: 12, color: Colors.black, flexShrink: 1 },
  track: { height: 8, borderRadius: 4, backgroundColor: Colors.gray100, marginTop: 4 },
  fill: { height: 8, borderRadius: 4, backgroundColor: Colors.primary },
});
