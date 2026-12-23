import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { authAPI } from '../../api';
import { Button, Card } from '../../components/common';
import { FormSheet, InfoRow, pickImage } from '../../components/ui';
import { Avatar } from '../../components/ui/menu';
import { useAuth } from '../../context/AuthContext';
import { Colors } from '../../theme';
import { confirm, showError, titleCase } from '../../utils';
import { PasswordSheet } from './AccountSecurityScreen';

const ProfileScreen = () => {
  const { user, logout, updateUser } = useAuth();
  const navigation = useNavigation<any>();
  const [sheet, setSheet] = useState<'edit' | 'password' | null>(null);
  const [busy, setBusy] = useState(false);

  const changePhoto = async () => {
    const img = await pickImage(600);
    if (!img) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append('file', { uri: img.uri, type: img.type, name: img.name } as any);
      const { data } = await authAPI.uploadAvatar(form);
      const profilePicture = data.url || data.path;
      await authAPI.updateMe({ profilePicture, avatarUrl: profilePicture });
      updateUser({ profilePicture, avatarUrl: profilePicture });
    } catch (e) {
      showError(e, 'Photo not changed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
        <Card style={s.card}>
          <View style={s.center}>
            <Avatar size={88} />
            <Text style={s.name}>{user?.name}</Text>
            <Text style={s.sub}>{titleCase(user?.role)}</Text>
            <Button label="Change photo" size="sm" variant="outline" loading={busy} onPress={changePhoto} style={{ marginTop: 12 }} />
          </View>
        </Card>
        <Card style={s.card}>
          <InfoRow label="Email" value={user?.email} />
          <InfoRow label="Phone" value={user?.phone || 'Not added'} />
          <Text style={s.sub}>Your phone number is used for login with a WhatsApp code.</Text>
        </Card>
        <View style={{ gap: 10 }}>
          <Button label="Edit name or phone" variant="outline" onPress={() => setSheet('edit')} />
          <Button label="Change password" variant="outline" onPress={() => setSheet('password')} />
          <Button label="Account security" variant="outline" onPress={() => navigation.navigate('AccountSecurity')} />
          <Button
            label="Sign out"
            variant="destructive"
            onPress={() => confirm('Sign out?', 'You will need to sign in again.', 'Sign out', logout)}
          />
        </View>
      </ScrollView>
      <FormSheet
        visible={sheet === 'edit'}
        title="Edit profile"
        fields={[
          { name: 'name', label: 'Name', required: true },
          { name: 'phone', label: 'Mobile number', type: 'phone' },
        ]}
        initial={{ name: user?.name || '', phone: user?.phone || '' }}
        onClose={() => setSheet(null)}
        onSubmit={async v => {
          await authAPI.updateMe(v);
          updateUser(v);
        }}
      />
      <PasswordSheet visible={sheet === 'password'} onClose={() => setSheet(null)} />
    </>
  );
};

const s = StyleSheet.create({
  card: { marginBottom: 14 },
  center: { alignItems: 'center' },
  name: { fontSize: 20, color: Colors.black, marginTop: 12 },
  sub: { fontSize: 13, color: Colors.mutedForeground, marginTop: 4 },
});

export default ProfileScreen;
