import React from 'react';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { setTelemetryUser, trackScreen } from '../telemetry';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { RootStackParams } from './types';
import AuthStack from './AuthStack';
import MainTabs from './MainTabs';
import AnimatedSplashScreen from '../screens/AnimatedSplashScreen';

const Stack = createNativeStackNavigator<RootStackParams>();

const navRef = createNavigationContainerRef<RootStackParams>();
const trackCurrent = () => trackScreen(navRef.getCurrentRoute()?.name);

const RootNavigator = () => {
  const { user, loading } = useAuth();

  React.useEffect(() => setTelemetryUser(user?.id), [user?.id]);

  const [splashDone, setSplashDone] = React.useState(false);
  if (loading || !splashDone)
    return <AnimatedSplashScreen onDone={() => setSplashDone(true)} />;

  return (
    <NavigationContainer
      ref={navRef}
      onReady={trackCurrent}
      onStateChange={trackCurrent}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <Stack.Screen name="Main" component={MainTabs} />
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default RootNavigator;
