import React, { useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { announcementAPI } from '../../api';
import { Button, Card, Input, LoadingSpinner, SectionHeader } from '../../components/common';
import { ErrorState, SwitchRow } from '../../components/ui';
import { Colors } from '../../theme';
import { showError } from '../../utils';

const MAX = 200;

const AnnouncementsScreen = () => {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['announcement'], queryFn: () => announcementAPI.get().then(r => r.data) });
  const [text, setText] = useState('');
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!q.data) return;
    setText(q.data.text || '');
    setEnabled(!!q.data.enabled);
  }, [q.data]);
  if (q.isLoading) return <LoadingSpinner />;
  if (!q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  const save = async () => {
    setBusy(true);
    try {
      await announcementAPI.save({ text: text.trim(), enabled });
      await qc.invalidateQueries({ queryKey: ['announcement'] });
      setSaved(true);
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  };
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <Input
        label={`Text at the top of the website (${text.length}/${MAX})`}
        multiline
        maxLength={MAX}
        value={text}
        onChangeText={v => {
          setText(v);
          setSaved(false);
        }}
        style={{ minHeight: 90, textAlignVertical: 'top' }}
      />
      <SwitchRow
        label="Show on the website"
        value={enabled}
        onChange={v => {
          setEnabled(v);
          setSaved(false);
        }}
      />
      {!!text.trim() && (
        <>
          <SectionHeader title="How it looks" />
          <Card style={{ backgroundColor: enabled ? Colors.primary : Colors.gray500, marginBottom: 16 }} padding={12}>
            <Text style={{ color: Colors.white, textAlign: 'center', fontSize: 13 }}>{text.trim()}</Text>
          </Card>
        </>
      )}
      <Button label={saved ? 'Saved' : 'Save'} size="lg" loading={busy} disabled={enabled && !text.trim()} onPress={save} />
    </ScrollView>
  );
};

export default AnnouncementsScreen;
