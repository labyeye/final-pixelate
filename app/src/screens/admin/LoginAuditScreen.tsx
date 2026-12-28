import React from 'react';
import { authAPI } from '../../api';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { fmtDateTime, titleCase } from '../../utils';

const TYPES = [
  'login', 'login_failed', 'account_locked', 'account_unlocked', 'password_reset', 'session_revoked',
  '2fa_enabled', '2fa_disabled', 'passkey_added', 'passkey_removed', 'trusted_device_added',
];

const LoginAuditScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['login-audit'],
      noun: 'Event',
      list: () => authAPI.audit('', '').then(r => r.data?.events),
      title: e => e.email || 'Unknown',
      subtitle: e => [e.message, e.ip, fmtDateTime(e.at)].filter(Boolean).join(' · '),
      badge: e => titleCase(e.type),
      filters: [{ value: 'all', label: 'All' }, ...TYPES.map(v => ({ value: v, label: titleCase(v) }))],
      matches: (e, f) => e.type === f,
      detail: e => [
        ['Event', titleCase(e.type)],
        ['Email', e.email],
        ['Details', e.message],
        ['IP address', e.ip],
        ['Device', e.ua],
        ['When', fmtDateTime(e.at)],
      ],
      emptyHint: 'Logins and failed attempts show up here.',
    }}
  />
);

export default LoginAuditScreen;
