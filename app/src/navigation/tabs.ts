import {
  Briefcase,
  Grid,
  Headphones,
  Home,
  LucideIcon,
  Megaphone,
  MessageCircle,
  Receipt,
  Users,
  Wallet,
} from 'lucide-react-native';
import { visibleGroups } from './nav-config';
import type { AppStackParams } from './types';

export type TabDef = {
  name: string;
  label: string;
  icon: LucideIcon;
  root: keyof AppStackParams;
  params?: object;
};

// In order of preference: the first three groups the person may open get a tab.
const GROUP_TABS: Record<string, { label: string; icon: LucideIcon }> = {
  Sales: { label: 'Sales', icon: Users },
  Operations: { label: 'Work', icon: Briefcase },
  Finance: { label: 'Finance', icon: Wallet },
  Marketing: { label: 'Marketing', icon: Megaphone },
  'WhatsApp Marketing': { label: 'WhatsApp', icon: MessageCircle },
  'HR & Support': { label: 'Support', icon: Headphones },
};

const MORE: TabDef = { name: 'MoreTab', label: 'More', icon: Grid, root: 'MoreHome' };

/** Home sits in the middle, raised in the notch. */
export const tabsFor = (user: { role?: string; allowedPages?: string[] } | null): TabDef[] => {
  if (user?.role === 'client')
    return [
      { name: 'ProjectsTab', label: 'Projects', icon: Briefcase, root: 'ClientProjects' },
      { name: 'InvoicesTab', label: 'Invoices', icon: Receipt, root: 'ClientInvoices' },
      { name: 'HomeTab', label: 'Home', icon: Home, root: 'ClientHome' },
      { name: 'SupportTab', label: 'Support', icon: Headphones, root: 'ClientSupport' },
      MORE,
    ];
  const titles = visibleGroups(user).map(g => g.title);
  const hubs = Object.keys(GROUP_TABS)
    .filter(t => titles.includes(t))
    .slice(0, 3)
    .map<TabDef>(t => ({
      name: `${t}Tab`,
      ...GROUP_TABS[t],
      root: 'Hub',
      params: { group: t },
    }));
  const home: TabDef = { name: 'HomeTab', label: 'Home', icon: Home, root: 'Dashboard' };
  return [...hubs.slice(0, 2), home, ...hubs.slice(2), MORE];
};
