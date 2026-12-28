import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Briefcase, Receipt, Users } from 'lucide-react-native';
import { Colors } from '../theme';

const ICONS = [
  { Icon: Users, label: 'Clients' },
  { Icon: Briefcase, label: 'Projects' },
  { Icon: Receipt, label: 'Invoices' },
];

/** Three circles slide up one after another, then fade out. Same as NestHR. */
const AnimatedSplashScreen = ({ onDone }: { onDone: () => void }) => {
  const icons = useRef(ICONS.map(() => new Animated.Value(0))).current;
  const group = useRef(new Animated.Value(1)).current;
  const done = useRef(onDone);

  useEffect(() => {
    const run = Animated.sequence([
      Animated.stagger(
        280,
        icons.map(v =>
          Animated.timing(v, { toValue: 1, duration: 400, useNativeDriver: true }),
        ),
      ),
      Animated.delay(500),
      Animated.timing(group, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]);
    run.start(({ finished }) => finished && done.current());
    return () => run.stop();
  }, [icons, group]);

  return (
    <View style={s.screen}>
      <Animated.View style={[s.row, { opacity: group }]}>
        {ICONS.map(({ Icon, label }, i) => (
          <Animated.View
            key={label}
            style={[
              s.item,
              {
                opacity: icons[i],
                transform: [
                  {
                    translateY: icons[i].interpolate({
                      inputRange: [0, 1],
                      outputRange: [40, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={s.circle}>
              <Icon size={32} color={Colors.white} />
            </View>
            <Text style={s.label}>{label}</Text>
          </Animated.View>
        ))}
      </Animated.View>
    </View>
  );
};

const s = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', gap: 28 },
  item: { alignItems: 'center', gap: 12 },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { color: Colors.primary, fontSize: 12 },
});

export default AnimatedSplashScreen;
