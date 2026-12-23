import React, { useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { accountsAPI, nestHrWaAPI, whatsappSendAPI } from '../../api';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  FilterChips,
  Input,
  LoadingSpinner,
  SearchBar,
  SectionHeader,
} from '../../components/common';
import { ErrorState, Option, SelectField, SwitchRow } from '../../components/ui';
import { Chat } from '../../components/ui/Chat';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { AppStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { asList, errorText, fmtDate, titleCase } from '../../utils';
import { Filters, Playbook, announcements, engagement, lifecycle } from './playbooks';

const DAY = 86400000;
const MAX = 250;

export const matches = (a: any, f: Filters, search: string) => {
  const q = search.trim().toLowerCase();
  if (q && !`${a.name} ${a.email} ${a.phone}`.toLowerCase().includes(q)) return false;
  if (f.status && a.status !== f.status) return false;
  if (f.plan && a.plan !== f.plan) return false;
  const days = (d: any) => (new Date(d).getTime() - Date.now()) / DAY;
  const left = a.validTill ? days(a.validTill) : null;
  if (f.expiringIn && !(left !== null && left >= 0 && left <= Number(f.expiringIn))) return false;
  if (f.expiredFor && !(left !== null && left < 0 && -left >= Number(f.expiredFor))) return false;
  if (f.inactive && a.lastLogin && -days(a.lastLogin) < Number(f.inactive)) return false;
  if (f.neverLogin && a.lastLogin) return false;
  const age = a.createdAt ? -days(a.createdAt) : null;
  if (f.joinedWithin && !(age !== null && age <= Number(f.joinedWithin))) return false;
  if (f.joinedBefore && !(age !== null && age > Number(f.joinedBefore))) return false;
  const u = /(\d+)\s*\/\s*(\d+)/.exec(a.usage ?? '');
  if (f.usage === 'empty' && !(u && Number(u[1]) === 0)) return false;
  if (f.usage === 'high' && !(u && Number(u[2]) > 0 && Number(u[1]) / Number(u[2]) >= 0.8)) return false;
  return true;
};

const BOOKS: Record<string, Playbook[]> = { lifecycle, engagement, announcements };
const NUMBERS: [keyof Filters, string][] = [
  ['expiringIn', 'Ends within (days)'],
  ['expiredFor', 'Expired for at least (days)'],
  ['inactive', 'No login for (days)'],
  ['joinedWithin', 'Joined within (days)'],
  ['joinedBefore', 'Joined more than (days) ago'],
];
const recipient = (a: any) => ({
  name: a.name,
  phone: a.phone,
  email: a.email,
  plan: a.plan,
  status: a.status,
  validTill: a.validTill ? fmtDate(a.validTill) : '',
});

export const NestHrComposeScreen = () => {
  const { mode } = useRoute<RouteProp<AppStackParams, 'NestHrCompose'>>().params;
  const single = mode === 'single';
  const qc = useQueryClient();
  const acc = useQuery({
    queryKey: ['accounts', 'hr'],
    queryFn: () => accountsAPI.list('hr').then(r => r.data),
  });
  const tpls = useQuery({
    queryKey: ['templates-approved'],
    queryFn: () => whatsappSendAPI.getApprovedTemplates().then(r => r.data),
  });
  const [search, setSearch] = useState('');
  const [f, setF] = useState<Filters>({});
  const [book, setBook] = useState('');
  const [more, setMore] = useState(mode === 'custom');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [channel, setChannel] = useState('whatsapp');
  const [kind, setKind] = useState('template');
  const [tplName, setTplName] = useState('');
  const [params, setParams] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [mail, setMail] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');

  const accounts = asList(acc.data?.accounts);
  const shown = useMemo(
    () => asList(acc.data?.accounts).filter(a => matches(a, f, search)),
    [acc.data, f, search],
  );
  if (acc.isLoading) return <LoadingSpinner />;
  if (!acc.data?.accounts) return <ErrorState error={acc.error} onRetry={acc.refetch} />;

  const templates = asList(tpls.data);
  const tpl = templates.find(t => t.name === tplName);
  const chosen = shown.filter(a => picked.has(a.id));
  const byPhone = chosen.filter(a => a.phone);
  const byMail = chosen.filter(a => a.email);
  const wa = channel !== 'email';
  const em = channel !== 'whatsapp';
  const set = (k: keyof Filters, v: any) => {
    setBook('');
    setF(o => ({ ...o, [k]: v }));
  };
  const uniq = (k: string): Option[] => [
    { value: '', label: 'Any' },
    ...[...new Set(accounts.map(a => a[k]).filter(Boolean))].map(v => ({ value: String(v), label: titleCase(v) })),
  ];
  const fill = (t: string) => {
    const r: any = chosen[0] ? { ...recipient(chosen[0]), company: chosen[0].name } : {};
    return t.replace(/\{(\w+)\}/g, (_, k) => r[k] ?? '');
  };
  const pickTemplate = (v: string) => {
    setTplName(v);
    const body = templates.find(t => t.name === v)?.body || '';
    setParams(new Array(new Set(body.match(/\{\{\d+\}\}/g) || []).size).fill(''));
  };
  const preview = tpl
    ? String(tpl.body).replace(/\{\{(\d+)\}\}/g, (_, i) => fill(params[Number(i) - 1] || '') || `{{${i}}}`)
    : '';

  const problem = !chosen.length
    ? 'Pick at least one customer.'
    : !single && !name.trim()
    ? 'Give this campaign a name.'
    : wa && !byPhone.length
    ? 'Nobody you picked has a phone number.'
    : (wa && byPhone.length > MAX) || (em && byMail.length > MAX)
    ? `Pick at most ${MAX} customers at a time.`
    : wa && kind === 'template' && (!tpl || params.some(p => !p.trim()))
    ? 'Choose a template and fill every field.'
    : wa && kind === 'text' && !text.trim()
    ? 'Write the message.'
    : em && !byMail.length
    ? 'Nobody you picked has an email.'
    : em && (!subject.trim() || !mail.trim())
    ? 'Write the email subject and text.'
    : '';

  const send = async () => {
    setBusy(true);
    setResult('');
    const title = single ? `Single: ${chosen[0].name}` : name.trim();
    const out: string[] = [];
    if (wa) {
      try {
        const { data } = await nestHrWaAPI.send({
          action: 'campaign',
          name: title,
          kind,
          templateName: tpl?.name,
          templateBody: tpl?.body,
          language: tpl?.language || 'en',
          params,
          text,
          recipients: byPhone.map(recipient),
        });
        out.push(`WhatsApp: sending to ${data.queued} customers. See Campaign History for the result.`);
      } catch (e) {
        out.push(`WhatsApp: ${errorText(e)} Check Campaign History before trying again.`);
      }
    }
    if (em) {
      try {
        const { data } = await nestHrWaAPI.send({
          action: 'email',
          name: title,
          subject,
          body: mail,
          recipients: byMail.map(recipient),
        });
        out.push(`Email: ${data.sent} sent, ${data.failed} failed, ${data.skipped} skipped.`);
      } catch (e) {
        out.push(`Email: ${errorText(e)} Check Campaign History before trying again.`);
      }
    }
    setResult(out.join('\n'));
    setPicked(new Set());
    setBusy(false);
    qc.invalidateQueries({ queryKey: ['hr-campaigns'] });
  };
  const askSend = () => {
    if (problem) return setResult(problem);
    const fixed =
      wa && byPhone.length > 1 && kind === 'template' && params.some(p => !/\{\w+\}/.test(p));
    Alert.alert(
      'Send now?',
      [
        wa && `WhatsApp to ${byPhone.length}.`,
        em && `Email to ${byMail.length}.`,
        fixed && 'One field has fixed text, so everyone gets the same words there.',
      ]
        .filter(Boolean)
        .join(' '),
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send', onPress: send },
      ],
    );
  };
  const toggle = (id: string) =>
    setPicked(old => {
      if (single) return new Set([id]);
      const next = new Set(old);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const top = (
    <>
      {asList(BOOKS[mode]).map((p: Playbook) => (
        <Card
          key={p.id}
          padding={12}
          style={[{ marginBottom: 10 }, book === p.id && { backgroundColor: Colors.primary }]}
          onPress={() => {
            setBook(p.id);
            setF(p.filters);
            setPicked(new Set());
            setName(p.title);
            setText(p.suggest);
            setSubject(p.title);
            setMail(p.suggest);
          }}
        >
          <Text style={[s.title, book === p.id && { color: Colors.white }]}>{p.title}</Text>
          <Text style={[s.sub, book === p.id && { color: Colors.white }]}>{p.when}</Text>
        </Card>
      ))}
      <SectionHeader title={single ? '1. Pick a customer' : '1. Who gets it'} />
      <SearchBar value={search} onChangeText={setSearch} placeholder="Name, email or phone" />
      {!single && (
        <>
          <Button
            label={more ? 'Hide filters' : 'Filters'}
            size="sm"
            variant="outline"
            style={{ marginVertical: 10 }}
            onPress={() => setMore(!more)}
          />
          {more && (
            <>
              <SelectField label="Status" value={f.status || ''} options={uniq('status')} onChange={v => set('status', v)} />
              <SelectField label="Plan" value={f.plan || ''} options={uniq('plan')} onChange={v => set('plan', v)} />
              <SelectField
                label="Employees added"
                value={f.usage || ''}
                options={[
                  { value: '', label: 'Any' },
                  { value: 'empty', label: 'None yet' },
                  { value: 'high', label: '80% or more of the limit' },
                ]}
                onChange={v => set('usage', v)}
              />
              {NUMBERS.map(([k, label]) => (
                <Input
                  key={k}
                  label={label}
                  keyboardType="number-pad"
                  value={(f[k] as string) || ''}
                  onChangeText={v => set(k, v.replace(/\D/g, ''))}
                />
              ))}
              <SwitchRow label="Never logged in" value={!!f.neverLogin} onChange={v => set('neverLogin', v)} />
            </>
          )}
          <View style={s.row}>
            <Text style={[s.sub, { flex: 1 }]}>
              {shown.length} match, {chosen.length} picked
            </Text>
            <Button label="Pick all" size="sm" variant="outline" onPress={() => setPicked(new Set(shown.map(a => a.id)))} />
            <Button
              label="Clear"
              size="sm"
              variant="outline"
              onPress={() => {
                setPicked(new Set());
                setF({});
                setBook('');
              }}
            />
          </View>
        </>
      )}
    </>
  );

  const bottom = (
    <View style={{ marginTop: 16 }}>
      <SectionHeader title="2. Message" />
      <FilterChips
        options={[
          { value: 'whatsapp', label: 'WhatsApp' },
          { value: 'email', label: 'Email' },
          { value: 'both', label: 'Both' },
        ]}
        value={channel}
        onChange={setChannel}
      />
      {!single && <Input label="Campaign name" value={name} onChangeText={setName} />}
      {wa && (
        <>
          <SelectField
            label="WhatsApp message type"
            value={kind}
            options={[
              { value: 'template', label: 'Approved template' },
              { value: 'text', label: 'Free text (only within 24 hours of their message)' },
            ]}
            onChange={setKind}
          />
          {kind === 'template' ? (
            <>
              <SelectField
                label="Template"
                value={tplName}
                options={templates.map(t => ({ value: t.name, label: t.name }))}
                onChange={pickTemplate}
              />
              {params.map((p, i) => (
                <Input
                  key={i}
                  label={`Field ${i + 1}`}
                  value={p}
                  placeholder="{name}, {plan}, {validTill}, {status} or your own text"
                  autoCapitalize="none"
                  onChangeText={v => setParams(params.map((x, n) => (n === i ? v : x)))}
                />
              ))}
              {!!preview && (
                <Card style={{ marginBottom: 14, backgroundColor: '#D9FDD3' }} padding={12}>
                  <Text style={s.preview}>{preview}</Text>
                </Card>
              )}
            </>
          ) : (
            <Input label="Text" multiline value={text} onChangeText={setText} style={s.area} />
          )}
        </>
      )}
      {em && (
        <>
          <Input label="Email subject" value={subject} onChangeText={setSubject} />
          <Input label="Email text" multiline value={mail} onChangeText={setMail} style={s.area} />
        </>
      )}
      {!!result && <Text style={s.result}>{result}</Text>}
      <Button label="Send" size="lg" loading={busy} onPress={askSend} />
    </View>
  );

  return (
    <FlatList
      data={shown}
      extraData={picked}
      keyExtractor={(a, i) => a.id || String(i)}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      ListHeaderComponent={top}
      ListFooterComponent={bottom}
      ListEmptyComponent={<EmptyState title="No customer matches" subtitle="Change the filters." />}
      renderItem={({ item: a }) => {
        const on = picked.has(a.id);
        return (
          <TouchableOpacity
            style={s.person}
            onPress={() => toggle(a.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
          >
            <View style={[s.box, on && { backgroundColor: Colors.primary }]}>
              {on && <Text style={s.tick}>✓</Text>}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>{a.name}</Text>
              <Text style={s.sub}>
                {[a.phone || 'no phone', a.plan, a.status, a.validTill && `till ${fmtDate(a.validTill)}`]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
};

export const NestHrCampaignsScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['hr-campaigns'],
      noun: 'Campaign',
      list: () => nestHrWaAPI.view({ view: 'campaigns' }).then(r => r.data?.campaigns),
      refetchInterval: 15000,
      title: c => c.name || 'Campaign',
      subtitle: c =>
        `${fmtDate(c.createdAt)} · ${c.total || 0} people · ${c.delivered || 0} delivered · ${c.replied || 0} replied · ${c.failed || 0} failed`,
      badge: c => (c.channel === 'email' ? 'Email' : 'WhatsApp'),
      detail: c => [
        ['Message', c.template || c.text],
        ['Sent to', c.total],
        ['Delivered', c.delivered],
        ['Read', c.read],
        ['Replied', c.replied],
        ['Failed', c.failed],
        ['Skipped', c.skipped],
      ],
    }}
  />
);

export const NestHrInboxScreen = () => {
  const qc = useQueryClient();
  const [active, setActive] = useState<any>(null);
  const list = useQuery({
    queryKey: ['hr-inbox'],
    queryFn: () => nestHrWaAPI.view({ view: 'inbox' }).then(r => r.data),
    refetchInterval: 15000,
  });
  const thread = useQuery({
    queryKey: ['hr-inbox', active?.phone],
    queryFn: () => nestHrWaAPI.view({ view: 'thread', phone: active.phone }).then(r => r.data),
    enabled: !!active,
    refetchInterval: 15000,
  });
  if (list.isLoading) return <LoadingSpinner />;
  if (list.error && !list.data) return <ErrorState error={list.error} onRetry={list.refetch} />;
  const refresh = () => qc.invalidateQueries({ queryKey: ['hr-inbox'] });

  if (active)
    return (
      <Chat
        name={active.name}
        phone={String(active.phone)}
        windowOpen={thread.data ? !!thread.data.windowOpen : true}
        messages={asList(thread.data?.messages).map(m => ({
          id: String(m._id),
          mine: m.messageType === 'sent',
          text: m.message,
          at: m.timestamp,
          status: m.status,
        }))}
        onBack={() => setActive(null)}
        onSend={t =>
          nestHrWaAPI.send({ action: 'reply', phone: active.phone, name: active.name, text: t }).then(refresh)
        }
      />
    );
  return (
    <FlatList
      data={asList(list.data?.conversations)}
      keyExtractor={c => String(c.phone)}
      contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
      refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} />}
      ListEmptyComponent={<EmptyState title="No conversations yet" subtitle="Replies from Nest HR customers show up here." />}
      renderItem={({ item: c }) => (
        <Card
          style={{ marginBottom: 12 }}
          padding={14}
          onPress={() => {
            setActive(c);
            if (c.unread) nestHrWaAPI.send({ action: 'seen', phone: c.phone }).then(refresh, () => {});
          }}
        >
          <View style={s.row}>
            <Text style={[s.title, { flex: 1 }]}>{c.name || c.phone}</Text>
            {c.unread > 0 && <Badge label={String(c.unread)} />}
          </View>
          <Text style={s.sub} numberOfLines={2}>
            {c.lastType === 'sent' ? 'You: ' : ''}
            {c.lastMessage}
          </Text>
          <Text style={s.sub}>{[c.accountStatus, c.plan].filter(Boolean).join(' · ')}</Text>
        </Card>
      )}
    />
  );
};

const s = StyleSheet.create({
  title: { fontSize: 15, color: Colors.black },
  sub: { fontSize: 12, color: Colors.mutedForeground, marginTop: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  box: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: Colors.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tick: { fontSize: 13, color: Colors.white },
  preview: { fontSize: 14, color: Colors.black, lineHeight: 20 },
  area: { minHeight: 110, textAlignVertical: 'top' },
  result: { fontSize: 13, color: Colors.black, marginBottom: 12, lineHeight: 19 },
});
