import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, ChevronRight, Menu, Search } from 'lucide-react-native';
import { notificationsAPI } from '../../api';
import { BASE_URL } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import type { NavGroup } from '../../navigation/nav-config';
import { useOpen } from '../../navigation/useOpen';
import { Box, Colors } from '../../theme';
import { asList } from '../../utils';

export const useUnread = () => {
  const { isClient } = useAuth();
  const { data } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsAPI.unread().then(r => r.data),
    // The server does not let clients read this.
    enabled: !isClient,
    refetchInterval: 60_000,
  });
  return asList(data).length;
};

export const Avatar = ({ size = 34 }: { size?: number }) => {
  const { user } = useAuth();
  const path = user?.avatarUrl || user?.avatar || user?.profilePicture;
  // Uploaded photos come back as a path on the server.
  const uri = path?.startsWith('/') ? BASE_URL.replace(/\/api\/?$/, '') + path : path;
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return uri && /^(https?:|data:)/.test(uri) ? (
    <Image source={{ uri }} style={[s.avatar, shape]} />
  ) : (
    <View style={[s.avatar, shape]}>
      <Text style={[s.avatarText, { fontSize: size * 0.42 }]}>
        {(user?.name || 'U')[0].toUpperCase()}
      </Text>
    </View>
  );
};

export const BellButton = () => {
  const navigation = useNavigation<any>();
  const { isClient } = useAuth();
  const unread = useUnread();
  if (isClient) return null;
  return (
    <TouchableOpacity
      onPress={() => navigation.navigate('Notifications')}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={`Notifications, ${unread} unread`}
    >
      <Bell size={23} color={Colors.black} />
      {unread > 0 && (
        <View style={s.badge}>
          <Text style={s.badgeText}>{unread > 9 ? '9+' : unread}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

/** Home header: menu · search · bell · avatar, then the greeting and title. */
export const HomeHeader = ({ title }: { title: string }) => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const h = new Date().getHours();
  const greeting = h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
  const more = (search?: boolean) =>
    navigation.navigate('MoreTab', { screen: 'MoreHome', params: { search: !!search } });
  return (
    <View style={[s.home, { paddingTop: insets.top + 12 }]}>
      <View style={s.homeRow}>
        <TouchableOpacity onPress={() => more()} hitSlop={10} accessibilityLabel="Menu">
          <Menu size={24} color={Colors.black} />
        </TouchableOpacity>
        <View style={s.homeRight}>
          <TouchableOpacity onPress={() => more(true)} hitSlop={10} accessibilityLabel="Search">
            <Search size={23} color={Colors.black} />
          </TouchableOpacity>
          <BellButton />
          <TouchableOpacity
            onPress={() => navigation.navigate('Profile')}
            accessibilityLabel="Profile"
          >
            <Avatar />
          </TouchableOpacity>
        </View>
      </View>
      <Text style={s.greet}>
        {greeting}, {(user?.name || 'there').split(' ')[0]}
      </Text>
      <Text style={s.homeTitle}>{title}</Text>
    </View>
  );
};

/** One titled group of menu rows. */
export const MenuGroup = ({ group }: { group: NavGroup }) => {
  const open = useOpen();
  return (
    <View>
      <View style={s.head}>
        <View style={[s.bar, { backgroundColor: group.color }]} />
        <Text style={s.title}>{group.title}</Text>
        <View style={s.line} />
        <Text style={s.count}>{group.items.length}</Text>
      </View>
      <View style={s.list}>
        {group.items.map((item, i) => (
          <TouchableOpacity
            key={item.href}
            style={[s.row, i > 0 && s.rowLine]}
            activeOpacity={0.7}
            onPress={() => open(item)}
          >
            <item.icon size={22} color={group.color} />
            <Text style={s.label} numberOfLines={1}>
              {item.label}
            </Text>
            <ChevronRight size={18} color={Colors.mutedForeground} />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  avatar: {
    borderWidth: 2,
    borderColor: Colors.black,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: Colors.white },
  badge: {
    position: 'absolute',
    top: -5,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: Colors.destructive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: Colors.white, fontSize: 10 },
  home: { paddingHorizontal: 16, paddingBottom: 12, backgroundColor: Colors.white },
  homeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  homeRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  greet: { fontSize: 14, color: Colors.gray700, marginTop: 14 },
  homeTitle: { fontSize: 28, color: Colors.black, marginTop: 2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  bar: { width: 4, height: 16, borderRadius: 2 },
  title: { fontSize: 13, fontWeight: '700', color: Colors.black, letterSpacing: 0.3 },
  line: { flex: 1, height: 1, backgroundColor: Colors.divider },
  count: { fontSize: 11, fontWeight: '700', color: Colors.mutedForeground },
  list: { ...Box, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  rowLine: { borderTopWidth: 1, borderTopColor: Colors.divider },
  label: { flex: 1, fontSize: 15, fontWeight: '500', color: Colors.black },
});
