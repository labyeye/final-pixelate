import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LayoutGrid, LogOut, Search, User } from 'lucide-react-native';
import { EmptyState, SearchBar } from '../../components/common';
import { ScreenHeader } from '../../components/ui';
import { Avatar, BellButton, MenuGroup } from '../../components/ui/menu';
import { useAuth } from '../../context/AuthContext';
import { visibleGroups } from '../../navigation/nav-config';
import { Box, Colors } from '../../theme';
import { confirm } from '../../utils';

const version: string = require('../../../package.json').version;

const MoreHomeScreen = () => {
  const navigation = useNavigation<any>();
  const params = useRoute<any>().params;
  const { user, logout } = useAuth();
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (params?.search) setSearching(true);
  }, [params]);

  const needle = q.trim().toLowerCase();
  const groups = visibleGroups(user)
    .map(g => ({
      ...g,
      items: g.items.filter(i => `${g.title} ${i.label}`.toLowerCase().includes(needle)),
    }))
    .filter(g => g.items.length);

  return (
    <View style={s.screen}>
      <ScreenHeader
        title="More"
        icon={<LayoutGrid size={20} color={Colors.primary} />}
        right={
          <View style={s.headRight}>
            <TouchableOpacity
              hitSlop={10}
              accessibilityLabel="Search pages"
              onPress={() => {
                setSearching(v => !v);
                setQ('');
              }}
            >
              <Search size={22} color={searching ? Colors.primary : Colors.black} />
            </TouchableOpacity>
            <BellButton />
          </View>
        }
      />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {searching && <SearchBar value={q} onChangeText={setQ} placeholder="Search pages…" />}
        {!needle && (
          <View style={s.hero}>
            <Avatar size={56} />
            <View style={s.flex}>
              <Text style={s.name} numberOfLines={1}>
                {user?.name || 'User'}
              </Text>
              <Text style={s.email} numberOfLines={1}>
                {user?.email}
              </Text>
              <View style={s.role}>
                <Text style={s.roleText}>
                  {(user?.role || 'user').replace(/_/g, ' ').toUpperCase()}
                </Text>
              </View>
            </View>
            <TouchableOpacity
              style={[s.heroBtn, { backgroundColor: '#eff6ff' }]}
              accessibilityLabel="Profile"
              onPress={() => navigation.navigate('Profile')}
            >
              <User size={18} color={Colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.heroBtn, { backgroundColor: '#fef2f2' }]}
              accessibilityLabel="Log out"
              onPress={() =>
                confirm('Log out?', 'You will need to sign in again.', 'Log out', logout)
              }
            >
              <LogOut size={18} color={Colors.destructive} />
            </TouchableOpacity>
          </View>
        )}
        {groups.map(g => (
          <MenuGroup key={g.title} group={g} />
        ))}
        {!groups.length && (
          <EmptyState title={needle ? `No page matches "${q}"` : 'No pages are open to you'} />
        )}
        <Text style={s.version}>Pixelate Nest v{version}</Text>
      </ScrollView>
    </View>
  );
};

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  flex: { flex: 1 },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  content: { padding: 16, gap: 22, paddingBottom: 60 },
  hero: { ...Box, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 },
  name: { fontSize: 16, color: Colors.black },
  email: { fontSize: 12, color: Colors.mutedForeground, marginTop: 2 },
  role: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: Colors.yellow,
    borderWidth: 2,
    borderColor: Colors.black,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  roleText: { fontSize: 10, color: Colors.black },
  heroBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.black,
    borderRadius: 8,
  },
  version: { textAlign: 'center', fontSize: 11, color: Colors.gray400 },
});

export default MoreHomeScreen;
