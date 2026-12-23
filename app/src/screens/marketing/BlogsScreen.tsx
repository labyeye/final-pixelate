import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { blogsAPI } from '../../api';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { fmtDate, idOf } from '../../utils';

const BlogsScreen = () => {
  const navigation = useNavigation<any>();
  return (
    <ResourceScreen
      config={{
        queryKey: ['blogs'],
        noun: 'Blog',
        list: () => blogsAPI.getAll().then(r => r.data),
        // The website links posts by this number, like the dashboard does.
        create: v => blogsAPI.create({ id: Date.now(), ...v }),
        update: (id, v) => blogsAPI.update(id, v),
        remove: id => blogsAPI.delete(id),
        removeNote: 'It will also go away from the website.',
        fields: [
          { name: 'title', label: 'Title', required: true },
          { name: 'category', label: 'Category' },
          { name: 'excerpt', label: 'Short summary', type: 'multiline' },
          { name: 'content', label: 'Content', type: 'multiline' },
          { name: 'image', label: 'Cover photo', type: 'image', imageSize: 1200 },
        ],
        title: b => b.title || 'Blog',
        subtitle: b => [b.category, b.createdAt && fmtDate(b.createdAt)].filter(Boolean).join(' · '),
        image: b => b.image || undefined,
        actions: b => [{ label: 'Read', onPress: () => navigation.navigate('BlogDetail', { id: idOf(b) }) }],
      }}
    />
  );
};

export default BlogsScreen;
