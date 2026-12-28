import { useQuery } from '@tanstack/react-query';
import { clientsAPI, projectsAPI, teamAPI } from '../api';
import { asList, idOf } from './index';

const useLookup = (key: string, fn: () => Promise<any>) => {
  const { data } = useQuery({ queryKey: [key], queryFn: () => fn().then(r => r.data) });
  const items = asList(data);
  return {
    items,
    find: (id: any) => items.find(i => id && [String(i._id), String(i.id)].includes(String(id))),
    options: items.map(i => ({
      value: idOf(i),
      label: i.name || i.title || i.email || 'Untitled',
    })),
  };
};

export const useClients = () => useLookup('clients', clientsAPI.getAll);
export const useProjects = () => useLookup('projects', projectsAPI.getAll);
export const useTeam = () => useLookup('team', teamAPI.getAll);
