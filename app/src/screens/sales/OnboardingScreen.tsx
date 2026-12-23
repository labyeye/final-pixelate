import React from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { onboardingAPI } from '../../api';
import { Button } from '../../components/common';
import { ResourceScreen } from '../../components/ui/ResourceScreen';
import { fmtDate, idOf } from '../../utils';

const OnboardingScreen = () => {
  const navigation = useNavigation<any>();
  return (
    <View style={{ flex: 1 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <Button label="New onboarding" onPress={() => navigation.navigate('OnboardingForm', {})} />
      </View>
      <ResourceScreen
        config={{
          queryKey: ['onboarding'],
          noun: 'Onboarding',
          list: () => onboardingAPI.getAll().then(r => r.data),
          remove: id => onboardingAPI.delete(id),
          title: o => o.clientName || 'Client',
          subtitle: o => [o.projectName, o.createdAt && fmtDate(o.createdAt)].filter(Boolean).join(' · '),
          badge: o => o.status,
          actions: o => [
            { label: 'Open', onPress: () => navigation.navigate('OnboardingForm', { id: idOf(o) }) },
          ],
        }}
      />
    </View>
  );
};

export default OnboardingScreen;
