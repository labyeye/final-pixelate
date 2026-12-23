import React from 'react';
import { ScrollView } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { EmptyState } from '../../components/common';
import { MenuGroup } from '../../components/ui/menu';
import { useAuth } from '../../context/AuthContext';
import { visibleGroups } from '../../navigation/nav-config';
import { AppStackParams } from '../../navigation/types';

/** First page of a tab: the pages of one dashboard section. */
const HubScreen = () => {
  const { user } = useAuth();
  const { params } = useRoute<RouteProp<AppStackParams, 'Hub'>>();
  const group = visibleGroups(user).find(g => g.title === params.group);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
      {group ? <MenuGroup group={group} /> : <EmptyState title="Nothing is open to you here" />}
    </ScrollView>
  );
};

export default HubScreen;
