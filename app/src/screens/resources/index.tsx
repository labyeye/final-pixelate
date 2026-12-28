import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import {
  aboutTeamAPI,
  agreementsAPI,
  brandLogosAPI,
  creditBillsAPI,
  modulesAPI,
  ndaAPI,
  photosAPI,
  projectsAPI,
  reelsAPI,
  reviewsAPI,
  supportAPI,
  tasksAPI,
  teamAPI,
  usersAPI,
  workGalleryAPI,
} from '../../api';
import { StatCard } from '../../components/common';
import { Field, Option } from '../../components/ui';
import { ResourceScreen, quietly } from '../../components/ui/ResourceScreen';
import { useAuth } from '../../context/AuthContext';
import {
  ask,
  asList,
  fmtDate,
  idOf,
  isoDay,
  money,
  normStatus,
  openApiFile,
  openUrl,
  titleCase,
} from '../../utils';
import { useClients, useProjects, useTeam } from '../../utils/lookups';

const opts = (values: string[], label: (v: string) => string = titleCase): Option[] =>
  values.map(v => ({ value: v, label: label(v) }));
const all = (o: Option[]): Option[] => [{ value: 'all', label: 'All' }, ...o];
const dots = (...xs: any[]) => xs.filter(Boolean).join(' · ');

// ── Projects ──────────────────────────────────────────────────────────────
export const PROJECT_STATUSES = [
  'BACKLOG', 'PENDING', 'IN PROGRESS', 'TESTING', 'COMPLETED', 'CANCELLED',
];

export const useProjectFields = (): Field[] => {
  const clients = useClients();
  const team = useTeam();
  return [
    { name: 'title', label: 'Title', required: true },
    { name: 'clientId', label: 'Client', type: 'select', options: clients.options, required: true },
    { name: 'deliveryDate', label: 'Delivery date', type: 'date', required: true },
    { name: 'amount', label: 'Amount ₹', type: 'number' },
    { name: 'progress', label: 'Progress %', type: 'number' },
    { name: 'workUrl', label: 'Work link', type: 'url', placeholder: 'https://' },
    { name: 'team', label: 'Team', type: 'multiselect', options: team.options },
  ];
};

/** Form values -> project. Payouts already agreed with someone are kept. */
export const projectPayload = ({ team, ...v }: any, old?: any) => ({
  ...v,
  progress: Math.min(100, Math.max(0, v.progress || 0)),
  assignees: (team || []).map((id: string) => {
    const was = asList(old?.assignees).find(a => String(a?.id ?? a) === id);
    return was && typeof was === 'object' ? was : { id, payout: 0, contract: false };
  }),
});
export const projectForm = (p: any) => ({
  team: asList(p.assignees).map(a => String(a?.id ?? a)),
});

export const ProjectsScreen = () => {
  const navigation = useNavigation<any>();
  const fields = useProjectFields();
  return (
    <ResourceScreen
      config={{
        queryKey: ['projects'],
        noun: 'Project',
        list: () => projectsAPI.getAll().then(r => r.data),
        create: v => projectsAPI.create({ ...projectPayload(v), services: [], status: 'BACKLOG' }),
        update: (id, v, _, old) => projectsAPI.update(id, projectPayload(v, old)),
        remove: id => projectsAPI.delete(id),
        fields,
        initial: projectForm,
        title: p => p.title || 'Untitled project',
        subtitle: p =>
          dots(
            p.clientName,
            p.deliveryDate && `delivery ${fmtDate(p.deliveryDate)}`,
            typeof p.progress === 'number' && `${p.progress}%`,
          ),
        badge: p => p.status || 'BACKLOG',
        filters: all(opts(PROJECT_STATUSES)),
        matches: (p, f) => normStatus(p.status || 'BACKLOG') === normStatus(f),
        actions: p => [
          { label: 'Open', onPress: () => navigation.navigate('ProjectDetail', { id: idOf(p) }) },
          ...(normStatus(p.status) !== 'completed'
            ? [
                {
                  label: 'Mark completed',
                  onPress: () =>
                    ask('Mark as completed?', p.title, 'Completed', () =>
                      projectsAPI.update(idOf(p), { status: 'COMPLETED' }),
                    ),
                },
              ]
            : []),
        ],
        header: list => (
          <View style={s.stats}>
            {['BACKLOG', 'IN PROGRESS', 'COMPLETED'].map(st => (
              <StatCard
                key={st}
                style={s.stat}
                label={titleCase(st)}
                value={list.filter(p => normStatus(p.status || 'BACKLOG') === normStatus(st)).length}
              />
            ))}
          </View>
        ),
      }}
    />
  );
};

// ── Tasks ─────────────────────────────────────────────────────────────────
const TASK_STATUS: Option[] = [
  { value: 'not-started', label: 'Not started' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'done', label: 'Awaiting review' },
  { value: 'issues', label: 'Issues' },
  { value: 'completed', label: 'Completed' },
];
const taskLabel = (v: string) => TASK_STATUS.find(o => o.value === v)?.label || v;

export const TasksScreen = () => {
  const { user } = useAuth();
  const team = useTeam();
  const projects = useProjects();
  const fields: Field[] = [
    { name: 'title', label: 'Title', required: true },
    { name: 'description', label: 'Description', type: 'multiline' },
    { name: 'status', label: 'Status', type: 'select', options: TASK_STATUS },
    { name: 'priority', label: 'Priority', type: 'select', options: opts(['low', 'medium', 'high']) },
    { name: 'dueDate', label: 'Due date', type: 'date' },
    {
      name: 'assigneeId',
      label: 'Assigned to',
      type: 'select',
      options: [{ value: '', label: 'Unassigned' }, ...team.options],
    },
    {
      name: 'projectId',
      label: 'Project',
      type: 'select',
      options: [{ value: '', label: 'None' }, ...projects.options],
    },
    { name: 'assetLink', label: 'Link', type: 'url', placeholder: 'https://' },
  ];
  const payload = (v: any) => {
    const who = team.find(v.assigneeId);
    return {
      ...v,
      dueDate: v.dueDate || null,
      assetLink: v.assetLink || null,
      assigneeId: v.assigneeId || null,
      assigneeName: who?.name || null,
      projectId: v.projectId || null,
      projectTitle: projects.find(v.projectId)?.title || null,
    };
  };
  const move = (t: any, status: string) =>
    tasksAPI.update(idOf(t), {
      status,
      logUpdate: true,
      byId: user?.id,
      byName: user?.name,
    });
  return (
    <ResourceScreen
      config={{
        queryKey: ['tasks'],
        noun: 'Task',
        list: () => tasksAPI.getAll().then(r => r.data),
        create: v => tasksAPI.create(payload(v)),
        update: (id, v) =>
          tasksAPI.update(id, { ...payload(v), isFullEdit: true, requesterId: user?.id }),
        remove: id => tasksAPI.delete(id),
        fields,
        defaults: { status: 'not-started', priority: 'medium' },
        title: t => t.title,
        subtitle: t =>
          dots(
            t.assigneeName || 'Unassigned',
            t.projectTitle,
            t.dueDate && `due ${fmtDate(t.dueDate)}`,
            t.priority && `${t.priority} priority`,
          ),
        badge: t => taskLabel(t.status),
        filters: all(TASK_STATUS),
        matches: (t, f) => t.status === f,
        detail: t => [
          ['Status', taskLabel(t.status)],
          ['About', t.description],
          ['Assigned to', t.assigneeName],
          ['Project', t.projectTitle],
          ['Due', t.dueDate && fmtDate(t.dueDate)],
          ['Link', t.assetLink],
          ...asList(t.checklist).map(
            (c, i) => [`Step ${i + 1}`, `${c.done ? '✓' : '○'} ${c.text}`] as [string, any],
          ),
          ...asList(t.updates)
            .slice(-5)
            .map(u => [fmtDate(u.at), dots(taskLabel(u.status), u.remark, u.byName)] as [string, any]),
        ],
        actions: t =>
          t.status === 'not-started'
            ? [{ label: 'Start', onPress: () => move(t, 'in-progress') }]
            : t.status === 'in-progress' || t.status === 'issues'
            ? [{ label: 'Done, send for review', onPress: () => move(t, 'done') }]
            : t.status === 'done'
            ? [
                { label: 'Complete', variant: 'success', onPress: () => move(t, 'completed') },
                { label: 'Send back', onPress: () => move(t, 'in-progress') },
              ]
            : [],
      }}
    />
  );
};

// ── Sales papers ──────────────────────────────────────────────────────────
export const AgreementsScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['agreements'],
      noun: 'Agreement',
      list: () => agreementsAPI.getAll().then(r => r.data),
      create: v => agreementsAPI.create(v),
      update: (id, v) => agreementsAPI.update(id, v),
      fields: [
        { name: 'name', label: 'Name', required: true },
        { name: 'role', label: 'Role', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'deliverables', label: 'Deliverables', type: 'multiline' },
        { name: 'responsibilities', label: 'Responsibilities', type: 'multiline' },
        { name: 'startDate', label: 'Start date', type: 'date' },
        { name: 'endDate', label: 'End date', type: 'date' },
        { name: 'compensation', label: 'Compensation' },
        { name: 'paymentTerms', label: 'Payment terms', type: 'multiline' },
      ],
      defaults: { date: isoDay(new Date()) },
      title: a => a.name,
      subtitle: a => dots(a.agreementNo, a.role, fmtDate(a.date)),
      detail: a => [
        ['Number', a.agreementNo],
        ['Role', a.role],
        ['From', a.startDate && fmtDate(a.startDate)],
        ['To', a.endDate && fmtDate(a.endDate)],
        ['Compensation', a.compensation],
        ['Payment terms', a.paymentTerms],
        ['Deliverables', a.deliverables],
        ['Responsibilities', a.responsibilities],
      ],
      actions: a => [
        {
          label: 'Signed PDF',
          onPress: quietly(() =>
            openApiFile(`/agreements/${idOf(a)}/pdf`, `Agreement-${a.agreementNo || a.name}.pdf`),
          ),
        },
        {
          label: 'Unsigned PDF',
          onPress: quietly(() =>
            openApiFile(
              `/agreements/${idOf(a)}/pdf?sign=0`,
              `Agreement-${a.agreementNo || a.name}-unsigned.pdf`,
            ),
          ),
        },
      ],
    }}
  />
);

export const NDAApprovalScreen = () => {
  const clients = useClients();
  return (
    <ResourceScreen
      config={{
        queryKey: ['nda'],
        noun: 'NDA',
        list: () => ndaAPI.getAll().then(r => r.data),
        create: v =>
          ndaAPI.create({
            ...v,
            clientId: v.clientId || undefined,
            clientName: v.clientName || clients.find(v.clientId)?.name || '',
          }),
        fields: [
          {
            name: 'clientId',
            label: 'Client',
            type: 'select',
            options: [{ value: '', label: 'None' }, ...clients.options],
          },
          { name: 'title', label: 'Title', required: true },
          { name: 'clientName', label: 'Client name', hint: 'Leave empty to use the chosen client.' },
          { name: 'disclosingParty', label: 'Disclosing party', required: true },
          { name: 'receivingParty', label: 'Receiving party', required: true },
          { name: 'effectiveDate', label: 'Effective date', type: 'date', required: true },
          { name: 'term', label: 'Term' },
          { name: 'scope', label: 'Scope', type: 'multiline' },
          { name: 'confidentialDefinition', label: 'What is confidential', type: 'multiline' },
          { name: 'exclusions', label: 'Exclusions', type: 'multiline' },
          { name: 'signatureName', label: 'Signed by' },
          { name: 'date', label: 'Signing date', type: 'date' },
        ],
        defaults: {
          title: 'NDA Approval',
          term: '2 years',
          effectiveDate: isoDay(new Date()),
          date: isoDay(new Date()),
        },
        title: n => n.clientName || n.title || 'NDA',
        subtitle: n => dots(n.disclosingParty, n.receivingParty, fmtDate(n.effectiveDate), n.term),
        detail: n => [
          ['Disclosing', n.disclosingParty],
          ['Receiving', n.receivingParty],
          ['Effective', fmtDate(n.effectiveDate)],
          ['Term', n.term],
          ['Scope', n.scope],
          ['Confidential', n.confidentialDefinition],
          ['Exclusions', n.exclusions],
          ['Signed by', n.signatureName],
          ['Signed on', n.date && fmtDate(n.date)],
        ],
      }}
    />
  );
};

export const ModulesScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['modules'],
      noun: 'Module',
      list: () => modulesAPI.getAll().then(r => r.data),
      create: v => modulesAPI.create(v),
      update: (id, v) => modulesAPI.update(id, v),
      remove: id => modulesAPI.delete(id),
      fields: [
        { name: 'name', label: 'Name', required: true },
        { name: 'description', label: 'Description', type: 'multiline' },
      ],
      title: m => m.name,
      subtitle: m => m.description,
      emptyHint: 'Modules you add here can be picked in a quotation.',
    }}
  />
);

// ── Marketing ─────────────────────────────────────────────────────────────
const WORK_DONE = [
  'Video Editing',
  'Web Development',
  'App Development',
  'Software Development',
  'Digital Marketing',
  'UI/UX Design',
  'Hosting & Maintenance',
  'School Management System',
  'Counter Billing Software',
  'FMCG Retail and Wholesale Software',
  'Library Management Software',
  'Transport Management Software',
  'Lead Generation Software',
  'Hotel Management Software',
  'GST Billing Software',
  'Attendance & Payroll Software',
  'Academy Management Software',
  'Gym Management Software',
  'Clinic Management Software',
  'Other',
];

export const ReviewsScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['reviews'],
      noun: 'Review',
      list: () => reviewsAPI.getAll().then(r => r.data),
      create: v => reviewsAPI.create({ ...v, photo: v.photo || undefined }),
      update: (id, v) => reviewsAPI.update(id, v),
      remove: id => reviewsAPI.delete(id),
      fields: [
        { name: 'name', label: 'Name', required: true },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'brand', label: 'Brand' },
        { name: 'workDone', label: 'Work done', type: 'select', options: opts(WORK_DONE, v => v) },
        { name: 'rating', label: 'Rating (1 to 5)', type: 'number', required: true },
        { name: 'message', label: 'Testimonial', type: 'multiline', required: true },
        // The server takes at most 150 KB.
        { name: 'photo', label: 'Photo', type: 'image', imageSize: 240 },
        { name: 'approved', label: 'Show on the website', type: 'switch' },
      ],
      defaults: { rating: '5', approved: true },
      title: r => `${r.name || 'Review'}${r.brand ? ` · ${r.brand}` : ''}`,
      subtitle: r => `${'★'.repeat(Number(r.rating) || 0)} ${r.message || ''}`,
      image: r => r.photo,
      badge: r => (r.approved ? 'Approved' : 'Pending'),
      filters: all([
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
      ]),
      matches: (r, f) => !!r.approved === (f === 'approved'),
      actions: r => [
        r.approved
          ? { label: 'Hide', onPress: () => reviewsAPI.update(idOf(r), { approved: false }) }
          : {
              label: 'Approve',
              variant: 'success',
              onPress: () => reviewsAPI.update(idOf(r), { approved: true }),
            },
      ],
    }}
  />
);

const LOGO_CATEGORIES = [
  'general', 'web-development', 'app-development', 'software-development', 'digital-marketing',
  'video-editing', 'uiux-branding', 'hosting-maintenance', 'attendance', 'lead', 'gym', 'academy',
  'clinic', 'counter-billing', 'fmcg', 'gst-billing', 'hotel', 'library', 'school', 'transport',
];

export const BrandLogosScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['brand-logos'],
      noun: 'Logo',
      list: () => brandLogosAPI.getAll().then(r => (Array.isArray(r.data) ? r.data : r.data?.logos)),
      create: v => brandLogosAPI.create(v),
      update: (id, v) => brandLogosAPI.update(id, v),
      remove: id => brandLogosAPI.delete(id),
      fields: [
        { name: 'name', label: 'Brand name', required: true },
        { name: 'image', label: 'Logo', type: 'image', imageSize: 600, required: true },
        { name: 'categories', label: 'Pages it shows on', type: 'multiselect', options: opts(LOGO_CATEGORIES), required: true },
        { name: 'order', label: 'Order', type: 'number' },
        { name: 'active', label: 'Show on the website', type: 'switch' },
      ],
      defaults: { active: true, order: '0', categories: ['general'] },
      title: b => b.name,
      subtitle: b => asList(b.categories).map(titleCase).join(', '),
      image: b => b.image,
      badge: b => (b.active === false ? 'Inactive' : 'Active'),
      filters: all(opts(LOGO_CATEGORIES)),
      matches: (b, f) => asList(b.categories).includes(f),
    }}
  />
);

const SHOW_ON = [
  'none', 'web-development', 'software-development', 'app-development', 'video-editing',
  'digital-marketing', 'photography',
];

export const WorkGalleryScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['work-gallery'],
      noun: 'Work',
      list: () => workGalleryAPI.getAll().then(r => r.data),
      create: v => workGalleryAPI.create(v),
      update: (id, v) => workGalleryAPI.update(id, v),
      remove: id => workGalleryAPI.delete(id),
      fields: [
        { name: 'title', label: 'Title', required: true },
        { name: 'link', label: 'Link', type: 'url', placeholder: 'https://' },
        { name: 'thumbnailBase64', label: 'Picture', type: 'image' },
        { name: 'tech', label: 'Tech or tags' },
        { name: 'description', label: 'Description', type: 'multiline' },
        { name: 'rating', label: 'Rating (0 to 5)', type: 'number' },
        { name: 'showOn', label: 'Website page', type: 'select', options: opts(SHOW_ON) },
        { name: 'brand', label: 'Brand', show: f => f.showOn === 'software-development' },
        { name: 'location_state', label: 'State' },
        { name: 'location_city', label: 'City' },
        { name: 'note', label: 'Note', type: 'multiline' },
      ],
      defaults: { showOn: 'none', rating: '5' },
      title: w => w.title,
      subtitle: w => dots(w.tech, titleCase(w.showOn || 'none'), w.location_city),
      image: w => w.thumbnailBase64 || w.thumbnail,
      filters: all(opts(SHOW_ON)),
      matches: (w, f) => (w.showOn || 'none') === f,
      actions: w => (w.link ? [{ label: 'Open link', onPress: () => openUrl(w.link) }] : []),
    }}
  />
);

export const PhotosScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['photos'],
      noun: 'Photo',
      list: () => photosAPI.getAll().then(r => r.data),
      create: v => photosAPI.create({ ...v, title: v.title || 'Photo' }),
      update: (id, v) => photosAPI.update(id, v),
      remove: id => photosAPI.delete(id),
      fields: [
        { name: 'thumbnailBase64', label: 'Photo', type: 'image', required: true },
        { name: 'title', label: 'Title' },
        { name: 'category', label: 'Folder', placeholder: 'General' },
        { name: 'description', label: 'Description', type: 'multiline' },
        { name: 'link', label: 'Link', type: 'url' },
      ],
      initial: p => ({ thumbnailBase64: p.thumbnailBase64 || p.thumbnail || p.url || '' }),
      title: p => p.title || 'Photo',
      subtitle: p => dots(p.category || 'General', p.description),
      image: p => p.thumbnailBase64 || p.thumbnail || p.url,
    }}
  />
);

export const ReelsScreen = () => {
  // A reel record can hold many entries; the app edits the first and keeps the rest.
  const save = (v: any, old?: any) => {
    const first =
      v.category === 'cinematic'
        ? { brandName: v.brandName, youtubeLink: v.link, thumbnailBase64: v.thumb }
        : { title: v.entryTitle, link: v.link, thumbnailBase64: v.thumb };
    const list = [first, ...asList(v.category === 'cinematic' ? old?.cinematicEntries : old?.entries).slice(1)];
    return {
      category: v.category,
      brandName: v.brandName,
      entries: v.category === 'cinematic' ? [] : list,
      cinematicEntries: v.category === 'cinematic' ? list : [],
    };
  };
  const links = (r: any) =>
    [...asList(r.entries), ...asList(r.cinematicEntries)].filter(e => e.link || e.youtubeLink);
  return (
    <ResourceScreen
      config={{
        queryKey: ['reels'],
        noun: 'Reel',
        list: () => reelsAPI.getAll().then(r => r.data),
        create: v => reelsAPI.create(save(v)),
        update: (id, v, _, old) => reelsAPI.update(id, save(v, old)),
        remove: id => reelsAPI.delete(id),
        fields: [
          {
            name: 'category',
            label: 'Type',
            type: 'select',
            options: opts(['reel', 'cinematic', 'digital-marketing']),
            required: true,
          },
          { name: 'brandName', label: 'Brand name', required: true },
          { name: 'entryTitle', label: 'Reel title', show: f => f.category !== 'cinematic' },
          { name: 'link', label: 'Video link', type: 'url', required: true, placeholder: 'https://' },
          { name: 'thumb', label: 'Thumbnail', type: 'image', imageSize: 800 },
        ],
        defaults: { category: 'reel' },
        initial: r => {
          const e = r.category === 'cinematic' ? asList(r.cinematicEntries)[0] : asList(r.entries)[0];
          return {
            category: r.category || 'reel',
            entryTitle: e?.title || '',
            link: e?.link || e?.youtubeLink || '',
            thumb: e?.thumbnailBase64 || '',
          };
        },
        title: r => r.brandName || 'Reel',
        subtitle: r => dots(titleCase(r.category || 'reel'), `${links(r).length} videos`),
        image: r => links(r)[0]?.thumbnailBase64 || r.brandLogoBase64,
        filters: all(opts(['reel', 'cinematic', 'digital-marketing'])),
        matches: (r, f) => (r.category || 'reel') === f,
        actions: r =>
          links(r)
            .slice(0, 4)
            .map((e, i) => ({
              label: links(r).length > 1 ? `Play ${i + 1}` : 'Play',
              onPress: () => openUrl(e.link || e.youtubeLink),
            })),
      }}
    />
  );
};

// ── People ────────────────────────────────────────────────────────────────
export const AboutTeamScreen = () => {
  const pack = ({ instagram, linkedin, facebook, ...v }: any) => ({
    ...v,
    socialLinks: { instagram, linkedin, facebook },
  });
  return (
    <ResourceScreen
      config={{
        queryKey: ['about-team'],
        noun: 'Team member',
        list: () => aboutTeamAPI.getAll().then(r => r.data),
        create: v => aboutTeamAPI.create(pack(v)),
        update: (id, v) => aboutTeamAPI.update(id, pack(v)),
        remove: id => aboutTeamAPI.delete(id),
        fields: [
          { name: 'name', label: 'Name', required: true },
          { name: 'designation', label: 'Designation', required: true },
          { name: 'department', label: 'Department' },
          { name: 'phone', label: 'Phone', type: 'phone' },
          { name: 'imageUrl', label: 'Photo', type: 'image', imageSize: 500 },
          { name: 'instagram', label: 'Instagram', type: 'url' },
          { name: 'linkedin', label: 'LinkedIn', type: 'url' },
          { name: 'facebook', label: 'Facebook', type: 'url' },
          { name: 'order', label: 'Order', type: 'number' },
        ],
        defaults: { order: '0' },
        initial: m => ({
          instagram: m.socialLinks?.instagram || '',
          linkedin: m.socialLinks?.linkedin || '',
          facebook: m.socialLinks?.facebook || '',
        }),
        title: m => m.name,
        subtitle: m => dots(m.designation, m.department, m.phone),
        image: m => m.imageUrl,
      }}
    />
  );
};

const JOBS = [
  'Founder', 'Co-Founder', 'Web Developer', 'Editor', 'Designer', 'Project Manager', 'Lead Generator',
];

export const DevelopersScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['team'],
      noun: 'Team member',
      list: () => teamAPI.getAll().then(r => r.data),
      create: v => teamAPI.create(v),
      // Editing keeps the password and the login role as they are.
      update: (id, { password: _p, loginRole: _r, ...v }) => teamAPI.update(id, v),
      remove: id => teamAPI.delete(id),
      removeNote: 'Their login stops working too.',
      fields: [
        { name: 'name', label: 'Name', required: true },
        { name: 'email', label: 'Email', type: 'email', required: true },
        { name: 'password', label: 'Password', type: 'password', hint: 'Only used when you add someone new.' },
        { name: 'loginRole', label: 'Login access', type: 'select', options: opts(['staff', 'admin']) },
        { name: 'role', label: 'Job', type: 'select', options: opts(JOBS, v => v), required: true },
        { name: 'phone', label: 'Phone', type: 'phone', required: true },
        { name: 'address', label: 'Address', type: 'multiline' },
        { name: 'salary', label: 'Salary ₹', type: 'number' },
        { name: 'paymentAccountType', label: 'Paid through', type: 'select', options: opts(['None', 'UPI', 'Bank'], v => v) },
        { name: 'upiId', label: 'UPI ID', show: f => f.paymentAccountType === 'UPI' },
        { name: 'bankAccountHolderName', label: 'Account holder', show: f => f.paymentAccountType === 'Bank' },
        { name: 'bankAccountNumber', label: 'Account number', show: f => f.paymentAccountType === 'Bank' },
        { name: 'bankIfscCode', label: 'IFSC', show: f => f.paymentAccountType === 'Bank' },
        { name: 'bankName', label: 'Bank', show: f => f.paymentAccountType === 'Bank' },
      ],
      defaults: { loginRole: 'staff', paymentAccountType: 'None' },
      initial: m => ({ role: m.jobRole || m.role || '', loginRole: m.loginRole || 'staff' }),
      title: m => m.name,
      subtitle: m => dots(m.jobRole || m.role, m.email, m.phone),
      image: m => (/^(https?:|data:)/.test(m.avatar || '') ? m.avatar : undefined),
    }}
  />
);

export const UsersScreen = () => {
  const { user } = useAuth();
  return (
    <ResourceScreen
      config={{
        queryKey: ['users'],
        noun: 'User',
        list: () => usersAPI.getAll().then(r => r.data),
        update: (id, { password, ...v }) =>
          usersAPI.update(id, password ? { ...v, password } : v),
        remove: async id => {
          if (id === user?.id) throw new Error('You cannot delete your own login.');
          return usersAPI.delete(id);
        },
        removeNote: 'This person will not be able to sign in any more.',
        fields: [
          { name: 'name', label: 'Name', required: true },
          { name: 'email', label: 'Email', type: 'email', required: true },
          { name: 'role', label: 'Role', type: 'select', options: opts(['admin', 'staff', 'client', 'finance', 'marketing', 'project_manager']), required: true },
          { name: 'password', label: 'New password', type: 'password', hint: 'Leave empty to keep the current one.' },
        ],
        initial: () => ({ password: '' }),
        title: u => u.name || u.email,
        subtitle: u => u.email,
        badge: u => u.role,
        filters: all(opts(['admin', 'staff', 'client'])),
        matches: (u, f) => u.role === f,
      }}
    />
  );
};

// ── Support ───────────────────────────────────────────────────────────────
export const TICKET_CATEGORIES = ['General', 'Technical', 'Billing', 'Feature Request'];
export const TICKET_STATUSES = ['new', 'in_progress', 'resolved'];

export const SupportScreen = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const clients = useClients();
  const staff = asList(
    useQuery({
      queryKey: ['user-directory'],
      queryFn: () => usersAPI.directory().then(r => r.data),
    }).data,
  );
  return (
    <ResourceScreen
      config={{
        queryKey: ['support-tickets'],
        noun: 'Ticket',
        list: () => supportAPI.getAll().then(r => r.data),
        create: v =>
          supportAPI.create({
            ...v,
            client: clients.find(v.clientId)?.name || '',
            status: 'new',
            tags: [],
            activity: [
              {
                type: 'status_change',
                user: user?.name || 'Staff',
                message: 'Ticket created',
                timestamp: new Date(),
                newValue: 'new',
              },
            ],
          }),
        remove: id => supportAPI.delete(id),
        fields: [
          { name: 'title', label: 'Title', required: true },
          { name: 'description', label: 'Description', type: 'multiline', required: true },
          { name: 'clientId', label: 'Client', type: 'select', options: clients.options },
          { name: 'priority', label: 'Priority', type: 'select', options: opts(['low', 'medium', 'high', 'urgent']) },
          { name: 'category', label: 'Category', type: 'select', options: opts(TICKET_CATEGORIES, v => v) },
          { name: 'assignedTo', label: 'Assigned to', type: 'select', options: staff.map(u => ({ value: u.name, label: u.name })) },
          { name: 'dueDate', label: 'Due date', type: 'date' },
        ],
        defaults: { priority: 'medium', category: 'General' },
        title: t => t.title || t.subject || 'Ticket',
        subtitle: t =>
          dots(t.ticketNumber, t.client, t.category, t.priority && `${t.priority} priority`, fmtDate(t.createdAt)),
        badge: t => t.status || 'new',
        filters: all(opts(TICKET_STATUSES)),
        matches: (t, f) => (t.status || 'new') === f,
        actions: t => [
          { label: 'Open', onPress: () => navigation.navigate('SupportDetail', { id: idOf(t) }) },
        ],
      }}
    />
  );
};

// ── Nest HR credit bills ──────────────────────────────────────────────────
export const CreditBillsScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['credit-bills'],
      noun: 'Credit bill',
      list: () => creditBillsAPI.getAll().then(r => r.data?.bills),
      title: b => b.company?.name || b.invoiceNumber,
      subtitle: b =>
        dots(b.invoiceNumber, `${b.credits || 0} credits`, money(b.total), fmtDate(b.paidAt)),
      detail: b => [
        ['Bill no.', b.invoiceNumber],
        ['Company', b.company?.name],
        ['Email', b.company?.email],
        ['Credits', b.credits],
        ['Price', money(b.price)],
        ['GST', money(b.gst)],
        ['Total', money(b.total)],
        ['Paid', fmtDate(b.paidAt)],
      ],
      header: list => (
        <View style={s.stats}>
          <StatCard style={s.stat} label="Bills" value={list.length} />
          <StatCard style={s.stat} label="Total" value={money(list.reduce((n, b) => n + Number(b.total || 0), 0))} />
        </View>
      ),
    }}
  />
);

const s = StyleSheet.create({
  stats: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  stat: { minWidth: 0 },
});
