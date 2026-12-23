import { navGroups, visibleGroups } from '../src/navigation/nav-config';
import { SCREENS } from '../src/navigation/screens';
import { markMonth } from '../src/screens/finance/EMITrackerScreen';
import { money, shortMoney } from '../src/utils';

const pages = (u: any) => visibleGroups(u).flatMap(g => g.items.map(i => i.href));

test('each menu entry has a screen', () => {
  const names = SCREENS.map(s => s[0]);
  navGroups.flatMap(g => g.items).forEach(i => expect(names).toContain(i.route));
});

test('people see only their pages', () => {
  expect(pages({ role: 'admin' })).toHaveLength(navGroups.flatMap(g => g.items).length);
  expect(pages({ role: 'staff', allowedPages: ['/clients'] })).toEqual(['/clients']);
  expect(pages({ role: 'staff' })).not.toContain('/invoicing');
  expect(pages({ role: 'client' })).not.toContain('/clients');
  expect(pages(null)).not.toContain('/invoicing');
});

test('an EMI is completed when its last month is paid', () => {
  const emi = { schedule: [{ status: 'paid' }, { status: 'pending' }] };
  expect(markMonth(emi, 1, true)).toMatchObject({ paidMonths: 2, status: 'completed' });
  expect(markMonth(emi, 0, false)).toMatchObject({ paidMonths: 0, status: 'active' });
});

test('money reads right, also below zero', () => {
  expect([shortMoney(-39400), shortMoney(250000), money(-5), shortMoney(0)]).toEqual(['-₹39.4K', '₹2.5L', '-₹5', '₹0']);
});
