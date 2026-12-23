import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { clientsAPI } from '../../api';
import { Field, Option } from '../../components/ui';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { idOf, openUrl } from '../../utils';

const STATUSES: Option[] = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'prospect', label: 'Prospect' },
  { value: 'churned', label: 'Left' },
];
const gst = (f: any) => f.hasGst;

export const clientFields: Field[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email' },
  { name: 'phone', label: 'Phone', type: 'phone' },
  { name: 'whatsapp', label: 'WhatsApp number', type: 'phone' },
  { name: 'contactPerson', label: 'Contact person' },
  { name: 'designation', label: 'Their role' },
  { name: 'website', label: 'Website' },
  { name: 'industry', label: 'Industry' },
  { name: 'address', label: 'Address', type: 'multiline' },
  { name: 'city', label: 'City' },
  { name: 'state', label: 'State' },
  { name: 'pin', label: 'PIN code' },
  { name: 'status', label: 'Status', type: 'select', options: STATUSES },
  { name: 'source', label: 'How they found us' },
  { name: 'pan', label: 'PAN' },
  { name: 'hasGst', label: 'Has GST', type: 'switch' },
  { name: 'gstNumber', label: 'GST number', show: gst },
  { name: 'gstCompanyName', label: 'GST company name', show: gst },
  { name: 'gstAddress', label: 'GST address', type: 'multiline', show: gst },
  {
    name: 'loginEmail',
    label: 'Portal login email',
    type: 'email',
    hint: 'Their login for the client portal and this app.',
  },
  {
    name: 'loginPassword',
    label: 'Portal password',
    type: 'password',
    hint: 'When editing, leave this empty to keep the current one.',
  },
  {
    name: 'product',
    label: 'Uses our product',
    type: 'select',
    options: [
      { value: 'none', label: 'None' },
      { value: 'nesthr', label: 'Nest HR' },
      { value: 'nestleads', label: 'Nest Leads' },
      { value: 'nestplay', label: 'Nest Academy' },
    ],
  },
  {
    name: 'externalTenantId',
    label: 'Their account ID in that product',
    show: f => !!f.product && f.product !== 'none',
  },
  { name: 'notes', label: 'Notes', type: 'multiline' },
];

/** An empty password box means "no change", so it must not be sent. */
export const clientPayload = ({ loginPassword, ...v }: any) =>
  loginPassword ? { ...v, loginPassword } : v;

const ClientsScreen = () => {
  const navigation = useNavigation<any>();
  return (
    <ResourceScreen
      config={{
        queryKey: ['clients'],
        noun: 'Client',
        list: () => clientsAPI.getAll().then(r => r.data),
        create: v => clientsAPI.create(clientPayload(v)),
        update: (id, v) => clientsAPI.update(id, clientPayload(v)),
        remove: id => clientsAPI.delete(id),
        fields: clientFields,
        defaults: { status: 'active', product: 'none' },
        initial: c => ({ loginPassword: '', status: c.status || 'active', product: c.product || 'none' }),
        title: c => c.name || 'Client',
        subtitle: c => [c.phone, c.email, c.city].filter(Boolean).join(' · '),
        search: c => `${c.name} ${c.email} ${c.phone} ${c.city} ${c.contactPerson}`,
        badge: c => c.status,
        filters: [{ value: 'all', label: 'All' }, ...STATUSES],
        matches: (c, f) => (c.status || 'active') === f,
        actions: c => [
          { label: 'Open', onPress: () => navigation.navigate('ClientDetail', { id: idOf(c) }) },
          ...(c.phone ? [{ label: 'Call', onPress: () => openUrl(`tel:${c.phone}`) }] : []),
        ],
      }}
    />
  );
};

export default ClientsScreen;
