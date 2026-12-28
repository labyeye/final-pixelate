import React from 'react';
import { servicesAPI } from '../../api';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { money } from '../../utils';

const ServicesScreen = () => (
  <ResourceScreen
    config={{
      queryKey: ['services'],
      noun: 'Service',
      list: () => servicesAPI.getAll().then(r => r.data),
      create: v => servicesAPI.create(v),
      update: (id, v) => servicesAPI.update(id, v),
      remove: id => servicesAPI.delete(id),
      fields: [
        { name: 'name', label: 'Name', required: true },
        { name: 'hsnCode', label: 'HSN or SAC code', placeholder: '998314' },
        { name: 'price', label: 'Usual price ₹', type: 'number' },
        { name: 'description', label: 'Description', type: 'multiline' },
      ],
      title: x => x.name,
      subtitle: x =>
        [x.hsnCode && `HSN ${x.hsnCode}`, Number(x.price) > 0 && money(x.price), x.description]
          .filter(Boolean)
          .join(' · '),
    }}
  />
);

export default ServicesScreen;
