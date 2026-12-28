import React, { useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowLeft, Send } from 'lucide-react-native';
import { Colors } from '../../theme';
import { errorText, fmtDateTime } from '../../utils';
import { PlainInput } from './index';

export type ChatMessage = { id: string; mine: boolean; text: string; at: any; status?: string };

/** One WhatsApp conversation: newest at the bottom, with a reply box. */
export const Chat = ({
  name,
  phone,
  messages,
  windowOpen,
  onBack,
  onSend,
}: {
  name: string;
  phone: string;
  messages: ChatMessage[];
  windowOpen: boolean;
  onBack: () => void;
  onSend: (text: string) => Promise<any>;
}) => {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const send = async () => {
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setError('');
    try {
      await onSend(t);
      setText('');
    } catch (e) {
      setError(errorText(e, 'Not sent.'));
    } finally {
      setBusy(false);
    }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <View style={s.head}>
        <TouchableOpacity onPress={onBack} hitSlop={12} accessibilityLabel="Back to conversations">
          <ArrowLeft size={22} color={Colors.black} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={s.name} numberOfLines={1}>
            {name || phone}
          </Text>
          <Text style={s.meta}>+{phone.replace(/^\+/, '')}</Text>
        </View>
      </View>
      <FlatList
        inverted
        data={[...messages].reverse()}
        keyExtractor={m => m.id}
        style={{ backgroundColor: '#EFEAE2' }}
        contentContainerStyle={{ padding: 12 }}
        renderItem={({ item: m }) => (
          <View style={[s.bubble, m.mine ? s.mine : s.theirs]}>
            <Text style={s.text}>{m.text}</Text>
            <Text style={s.when}>{[fmtDateTime(m.at), m.mine && m.status].filter(Boolean).join(' · ')}</Text>
          </View>
        )}
      />
      {!windowOpen && (
        <Text style={s.closed}>
          More than 24 hours since their last message. A free reply will fail until they write again.
        </Text>
      )}
      {!!error && <Text style={s.error}>{error}</Text>}
      <View style={s.bar}>
        <View style={{ flex: 1 }}>
          <PlainInput value={text} onChangeText={setText} placeholder="Type a reply" multiline />
        </View>
        <TouchableOpacity
          style={[s.send, (!text.trim() || busy) && { opacity: 0.5 }]}
          disabled={!text.trim() || busy}
          onPress={send}
          accessibilityLabel="Send"
        >
          <Send size={18} color={Colors.white} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const s = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderBottomWidth: 2,
    borderBottomColor: Colors.black,
    backgroundColor: Colors.white,
  },
  name: { fontSize: 16, color: Colors.black },
  meta: { fontSize: 12, color: Colors.mutedForeground },
  bubble: { maxWidth: '82%', padding: 10, marginBottom: 8, borderWidth: 1, borderColor: Colors.divider },
  mine: { alignSelf: 'flex-end', backgroundColor: '#D9FDD3' },
  theirs: { alignSelf: 'flex-start', backgroundColor: Colors.white },
  text: { fontSize: 14, color: Colors.black, lineHeight: 20 },
  when: { fontSize: 10, color: Colors.mutedForeground, textAlign: 'right', marginTop: 4 },
  closed: { fontSize: 12, color: '#92400E', backgroundColor: '#FFFBEB', padding: 10 },
  error: { fontSize: 12, color: Colors.destructive, padding: 10 },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    padding: 10,
    borderTopWidth: 2,
    borderTopColor: Colors.black,
    backgroundColor: Colors.white,
  },
  send: { width: 46, height: 46, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
});
