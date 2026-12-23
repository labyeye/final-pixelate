import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { stackScreenOptions } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { Colors } from '../theme';
import { SCREENS } from './screens';
import { TabDef, tabsFor } from './tabs';
import type { AppStackParams } from './types';

const Tab = createBottomTabNavigator<any>();
const Stack = createNativeStackNavigator<AppStackParams>();

const TabStack = ({ route }: any) => {
  const { user } = useAuth();
  const tab = tabsFor(user).find(t => t.name === route.name);
  if (!tab) return null;
  return (
    <Stack.Navigator initialRouteName={tab.root} screenOptions={stackScreenOptions}>
      {SCREENS.map(([name, component, title, ownHeader]) => (
        <Stack.Screen
          key={name}
          name={name}
          component={component}
          initialParams={name === tab.root ? (tab.params as any) : undefined}
          options={({ route: r }: any) => ({
            title: typeof title === 'function' ? title(r.params) : title,
            headerShown: !ownHeader,
          })}
        />
      ))}
    </Stack.Navigator>
  );
};

const BAR_ROW = 60;
const FAB = 64;
const NOTCH_W = 60;
const NOTCH_DEPTH = 40;

const Bounce = ({ focused, children }: { focused: boolean; children: React.ReactNode }) => {
  const v = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(v, {
      toValue: focused ? 1 : 0,
      useNativeDriver: true,
      speed: 18,
      bounciness: 10,
    }).start();
  }, [focused, v]);
  return (
    <Animated.View
      style={{
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] }) },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
};

/** NestHR's bar: a white strip with a curved notch and the middle tab raised in it. */
const NotchTabBar = ({
  state,
  navigation,
  tabs,
}: BottomTabBarProps & { tabs: TabDef[] }) => {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const height = BAR_ROW + insets.bottom;
  const center = state.routes.length === 5 ? 2 : -1;
  const cx = width / 2;
  const end = `L${width + 2},0 L${width + 2},${height + 2} L-2,${height + 2} Z`;
  const path =
    center >= 0
      ? `M-2,0 L${cx - NOTCH_W},0 C${cx - NOTCH_W + 22},0 ${cx - 36},${NOTCH_DEPTH} ${cx},${NOTCH_DEPTH} C${cx + 36},${NOTCH_DEPTH} ${cx + NOTCH_W - 22},0 ${cx + NOTCH_W},0 ${end}`
      : `M-2,0 ${end}`;

  return (
    <View
      style={[s.bar, { height }]}
      onLayout={(e: LayoutChangeEvent) => setWidth(Math.floor(e.nativeEvent.layout.width))}
    >
      {width > 0 && (
        <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
          <Path
            d={path}
            fill={Colors.white}
            stroke={Colors.black}
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </Svg>
      )}
      <View style={[s.row, { paddingBottom: insets.bottom }]}>
        {state.routes.map((route, i) => {
          const tab = tabs.find(t => t.name === route.name);
          if (!tab) return null;
          const focused = state.index === i;
          const raised = i === center;
          const color = focused ? Colors.primary : Colors.mutedForeground;
          return (
            <TouchableOpacity
              key={route.key}
              style={s.item}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const e = navigation.emit({
                  type: 'tabPress',
                  target: route.key,
                  canPreventDefault: true,
                });
                if (e.defaultPrevented) return;
                // More always opens on its menu, not on the last page used there.
                if (tab.name === 'MoreTab')
                  navigation.navigate('MoreTab', { screen: 'MoreHome' });
                else if (!focused) navigation.navigate(route.name);
              }}
            >
              {raised ? (
                <>
                  <View style={s.fab}>
                    <tab.icon size={28} color={Colors.white} />
                  </View>
                  <View style={s.icon} />
                </>
              ) : (
                <Bounce focused={focused}>
                  <View style={s.icon}>
                    <tab.icon size={20} color={color} />
                  </View>
                </Bounce>
              )}
              <Text style={[s.label, { color }]} numberOfLines={1}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const MainTabs = () => {
  const { user } = useAuth();
  const tabs = tabsFor(user);
  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      backBehavior="initialRoute"
      screenOptions={{ headerShown: false }}
      tabBar={(props: BottomTabBarProps) => <NotchTabBar {...props} tabs={tabs} />}
    >
      {tabs.map(t => (
        <Tab.Screen key={t.name} name={t.name} component={TabStack} />
      ))}
    </Tab.Navigator>
  );
};

const s = StyleSheet.create({
  bar: { backgroundColor: 'transparent' },
  row: { flex: 1, flexDirection: 'row' },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icon: { width: 36, height: 26, alignItems: 'center', justifyContent: 'center' },
  fab: {
    position: 'absolute',
    top: -FAB / 2,
    width: FAB,
    height: FAB,
    borderRadius: FAB / 2,
    borderWidth: 2,
    borderColor: Colors.black,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 11, marginTop: 2 },
});

export default MainTabs;
