import React, { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { newsletterAPI } from '../../api';
import { Button, Input } from '../../components/common';
import { pickImage } from '../../components/ui';
import { Colors } from '../../theme';
import { confirm, showError } from '../../utils';

const NewsletterScreen = () => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [banner, setBanner] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append('subject', subject.trim());
      form.append('message', message.trim());
      if (banner) form.append('banner', { uri: banner.uri, type: banner.type, name: banner.name } as any);
      const { data } = await newsletterAPI.send(form);
      Alert.alert('Newsletter sent', data?.sent != null ? `Sent to ${data.sent} people.` : undefined);
      setSubject('');
      setMessage('');
      setBanner(null);
    } catch (e) {
      showError(e, 'Not sent');
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 13, color: Colors.mutedForeground, marginBottom: 14 }}>
          This email goes to every newsletter subscriber.
        </Text>
        <Input label="Subject *" value={subject} onChangeText={setSubject} />
        <Input label="Message *" multiline value={message} onChangeText={setMessage} style={{ minHeight: 180, textAlignVertical: 'top' }} />
        {banner && (
          <Image
            source={{ uri: banner.uri }}
            style={{ width: '100%', height: 150, marginBottom: 10 }}
            resizeMode="contain"
            accessibilityLabel="Chosen banner"
          />
        )}
        <Button
          label={banner ? 'Remove banner' : 'Add a banner picture'}
          variant="outline"
          style={{ marginBottom: 12 }}
          onPress={async () => setBanner(banner ? null : await pickImage(1400))}
        />
        <Button
          label="Send newsletter"
          size="lg"
          loading={busy}
          disabled={!subject.trim() || !message.trim()}
          onPress={() => confirm('Send to all subscribers?', subject.trim(), 'Send', send, false)}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default NewsletterScreen;
