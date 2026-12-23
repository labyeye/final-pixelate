import React, { useState } from 'react';
import { Share, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accountsAPI } from '../../api';
import { Button, Card } from '../../components/common';
import { Field, FormSheet, Option, Sheet, InfoRow } from '../../components/ui';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, confirm, fmtDate, showError, titleCase } from '../../utils';

export const metaOptions = (xs: any): Option[] =>
  asList(xs).map(x => ({ value: String(x), label: String(x) }));

/** Price with GST for the plan size, where the product has a price list. */
const quote = (meta: any, employees: number, geo: boolean) => {
  const p = meta?.pricing;
  if (!p) return null;
  const base =
    p.flat != null
      ? p.flat
      : asList(p.slabs).find(x => employees <= x.maxEmployees)?.prices?.[geo ? 'geo' : 'normal'];
  return base == null ? null : Number(base) + Math.round(Number(base) * p.gstRate);
};

const createFields = (meta: any): Field[] => [
  { name: 'name', label: `${meta.accountLabel} name`, required: true },
  { name: 'adminName', label: 'Admin name', required: true },
  { name: 'phone', label: 'Phone', type: 'phone', required: true },
  { name: 'email', label: 'Login email', type: 'email', required: true },
  { name: 'password', label: 'Password', type: 'password', hint: 'Leave empty to make one automatically.' },
  meta.planOptions
    ? { name: 'plan', label: 'Plan', type: 'select', options: metaOptions(meta.planOptions) }
    : { name: 'plan', label: 'Plan name', hint: 'Leave empty for the usual name.' },
  ...asList(meta.limitFields).map(
    (l): Field => ({ name: `limit.${l.key}`, label: l.label, type: 'number' }),
  ),
  ...asList(meta.flagFields).map(
    (f): Field => ({ name: `flag.${f.key}`, label: f.label, type: 'switch' }),
  ),
  ...asList(meta.createExtraFields).map(
    (x): Field =>
      x.options
        ? { name: `extra.${x.key}`, label: x.label, type: 'select', options: metaOptions(x.options) }
        : { name: `extra.${x.key}`, label: x.label },
  ),
  ...(meta.supportsFree
    ? [{ name: 'free', label: meta.freeLabel || 'Free for life', type: 'switch' } as Field]
    : []),
  { name: 'months', label: 'Months of access', type: 'number', required: true },
  ...(meta.paymentStatusOptions || meta.pricing
    ? [
        {
          name: 'amountPaid',
          label: 'Amount paid ₹',
          type: 'number',
          show: (f: any) => !f.free,
          hint: meta.pricing
            ? 'Leave empty to use the plan price with GST.'
            : undefined,
        } as Field,
      ]
    : []),
];

/** Collects "limit.x" style fields back into { x: value }. */
export const pickPrefix = (values: any, prefix: string) =>
  Object.fromEntries(
    Object.entries(values)
      .filter(([k]) => k.startsWith(`${prefix}.`))
      .map(([k, v]) => [k.slice(prefix.length + 1), v]),
  );

const ProductAccountsScreen = () => {
  const { product } = useRoute<RouteProp<AppStackParams, 'ProductAccounts'>>().params;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const key = ['accounts', product];
  const { data } = useQuery({ queryKey: key, queryFn: () => accountsAPI.list(product).then(r => r.data) });
  const deletions = useQuery({
    queryKey: ['deletions', product],
    queryFn: () => accountsAPI.deletions(product).then(r => r.data),
    retry: false,
  });
  const meta = data?.meta;
  const [creating, setCreating] = useState(false);
  const [made, setMade] = useState<any>(null);
  const refresh = () =>
    ['accounts', 'deletions'].forEach(k => qc.invalidateQueries({ queryKey: [k, product] }));

  const initial = () => ({
    ...Object.fromEntries(createFields(meta).map(f => [f.name, f.type === 'switch' ? false : ''])),
    plan: meta.defaultPlan ?? meta.planOptions?.[0] ?? '',
    months: meta.pricing ? '12' : '1',
    ...Object.fromEntries(
      asList(meta.limitFields).map(l => [`limit.${l.key}`, String(meta.createLimitDefaults?.[l.key] ?? '')]),
    ),
    ...Object.fromEntries(asList(meta.flagFields).map(f => [`flag.${f.key}`, f.default ?? true])),
    ...Object.fromEntries(
      asList(meta.createExtraFields).map(x => [`extra.${x.key}`, x.options?.[0] ?? '']),
    ),
  });

  return (
    <>
      <ResourceScreen
        config={{
          queryKey: [...key, 'list'],
          noun: 'Account',
          list: () => accountsAPI.list(product).then(r => r.data.accounts),
          title: a => a.name,
          search: a => `${a.name} ${a.email} ${a.phone}`,
          subtitle: a =>
            [
              a.plan,
              a.validTill && `till ${fmtDate(a.validTill)}`,
              a.usage,
              a.lastLogin ? `login ${fmtDate(a.lastLogin)}` : 'never logged in',
              a.terms && a.terms !== 'n/a' && `terms ${a.terms}`,
            ]
              .filter(Boolean)
              .join(' · '),
          badge: a => a.status,
          filters: [
            { value: 'all', label: 'All' },
            ...[...new Set(asList(data?.accounts).map(a => a.status).filter(Boolean))].map(v => ({
              value: String(v),
              label: titleCase(v),
            })),
          ],
          matches: (a, f) => a.status === f,
          actions: a => [
            {
              label: 'Manage',
              onPress: () =>
                navigation.navigate('ProductAccountDetail', { product, id: a.id, name: a.name }),
            },
          ],
          header: () => (
            <>
              <Button
                label="+ Create account"
                disabled={!meta}
                onPress={() => setCreating(true)}
                style={{ marginBottom: 14 }}
              />
              {asList(deletions.data?.scheduled).map(r => (
                <Card key={r.id} style={s.danger} padding={12}>
                  <Text style={s.text}>
                    {r.name} will be deleted on {fmtDate(r.purgeAt)}
                  </Text>
                  <Button
                    label="Restore"
                    size="sm"
                    variant="outline"
                    style={{ marginTop: 8 }}
                    onPress={() =>
                      confirm(
                        'Restore this account?',
                        `${r.name} and its logins work again.`,
                        'Restore',
                        () => {
                          accountsAPI
                            .deletion(product, { action: 'restore', id: r.id })
                            .then(refresh)
                            .catch(e => showError(e, 'Not restored'));
                        },
                        false,
                      )
                    }
                  />
                </Card>
              ))}
            </>
          ),
        }}
      />
      {creating && meta && (
        <FormSheet
          visible
          title={`New ${String(meta.accountLabel).toLowerCase()}`}
          submitLabel="Create account"
          fields={createFields(meta)}
          initial={initial()}
          onClose={() => setCreating(false)}
          onSubmit={async (v, f) => {
            const limits = pickPrefix(v, 'limit');
            const flags = pickPrefix(v, 'flag') as Record<string, boolean>;
            const price = quote(meta, Number((limits as any).maxEmployees), !!flags[meta.pricing?.flag]);
            const { data: r } = await accountsAPI.create(product, {
              name: v.name,
              adminName: v.adminName,
              email: v.email,
              phone: v.phone,
              password: v.password,
              plan: v.plan,
              months: v.months,
              free: !!v.free,
              amountPaid: v.free ? 0 : String(f.amountPaid ?? '').trim() ? v.amountPaid : price ?? 0,
              limits,
              flags,
              extra: pickPrefix(v, 'extra'),
            });
            setMade(r);
            refresh();
          }}
        />
      )}
      <Sheet
        visible={!!made}
        title="Account created"
        onClose={() => setMade(null)}
        footer={
          <View style={{ gap: 8 }}>
            <Button
              label="Share login"
              onPress={() =>
                Share.share({ message: `Login: ${made.email}\nPassword: ${made.password}` }).catch(() => {})
              }
            />
            <Button label="Done" variant="outline" onPress={() => setMade(null)} />
          </View>
        }
      >
        {made && (
          <>
            <InfoRow label="Login" value={made.email} />
            <InfoRow label="Password" value={made.password} />
            <InfoRow label="Valid till" value={fmtDate(made.validTill)} />
            <InfoRow label="Welcome email" value={made.welcome?.email} />
            <InfoRow label="WhatsApp" value={made.welcome?.whatsapp} />
            <Text style={s.sub}>Save the password now. It is not shown again.</Text>
          </>
        )}
      </Sheet>
    </>
  );
};

const s = StyleSheet.create({
  danger: { marginBottom: 12, backgroundColor: '#FEF2F2' },
  text: { fontSize: 14, color: Colors.black },
  sub: { fontSize: 13, color: Colors.mutedForeground, marginTop: 10 },
});

export default ProductAccountsScreen;
