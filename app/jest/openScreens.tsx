import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import apiClient from '../src/api/client';
import { AuthProvider } from '../src/context/AuthContext';
import { SCREENS } from '../src/navigation/screens';
import { navGroups } from '../src/navigation/nav-config';

const day = '2026-12-01T10:00:00.000Z';
/** One record with the field names the dashboard's collections really use. */
const full = {
  _id: 'a1', id: 'a1', name: 'Asha', title: 'Website', email: 'a@example.com', phone: '9876543210',
  status: 'PENDING', clientId: 'a1', clientName: 'Asha', projectId: 'a1', amount: 1200, price: 500,
  date: day, createdAt: day, updatedAt: day, dueDate: day, category: 'office', description: 'Text',
  invoiceNo: 'INV-1', totalAmount: 5000, services: [{ name: 'Design', price: 5000, quantity: 1 }],
  paymentHistory: [{ amount: 1000, date: day, method: 'upi' }],
  payments: [{ month: '2026-12', status: 'paid', amount: 1200, paidDate: day }],
  assignees: [{ id: 'a1', name: 'Asha', payout: 300 }], milestones: [{ id: 'm', title: 'Start', status: 'pending' }],
  schedule: [{ dueDate: day, amount: 100, status: 'paid' }], messages: [{ text: 'Hi', at: day, from: 'admin' }],
  tags: ['a'], fonts: ['Inter'], primaryColors: ['#000000'], itemName: 'Paper', quantityAvailable: 3, role: 'staff',
};
/** These addresses answer with an object around the list. */
const wrap = (url: string, record: any, list: any[]) => {
  if (url === '/auth/audit') return { events: list };
  if (url === '/settings/sidebar') return list.map(x => ({ ...x, id: x._id }));
  if (url === '/nesthr-credit-bills') return { bills: list };
  if (url === '/nest-hr-wa') return { campaigns: list, threads: list, messages: list };
  if (/^\/product-accounts\/\w+$/.test(url)) return { accounts: list, meta: {} };
  if (/^\/product-accounts\/\w+\/a1$/.test(url)) return { account: record, subscription: {}, users: list.map(x => ({ ...x, id: x._id })), meta: {} };
  return /\/a1$/.test(url) || url === '/me' ? record : list;
};
const answers: Record<string, any> = {
  full: (url: string) => wrap(url, full, [full]),
  sparse: (url: string) => wrap(url, { _id: 'a1' }, [{ _id: 'a1' }]),
  empty: (url: string) => wrap(url, { _id: 'a1' }, []),
  object: () => ({}),
};

const params: Record<string, any> = {
  Hub: { group: 'Sales' },
  ProductAccountDetail: { product: 'hr', id: 'a1', name: 'Asha' },
  NestHrCompose: { mode: 'lifecycle' },
};
const cases: [string, any, any][] = SCREENS.flatMap(([name, C]) => {
  const product = navGroups.flatMap(g => g.items).filter(i => i.route === name && i.params);
  const list = product.length ? product.map(i => i.params) : [params[name] ?? { id: 'a1' }];
  return list.map(p => [`${name} ${JSON.stringify(p)}`, C, p] as [string, any, any]);
});
const Stack = createNativeStackNavigator<any>();
const wait = (ms: number) => new Promise<void>(r => setTimeout(() => r(), ms));

/** Every piece of text on the screen, one per line. */
const texts = (n: any): string =>
  n === null || typeof n !== 'object'
    ? String(n ?? '')
    : Array.isArray(n)
    ? n.map(texts).join('\n')
    : (n.children ?? []).map(texts).join(n.type === 'Text' ? '' : '\n');

export const render = async (C: any, p: any, kind: string, role = 'admin') => {
  apiClient.defaults.adapter = async config => ({
    data: config.url === '/me' ? { ...full, role } : answers[kind](String(config.url).split('?')[0]),
    status: 200, statusText: 'OK', headers: {}, config,
  });
  await AsyncStorage.multiSet([['auth_token', 't'], ['user', JSON.stringify({ ...full, role })]]);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  let tree: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
        <QueryClientProvider client={client}>
          <AuthProvider>
            <NavigationContainer>
              <Stack.Navigator>
                <Stack.Screen name="Test" component={C} initialParams={p} />
              </Stack.Navigator>
            </NavigationContainer>
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>,
    );
    await wait(30);
  });
  await act(async () => { await wait(10); });
  const shown = texts(tree!.toJSON());
  await act(async () => tree!.unmount());
  client.clear();
  return shown;
};

/** Opens every screen with one kind of server answer; it must not crash or show broken text. */
export const openAll = (kind: keyof typeof answers) => {
  const errors: string[] = [];
  beforeEach(() => {
    errors.length = 0;
    jest.spyOn(console, 'error').mockImplementation((...a) => {
      const text = a.map(String).join(' ').slice(0, 400);
      if (!text.includes('not wrapped in act')) errors.push(text);
    });
  });
  afterEach(() => jest.restoreAllMocks());
  test.each(cases)('%s opens', async (name, C, p) => {
    const role = /^Client(Home|Pro|Inv|Quo|Sup)/.test(name) ? 'client' : 'admin';
    const out = await render(C, p, String(kind), role);
    expect(errors).toEqual([]);
    expect(out).not.toMatch(/\bNaN\b|undefined|Invalid Date|\[object Object\]/);
  });
};
