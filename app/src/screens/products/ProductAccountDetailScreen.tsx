import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accountsAPI } from '../../api';
import { Button, Card, LoadingSpinner, SectionHeader, StatusBadge } from '../../components/common';
import {
  ErrorState,
  Field,
  FormFields,
  FormSheet,
  formProblem,
  fromForm,
} from '../../components/ui';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, confirm, dayInput, fmtDate, fmtDateTime, showError } from '../../utils';
import { metaOptions, pickPrefix } from './ProductAccountsScreen';

const accountFields = (m: any): Field[] => [
  { name: 'name', label: 'Name', required: true },
  { name: 'phone', label: 'Owner phone', type: 'phone' },
  ...asList(m.accountExtraFields).map((x): Field => ({ name: `extra.${x.key}`, label: x.label })),
  {
    name: 'status',
    label: 'Status',
    type: 'select',
    options: metaOptions(m.accountStatusOptions),
    hint: m.accountStatusHint,
  },
];
const planFields = (m: any): Field[] => [
  m.planOptions
    ? { name: 'plan', label: 'Plan', type: 'select', options: metaOptions(m.planOptions) }
    : { name: 'plan', label: 'Plan name (internal)' },
  ...asList(m.limitFields).map((l): Field => ({ name: `limit.${l.key}`, label: l.label, type: 'number' })),
  ...asList(m.flagFields).map((f): Field => ({ name: `flag.${f.key}`, label: f.label, type: 'switch' })),
  ...(m.subscriptionStatusOptions ? [{ name: 'startDate', label: 'Start', type: 'date' } as Field] : []),
  { name: 'validTill', label: 'Valid till', type: 'date' },
  ...(m.subscriptionStatusOptions
    ? ([
        { name: 'status', label: 'Subscription status', type: 'select', options: metaOptions(m.subscriptionStatusOptions) },
        { name: 'isTrial', label: 'Trial', type: 'switch' },
      ] as Field[])
    : []),
  ...(m.paymentStatusOptions
    ? ([
        { name: 'paymentStatus', label: 'Payment', type: 'select', options: metaOptions(m.paymentStatusOptions) },
        { name: 'amountPaid', label: 'Amount paid ₹', type: 'number' },
      ] as Field[])
    : []),
  { name: 'customPlanName', label: 'Plan name the customer sees', hint: 'Leave empty for the usual name.' },
  {
    name: 'customFeatures',
    label: 'Features on their billing page (one per line)',
    type: 'multiline',
    hint: 'Leave empty for the usual list.',
  },
];
const prefixed = (prefix: string, obj: any, text = true) =>
  Object.fromEntries(
    Object.entries(obj || {}).map(([k, v]) => [`${prefix}.${k}`, text ? String(v ?? '') : !!v]),
  );

const ProductAccountDetailScreen = () => {
  const { product, id, name } = useRoute<RouteProp<AppStackParams, 'ProductAccountDetail'>>().params;
  const navigation = useNavigation<any>();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['account', product, id],
    queryFn: () => accountsAPI.get(product, id).then(r => r.data),
  });
  const m = q.data?.meta;
  const credits = useQuery({
    queryKey: ['credits', product, id],
    queryFn: () => accountsAPI.credits(product, id).then(r => r.data),
    enabled: !!m?.supportsCredits,
  });
  const deletion = useQuery({
    queryKey: ['deletions', product, id],
    queryFn: () => accountsAPI.deletions(product, id).then(r => r.data),
    retry: false,
  });
  const [acc, setAcc] = useState<any>(null);
  const [sub, setSub] = useState<any>(null);
  const [busy, setBusy] = useState('');
  const [sheet, setSheet] = useState<
    { kind: 'user' | 'credits' | 'soft' | 'hard' } | { kind: 'password' | 'role'; user: any } | null
  >(null);

  useEffect(() => {
    if (!q.data?.account) return;
    const { account: a, subscription, meta } = q.data;
    const x = subscription || {};
    setAcc({
      name: a.name || '',
      phone: a.phone || '',
      status: a.status || '',
      ...Object.fromEntries(asList(meta?.accountExtraFields).map(f => [`extra.${f.key}`, a[f.key] || ''])),
    });
    setSub({
      plan: x.plan || '',
      startDate: dayInput(x.startDate),
      validTill: dayInput(x.validTill),
      status: x.status || '',
      isTrial: !!x.isTrial,
      paymentStatus: x.paymentStatus || '',
      amountPaid: String(x.amountPaid ?? ''),
      customPlanName: x.customPlanName || '',
      customFeatures: asList(x.customFeatures).join('\n'),
      ...prefixed('limit', x.limits),
      ...prefixed('flag', x.flags, false),
    });
  }, [q.data]);

  if (q.isLoading) return <LoadingSpinner />;
  if (!q.data?.account) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!acc || !sub) return <LoadingSpinner />;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['account', product, id] });
    qc.invalidateQueries({ queryKey: ['accounts', product] });
    qc.invalidateQueries({ queryKey: ['credits', product, id] });
  };
  const run = async (key: string, done: string, fn: () => Promise<any>) => {
    setBusy(key);
    try {
      const r = await fn();
      refresh();
      const pw = r?.data?.password;
      Alert.alert(done, pw ? `Password: ${pw}\nSave it now, it is not shown again.` : undefined);
    } catch (e) {
      showError(e, 'Not saved');
    } finally {
      setBusy('');
    }
  };
  const saveAccount = () => {
    const fields = accountFields(m);
    const problem = formProblem(fields, acc);
    if (problem) return Alert.alert('Check the form', problem);
    const v = fromForm(fields, acc);
    run('acc', 'Saved', () =>
      accountsAPI.update(product, id, {
        name: v.name,
        phone: v.phone,
        status: v.status,
        extra: pickPrefix(v, 'extra'),
      }),
    );
  };
  const savePlan = () => {
    const fields = planFields(m);
    const problem = formProblem(fields, sub);
    if (problem) return Alert.alert('Check the form', problem);
    const v = fromForm(fields, sub);
    const plain = Object.fromEntries(Object.entries(v).filter(([k]) => !k.includes('.')));
    run('sub', 'Subscription saved', () =>
      accountsAPI.setSubscription(product, id, {
        ...q.data.subscription,
        ...plain,
        limits: { ...q.data.subscription?.limits, ...pickPrefix(v, 'limit') },
        flags: { ...q.data.subscription?.flags, ...pickPrefix(v, 'flag') },
      }),
    );
  };
  const c = credits.data?.credits;
  const pv = deletion.data?.preview;
  const accountName = q.data.account.name || name;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <SectionHeader title={m.accountLabel || 'Account'} />
        <Text style={s.sub}>Owner login: {q.data.account.email || 'Not set'}</Text>
        <FormFields fields={accountFields(m)} form={acc} onChange={setAcc} />
        <Button label="Save details" loading={busy === 'acc'} onPress={saveAccount} style={s.gap} />

        <SectionHeader title="Subscription" />
        <FormFields fields={planFields(m)} form={sub} onChange={setSub} />
        <Button label="Save subscription" loading={busy === 'sub'} onPress={savePlan} style={s.gap} />

        {m.supportsCredits && credits.data && (
          <>
            <SectionHeader title="WhatsApp credits" />
            <Card style={s.card} padding={14}>
              {c?.metered ? (
                <>
                  <Text style={[s.title, c.low && { color: Colors.destructive }]}>
                    {c.total} left{c.low ? ' · low' : ''}
                  </Text>
                  <Text style={s.sub}>
                    {c.balance} paid, {c.bonus} bonus
                    {c.bonusExpiresAt ? ` till ${fmtDate(c.bonusExpiresAt)}` : ''}
                  </Text>
                </>
              ) : (
                <Text style={s.sub}>WhatsApp is free for this company. Adding credits starts counting them.</Text>
              )}
              <Button label="Add or set credits" size="sm" variant="outline" style={{ marginTop: 10 }} onPress={() => setSheet({ kind: 'credits' })} />
              {asList(credits.data.log)
                .slice(0, 10)
                .map((r, i) => (
                  <Text key={i} style={s.log}>
                    {[
                      `${r.credits > 0 ? '+' : ''}${r.credits}`,
                      r.type,
                      r.event,
                      r.note,
                      fmtDateTime(r.at),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                ))}
            </Card>
          </>
        )}

        <SectionHeader title={`Logins (${asList(q.data.users).length})`} />
        {asList(q.data.users).map(u => {
          const on = u.status === 'active';
          return (
            <Card key={u.id} style={s.card} padding={14}>
              <View style={s.row}>
                <Text style={[s.title, { flex: 1 }]}>
                  {u.name}
                  {u.isOwner ? ' · owner' : ''}
                </Text>
                <StatusBadge status={u.status || 'active'} />
              </View>
              <Text style={s.sub}>{[u.email, u.role, u.terms && `terms ${u.terms}`].filter(Boolean).join(' · ')}</Text>
              <View style={s.row}>
                <Button label="Role" size="sm" variant="outline" onPress={() => setSheet({ kind: 'role', user: u })} />
                <Button label="Password" size="sm" variant="outline" onPress={() => setSheet({ kind: 'password', user: u })} />
                <Button
                  label={on ? 'Turn off' : 'Turn on'}
                  size="sm"
                  variant="outline"
                  loading={busy === u.id}
                  onPress={() =>
                    run(u.id, on ? 'Login turned off' : 'Login turned on', () =>
                      accountsAPI.updateUser(product, u.id, { status: on ? 'inactive' : 'active' }),
                    )
                  }
                />
                {!u.isOwner && (
                  <Button
                    label="Delete"
                    size="sm"
                    variant="destructive"
                    onPress={() =>
                      confirm('Delete this login?', `${u.email} can no longer sign in. This cannot be undone.`, 'Delete', () => {
                        run(u.id, 'Login deleted', () => accountsAPI.removeUser(product, u.id));
                      })
                    }
                  />
                )}
              </View>
            </Card>
          );
        })}
        <Button label="+ Add login" variant="outline" onPress={() => setSheet({ kind: 'user' })} style={s.gap} />

        {deletion.data?.enabled && (
          <>
            <SectionHeader title="Delete account" />
            <Card style={[s.card, { backgroundColor: '#FEF2F2' }]} padding={14}>
              {pv && (
                <Text style={s.sub}>
                  This removes {pv.logins} logins, {pv.employees} employees and all their records.
                </Text>
              )}
              <View style={s.row}>
                <Button label="Delete in 30 days" size="sm" variant="outline" disabled={!pv} onPress={() => setSheet({ kind: 'soft' })} />
                <Button label="Delete now" size="sm" variant="destructive" disabled={!pv} onPress={() => setSheet({ kind: 'hard' })} />
              </View>
            </Card>
          </>
        )}
      </ScrollView>

      {sheet?.kind === 'user' && (
        <FormSheet
          visible
          title="Add login"
          fields={[
            { name: 'name', label: 'Name', required: true },
            { name: 'email', label: 'Email', type: 'email', required: true },
            { name: 'role', label: 'Role', type: 'select', options: metaOptions(m.roleOptions), required: true },
            { name: 'password', label: 'Password', type: 'password', hint: 'Leave empty to make one automatically.' },
          ]}
          initial={{ name: '', email: '', role: m.defaultRole || '', password: '' }}
          onClose={() => setSheet(null)}
          onSubmit={async v => {
            const { data } = await accountsAPI.addUser(product, id, v);
            refresh();
            if (data?.password) Alert.alert('Login added', `Password: ${data.password}\nSave it now, it is not shown again.`);
          }}
        />
      )}
      {sheet?.kind === 'role' && (
        <FormSheet
          visible
          title={sheet.user.name}
          fields={[{ name: 'role', label: 'Role', type: 'select', options: metaOptions(m.roleOptions), required: true }]}
          initial={{ role: sheet.user.role }}
          onClose={() => setSheet(null)}
          onSubmit={async v => {
            await accountsAPI.updateUser(product, sheet.user.id, v);
            refresh();
          }}
        />
      )}
      {sheet?.kind === 'password' && (
        <FormSheet
          visible
          title="Reset password"
          fields={[
            {
              name: 'password',
              label: `New password for ${sheet.user.email}`,
              type: 'password',
              required: true,
              hint: 'At least 8 characters, with a capital letter, a small letter and a number.',
            },
          ]}
          initial={{ password: '' }}
          onClose={() => setSheet(null)}
          onSubmit={v => accountsAPI.updateUser(product, sheet.user.id, v)}
        />
      )}
      {sheet?.kind === 'credits' && (
        <FormSheet
          visible
          title="WhatsApp credits"
          fields={[
            {
              name: 'mode',
              label: 'What to do',
              type: 'select',
              options: [
                { value: 'add', label: 'Add this many' },
                { value: 'set', label: 'Set the total to this' },
              ],
            },
            { name: 'credits', label: 'Credits', type: 'number', required: true },
            { name: 'note', label: 'Note' },
          ]}
          initial={{ mode: 'add', credits: '', note: '' }}
          onClose={() => setSheet(null)}
          onSubmit={async ({ mode, ...v }) => {
            await (mode === 'set' ? accountsAPI.setCredits : accountsAPI.addCredits)(product, id, v);
            refresh();
          }}
        />
      )}
      {(sheet?.kind === 'soft' || sheet?.kind === 'hard') && (
        <FormSheet
          visible
          title={sheet.kind === 'hard' ? 'Delete now' : 'Delete in 30 days'}
          submitLabel={sheet.kind === 'hard' ? 'Delete for good' : 'Suspend and delete in 30 days'}
          fields={[
            {
              name: 'confirm',
              label: `Type "${accountName}" to confirm`,
              required: true,
              hint:
                sheet.kind === 'hard'
                  ? 'Everything is erased at once. It cannot be brought back.'
                  : 'All logins stop now. You can restore the account until day 30.',
            },
          ]}
          initial={{ confirm: '' }}
          onClose={() => setSheet(null)}
          onSubmit={async v => {
            if (v.confirm !== accountName.trim()) throw new Error('The name does not match.');
            const { data } = await accountsAPI.deletion(product, { action: sheet.kind, id, confirm: accountName });
            qc.invalidateQueries({ queryKey: ['accounts', product] });
            qc.invalidateQueries({ queryKey: ['deletions', product] });
            navigation.goBack();
            Alert.alert(
              sheet.kind === 'hard' ? 'Account deleted' : 'Account suspended',
              data?.purgeAt ? `It will be deleted on ${fmtDate(data.purgeAt)}.` : undefined,
            );
          }}
        />
      )}
    </KeyboardAvoidingView>
  );
};

const s = StyleSheet.create({
  gap: { marginBottom: 22 },
  card: { marginBottom: 12 },
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 13, color: Colors.mutedForeground, marginBottom: 8 },
  log: { fontSize: 12, color: Colors.gray700, paddingTop: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4, alignItems: 'center' },
});

export default ProductAccountDetailScreen;
