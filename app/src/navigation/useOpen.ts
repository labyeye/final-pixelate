import { useNavigation } from '@react-navigation/native';
import type { NavItem } from './nav-config';

/** Opens a menu item. The two home pages live in their own tab. */
export const useOpen = () => {
  const navigation = useNavigation<any>();
  return (item: Pick<NavItem, 'route' | 'params'>) =>
    item.route === 'Dashboard' || item.route === 'ClientHome'
      ? navigation.navigate('HomeTab', { screen: item.route })
      : navigation.navigate(item.route, item.params);
};
