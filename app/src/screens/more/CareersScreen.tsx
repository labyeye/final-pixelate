import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { careersAPI } from '../../api';
import { Option } from '../../components/ui';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { idOf } from '../../utils';

const DEPARTMENTS: Option[] = [
  { value: 'development', label: 'Development' },
  { value: 'design', label: 'Design' },
  { value: 'video', label: 'Video editing' },
  { value: 'marketing', label: 'Marketing' },
  { value: 'management', label: 'Management' },
];
const same = (xs: string[]): Option[] => xs.map(value => ({ value, label: value }));

const CareersScreen = () => {
  const navigation = useNavigation<any>();
  return (
    <ResourceScreen
      config={{
        queryKey: ['careers'],
        noun: 'Job',
        list: () => careersAPI.getAll().then(r => r.data),
        create: v => careersAPI.create(v),
        update: (id, v) => careersAPI.update(id, v),
        remove: id => careersAPI.delete(id),
        fields: [
          { name: 'title', label: 'Job title', required: true },
          { name: 'department', label: 'Department', type: 'select', options: DEPARTMENTS, required: true },
          { name: 'location', label: 'Place', required: true },
          {
            name: 'type',
            label: 'Type',
            type: 'select',
            required: true,
            options: same(['Full-Time', 'Part-Time', 'Contract', 'Freelance', 'Internship']),
          },
          { name: 'experience', label: 'Experience', placeholder: '1 to 2 years' },
          {
            name: 'salaryType',
            label: 'Pay',
            type: 'select',
            options: [
              { value: 'paid', label: 'Paid' },
              { value: 'unpaid', label: 'Unpaid' },
            ],
          },
          { name: 'salary', label: 'Salary', show: f => f.salaryType !== 'unpaid' },
          { name: 'duration', label: 'Length', placeholder: '6 months' },
          { name: 'description', label: 'Description', type: 'multiline', required: true },
          { name: 'requirements', label: 'Requirements', type: 'lines' },
          { name: 'responsibilities', label: 'Responsibilities', type: 'lines' },
          { name: 'tags', label: 'Tags', type: 'lines' },
          { name: 'imageUrl', label: 'Image link', type: 'url' },
          {
            name: 'status',
            label: 'Status',
            type: 'select',
            options: [
              { value: 'active', label: 'Active' },
              { value: 'closed', label: 'Closed' },
            ],
          },
        ],
        defaults: { salaryType: 'paid', status: 'active' },
        title: j => j.title || 'Job',
        subtitle: j =>
          [DEPARTMENTS.find(d => d.value === j.department)?.label || j.department, j.location, j.type]
            .filter(Boolean)
            .join(' · '),
        badge: j => j.status || 'active',
        actions: j => [
          { label: 'See applications', onPress: () => navigation.navigate('CareerDetail', { id: idOf(j) }) },
        ],
      }}
    />
  );
};

export default CareersScreen;
