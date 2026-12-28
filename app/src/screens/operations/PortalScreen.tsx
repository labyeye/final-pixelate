import React, { useState } from 'react';
import { Share, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { portalAPI } from '../../api';
import { Button, Card, FilterChips } from '../../components/common';
import { Option } from '../../components/ui';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { Colors } from '../../theme';
import { ask, asList, fmtDate, idOf, titleCase } from '../../utils';
import { useProjects } from '../../utils/lookups';

const opts = (v: string[]): Option[] => v.map(x => ({ value: x, label: titleCase(x) }));
const TYPES = opts(['stack', 'template', 'palette', 'font']);
const KINDS = opts(['web', 'software', 'app']);
const passLink = (code: string) => `https://www.pixelatenest.com/portal.html?c=${code}`;

const PortalScreen = () => {
  const [tab, setTab] = useState('passes');
  const [fresh, setFresh] = useState('');
  const projects = useProjects();
  const assets = asList(
    useQuery({
      queryKey: ['portal-assets'],
      queryFn: () => portalAPI.assets().then(r => r.data),
    }).data,
  );
  const state = (p: any) =>
    p.revoked ? 'Revoked' : new Date(p.expiresAt) < new Date() ? 'Expired' : 'Active';
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <FilterChips
          options={[
            { value: 'passes', label: 'Client links' },
            { value: 'assets', label: 'Library' },
          ]}
          value={tab}
          onChange={setTab}
        />
      </View>
      {tab === 'passes' ? (
        <ResourceScreen
          key="passes"
          config={{
            queryKey: ['portal-passes'],
            noun: 'Link',
            list: () => portalAPI.passes().then(r => r.data),
            create: async v => {
              const { data } = await portalAPI.createPass({ ...v, days: v.days || 14 });
              setFresh(data.code);
            },
            fields: [
              { name: 'projectId', label: 'Project', type: 'select', options: projects.options, required: true },
              { name: 'kind', label: 'Kind', type: 'select', options: KINDS, required: true },
              { name: 'sections', label: 'What the client chooses', type: 'multiselect', options: TYPES, required: true },
              { name: 'days', label: 'Valid for (days)', type: 'number' },
            ],
            defaults: { kind: 'web', days: '14', sections: TYPES.map(t => t.value) },
            title: p => projects.find(p.projectId)?.title || 'Project',
            subtitle: p =>
              [titleCase(p.kind), p.submittedAt ? 'Client has chosen' : 'Waiting for the client', `till ${fmtDate(p.expiresAt)}`].join(' · '),
            badge: state,
            detail: p => [
              ['Status', state(p)],
              ['Asked for', asList(p.sections).map(titleCase).join(', ')],
              ...Object.entries(p.selections || {}).map(
                ([k, v]) => [titleCase(k), assets.find(a => idOf(a) === v)?.name ?? String(v)] as [string, any],
              ),
            ],
            actions: p =>
              p.revoked
                ? []
                : [
                    {
                      label: 'Revoke',
                      variant: 'destructive',
                      onPress: () =>
                        ask('Revoke this link?', 'The client can no longer open it.', 'Revoke', () =>
                          portalAPI.revokePass(idOf(p)),
                        ),
                    },
                  ],
            header: () =>
              fresh ? (
                <Card style={{ marginBottom: 14, backgroundColor: '#FFFBEB' }} padding={14}>
                  <Text style={{ fontSize: 14, color: Colors.black }}>
                    New link. It is shown only once, so share it now.
                  </Text>
                  <Text selectable style={{ fontSize: 13, color: Colors.primary, marginVertical: 8 }}>
                    {passLink(fresh)}
                  </Text>
                  <Button label="Share link" size="sm" onPress={() => Share.share({ message: passLink(fresh) }).catch(() => {})} />
                </Card>
              ) : null,
          }}
        />
      ) : (
        <ResourceScreen
          key="assets"
          config={{
            queryKey: ['portal-assets'],
            noun: 'Option',
            list: () => portalAPI.assets().then(r => r.data),
            create: v => portalAPI.createAsset(v),
            update: (id, v) => portalAPI.updateAsset(id, v),
            remove: id => portalAPI.deleteAsset(id),
            fields: [
              { name: 'type', label: 'Type', type: 'select', options: TYPES, required: true },
              { name: 'name', label: 'Name', required: true },
              { name: 'kinds', label: 'For', type: 'multiselect', options: KINDS },
              {
                name: 'preview',
                label: 'Preview',
                hint: 'A picture link, a font family, or colours like #111,#c9a24b.',
              },
              { name: 'code', label: 'Private code or notes', type: 'multiline', hint: 'Clients never see this.' },
            ],
            defaults: { type: 'stack' },
            title: a => a.name,
            subtitle: a => [titleCase(a.type), asList(a.kinds).join(', ')].filter(Boolean).join(' · '),
            image: a => (/^https?:/.test(a.preview || '') ? a.preview : undefined),
            filters: [{ value: 'all', label: 'All' }, ...TYPES],
            matches: (a, f) => a.type === f,
          }}
        />
      )}
    </View>
  );
};

export default PortalScreen;
