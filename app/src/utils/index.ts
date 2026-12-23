import { Alert, Linking, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetch } from 'expo/fetch';
import { File, Paths } from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';
import * as Sharing from 'expo-sharing';
import { BASE_URL } from '../api/client';

export const idOf = (x: any): string => String(x?._id ?? x?.id ?? '');

export const asList = (x: any): any[] => (Array.isArray(x) ? x : []);

export const money = (n: any) => {
  const v = Number(n || 0);
  return `${v < 0 ? '-' : ''}₹${Math.abs(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
};

/** ₹1.2L style, for tiles where the full figure does not fit. */
export const shortMoney = (n: any) => {
  const v = Number(n || 0);
  const a = Math.abs(v);
  const sign = v < 0 ? '-' : '';
  const trim = (x: number) => String(Number(x.toFixed(a >= 1e6 ? 1 : 2)));
  if (a >= 1e7) return `${sign}₹${trim(a / 1e7)}Cr`;
  if (a >= 1e5) return `${sign}₹${trim(a / 1e5)}L`;
  if (a >= 1e4) return `${sign}₹${trim(a / 1e3)}K`;
  return money(Math.round(v));
};

const toDate = (d: any) => {
  if (!d) return null;
  // Mongo EJSON dates come through as { $date }.
  const v = new Date(typeof d === 'object' && d.$date ? d.$date : d);
  return isNaN(v.getTime()) ? null : v;
};

export const fmtDate = (d: any) =>
  toDate(d)?.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }) ?? '—';

export const fmtDateTime = (d: any) =>
  toDate(d)?.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }) ?? '—';

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** yyyy-mm-dd for form fields; '' when the value is not a date. */
export const dayInput = (d: any) => {
  if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
  const v = toDate(d);
  return v ? isoDay(v) : '';
};

export const daysUntil = (d: any) => {
  const v = toDate(d);
  return v ? Math.ceil((v.getTime() - Date.now()) / 86400000) : null;
};

/** 'IN PROGRESS', 'in_progress' and 'in-progress' are the same status. */
export const normStatus = (s: any) =>
  String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ');

export const titleCase = (s: any) =>
  normStatus(s).replace(/\b\w/g, c => c.toUpperCase());

/** Same sum the server and the web dashboard use for an invoice. */
export const invoiceTotal = (i: any) => {
  const taxable = Math.max(0, Number(i?.amount || 0) - Number(i?.discount || 0));
  const tax =
    i?.tax !== undefined && i?.tax !== null
      ? Number(i.tax || 0)
      : i?.applyGst
      ? (taxable * Number(i.gstPercent || 18)) / 100
      : 0;
  return taxable + tax;
};
export const invoicePaid = (i: any) =>
  normStatus(i?.status) === 'paid'
    ? invoiceTotal(i)
    : Number(i?.paidAmount || 0);
export const invoiceDue = (i: any) =>
  ['cancelled', 'draft'].includes(normStatus(i?.status))
    ? 0
    : Math.max(0, invoiceTotal(i) - invoicePaid(i));
export const isBilled = (i: any) =>
  !['cancelled', 'draft'].includes(normStatus(i?.status));

/** Priced rows of a quotation; old ones priced their services instead. */
export const quotationRows = (q: any): { name: string; amount: number }[] => {
  const lines = asList(q?.lineItems)
    .map(l => ({ name: l?.name || 'Project cost', amount: Number(l?.total) || 0 }))
    .filter(r => r.amount > 0);
  if (lines.length) return lines;
  return asList(q?.services)
    .map(s => ({
      name: s?.serviceName || 'Service',
      amount: (Number(s?.price) || 0) * (Number(s?.qty) || 1),
    }))
    .filter(r => r.amount > 0);
};
export const quotationTotal = (q: any) =>
  quotationRows(q).reduce((s, r) => s + r.amount, 0);

export const errorText = (e: any, fallback = 'Something went wrong. Try again.') => {
  const d = e?.response?.data;
  if (d && typeof d === 'object') {
    if (typeof d.error === 'string') return d.error;
    if (typeof d.message === 'string') return d.message;
  }
  if (e?.response?.status === 403) return 'You do not have access to this.';
  if (e?.code === 'ECONNABORTED') return 'The server took too long to answer.';
  if (e?.request && !e?.response) return 'No connection to the server.';
  return e?.response ? fallback : e?.message || fallback;
};

export const showError = (e: any, title = 'Not saved') =>
  Alert.alert(title, errorText(e));

export const confirm = (
  title: string,
  message: string,
  action: string,
  onYes: () => void,
  destructive = true,
) =>
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: destructive ? 'destructive' : 'default', onPress: onYes },
  ]);

export const openUrl = (url?: string) => {
  if (!url || !/^(https?:|mailto:|tel:)/i.test(url)) {
    Alert.alert('Link', 'This link cannot be opened.');
    return;
  }
  Linking.openURL(url).catch(() => Alert.alert('Link', 'No app can open this link.'));
};

/** Downloads a file from our API with the sign-in token, then opens it. */
export const openApiFile = async (
  path: string,
  filename: string,
  opts: { method?: 'GET' | 'POST'; body?: object; mime?: string } = {},
) => {
  const token = await AsyncStorage.getItem('auth_token');
  const safe = filename.replace(/[^\w.-]+/g, '-');
  const res = await fetch(`${BASE_URL}${path}`, {
    method: opts.method || 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  if (!res.ok) {
    let msg = 'The file could not be opened.';
    try {
      msg = JSON.parse(await res.text()).error || msg;
    } catch {}
    throw new Error(msg);
  }
  const file = new File(Paths.cache, safe);
  file.create({ overwrite: true });
  await file.write(await res.bytes());
  const mimeType = opts.mime || 'application/pdf';
  if (Platform.OS === 'android') {
    try {
      await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
        data: file.contentUri,
        type: mimeType,
        flags: 1, // lets the other app read this file
      });
      return;
    } catch {
      // No app opens this type of file: offer to share or save it instead.
    }
  }
  await Sharing.shareAsync(file.uri, { mimeType });
};

/** Like confirm, but resolves when the action is finished (or was not wanted). */
export const ask = (title: string, message: string, action: string, fn: () => Promise<any>) =>
  new Promise<void>((resolve, reject) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve() },
        { text: action, onPress: () => fn().then(() => resolve(), reject) },
      ],
      { cancelable: true, onDismiss: () => resolve() },
    );
  });
