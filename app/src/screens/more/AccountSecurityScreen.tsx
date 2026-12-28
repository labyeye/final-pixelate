import React, { useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authAPI } from '../../api';
import { Button, Card, Input, LoadingSpinner, SectionHeader } from '../../components/common';
import { ErrorState, FormSheet } from '../../components/ui';
import { Colors } from '../../theme';
import { asList, confirm, errorText, fmtDateTime, openUrl, showError } from '../../utils';

/** "Chrome · Windows" out of a long browser string. */
const device = (ua = '') => {
  if (!ua) return 'Unknown device';
  if (/okhttp|CFNetwork|Darwin/i.test(ua)) return 'Mobile app';
  const b = /Edg/.test(ua) ? 'Edge' : /Chrome/.test(ua) ? 'Chrome' : /Firefox/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'Browser';
  const o = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : '';
  return [b, o].filter(Boolean).join(' · ');
};

const AccountSecurityScreen = () => {
  const qc = useQueryClient();
  const sec = useQuery({ queryKey: ['security'], queryFn: () => authAPI.security().then(r => r.data) });
  const ses = useQuery({ queryKey: ['sessions'], queryFn: () => authAPI.sessions().then(r => r.data) });
  const [setup, setSetup] = useState<any>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [sheet, setSheet] = useState<'backup' | 'disable' | 'password' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (sec.isLoading) return <LoadingSpinner />;
  if (!sec.data) return <ErrorState error={sec.error} onRetry={sec.refetch} />;
  const on = !!sec.data.totpEnabled;
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['security'] });
    qc.invalidateQueries({ queryKey: ['sessions'] });
  };
  const run = async (fn: () => Promise<any>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const end = (p: Promise<any>) => p.then(refresh).catch(e => showError(e, 'Not done'));

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <SectionHeader title="Two-step login" />
        <Card style={s.card}>
          <Text style={s.title}>{on ? 'On' : 'Off'}</Text>
          <Text style={s.sub}>
            {on
              ? `Login asks for a code from your authenticator app. ${sec.data.backupCodesLeft ?? 0} backup codes left.`
              : 'Turn this on so a password alone is not enough to sign in.'}
          </Text>
          {!on && !setup && (
            <Button
              label="Set up"
              size="sm"
              loading={busy}
              style={s.gap}
              onPress={() =>
                run(async () => setSetup((await authAPI.securityAction({ action: 'setup' })).data))
              }
            />
          )}
          {!on && setup && (
            <View style={s.gap}>
              {/^data:image/.test(setup.qr || '') && (
                <Image source={{ uri: setup.qr }} style={s.qr} accessibilityLabel="QR code for the authenticator app" />
              )}
              <Text style={s.sub}>Scan this with another phone, or add the key by hand:</Text>
              <Text selectable style={s.code}>
                {setup.secret}
              </Text>
              <Button
                label="Open in my authenticator app"
                size="sm"
                variant="outline"
                style={{ marginBottom: 12 }}
                onPress={() => openUrl(setup.otpauth)}
              />
              <Input label="6-digit code from the app" value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={6} />
              <Button
                label="Turn on"
                loading={busy}
                disabled={code.length !== 6}
                onPress={() =>
                  run(async () => {
                    const { data } = await authAPI.securityAction({ action: 'enable', code });
                    setCodes(asList(data.backupCodes));
                    setSetup(null);
                    setCode('');
                    refresh();
                  })
                }
              />
            </View>
          )}
          {on && (
            <View style={s.row}>
              <Button label="New backup codes" size="sm" variant="outline" onPress={() => setSheet('backup')} />
              <Button label="Turn off" size="sm" variant="destructive" onPress={() => setSheet('disable')} />
            </View>
          )}
          {!!error && <Text style={s.error}>{error}</Text>}
        </Card>

        {codes.length > 0 && (
          <Card style={[s.card, { backgroundColor: '#FFFBEB' }]}>
            <Text style={s.title}>Save these backup codes</Text>
            <Text style={s.sub}>Each works once if you lose your phone. They are not shown again.</Text>
            <Text selectable style={s.code}>
              {codes.join('\n')}
            </Text>
            <Button label="I have saved them" size="sm" onPress={() => setCodes([])} />
          </Card>
        )}

        <SectionHeader title="Password" />
        <Card style={s.card}>
          <Text style={s.sub}>Use at least 8 characters that you do not use anywhere else.</Text>
          <Button label="Change password" size="sm" variant="outline" style={s.gap} onPress={() => setSheet('password')} />
        </Card>

        <SectionHeader title="Signed-in devices" />
        {asList(ses.data?.sessions).map(x => (
          <Card key={x.sid} style={s.card} padding={14}>
            <Text style={s.title}>
              {device(x.ua)}
              {x.current ? ' · this device' : ''}
            </Text>
            <Text style={s.sub}>{[x.ip, fmtDateTime(x.createdAt)].filter(Boolean).join(' · ')}</Text>
            {!x.current && (
              <Button
                label="Sign out"
                size="sm"
                variant="outline"
                style={s.gap}
                onPress={() =>
                  confirm('Sign out this device?', device(x.ua), 'Sign out', () => {
                    end(authAPI.revokeSession(x.sid));
                  })
                }
              />
            )}
          </Card>
        ))}
        {asList(ses.data?.sessions).length > 1 && (
          <Button
            label="Sign out all other devices"
            variant="destructive"
            onPress={() =>
              confirm('Sign out everywhere else?', 'You stay signed in here.', 'Sign out', () => {
                end(authAPI.revokeOtherSessions());
              })
            }
          />
        )}
      </ScrollView>

      <FormSheet
        visible={sheet === 'backup'}
        title="New backup codes"
        fields={[{ name: 'code', label: 'Code from your authenticator app', type: 'number', required: true }]}
        initial={{ code: '' }}
        submitLabel="Make new codes"
        onClose={() => setSheet(null)}
        onSubmit={async (_, f) => {
          const { data } = await authAPI.securityAction({ action: 'backup', code: f.code.trim() });
          setCodes(asList(data.backupCodes));
          refresh();
        }}
      />
      <FormSheet
        visible={sheet === 'disable'}
        title="Turn off two-step login"
        fields={[
          { name: 'password', label: 'Your password', type: 'password', required: true },
          { name: 'code', label: 'Code from your authenticator app', type: 'number', required: true },
        ]}
        initial={{ password: '', code: '' }}
        submitLabel="Turn off"
        onClose={() => setSheet(null)}
        onSubmit={async (_, f) => {
          await authAPI.securityAction({ action: 'disable', password: f.password, code: f.code.trim() });
          refresh();
        }}
      />
      <PasswordSheet visible={sheet === 'password'} onClose={() => setSheet(null)} />
    </>
  );
};

export const PasswordSheet = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => (
  <FormSheet
    visible={visible}
    title="Change password"
    fields={[
      { name: 'currentPassword', label: 'Current password', type: 'password', required: true },
      { name: 'newPassword', label: 'New password', type: 'password', required: true },
      { name: 'again', label: 'New password again', type: 'password', required: true },
    ]}
    initial={{ currentPassword: '', newPassword: '', again: '' }}
    submitLabel="Change password"
    onClose={onClose}
    onSubmit={async (_, f) => {
      if (f.newPassword.length < 8) throw new Error('Use at least 8 characters.');
      if (f.newPassword !== f.again) throw new Error('The two new passwords are different.');
      await authAPI.changePassword(f.currentPassword, f.newPassword);
    }}
  />
);

const s = StyleSheet.create({
  card: { marginBottom: 14 },
  gap: { marginTop: 12 },
  title: { fontSize: 16, color: Colors.black },
  sub: { fontSize: 13, color: Colors.mutedForeground, marginTop: 4, lineHeight: 19 },
  code: { fontSize: 15, color: Colors.black, letterSpacing: 1, marginVertical: 10, lineHeight: 24 },
  qr: { width: 180, height: 180, alignSelf: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  error: { fontSize: 13, color: Colors.destructive, marginTop: 10 },
});

export default AccountSecurityScreen;
