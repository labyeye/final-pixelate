import React, { ReactNode, useState } from 'react';
import {
  ActivityIndicator,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { Eye, EyeOff, LucideIcon } from 'lucide-react-native';
import { Colors } from '../../theme';
import { openUrl } from '../../utils';
import { a } from './styles';

export const Field = ({
  label,
  icon: Icon,
  secret,
  ...props
}: { label: string; icon?: LucideIcon; secret?: boolean } & TextInputProps) => {
  const [show, setShow] = useState(false);
  return (
    <View style={a.field}>
      <Text style={a.label}>{label}</Text>
      <View style={a.inputRow}>
        {Icon && <Icon size={16} color={Colors.mutedForeground} style={a.inputIcon} />}
        <TextInput
          style={a.input}
          placeholderTextColor={Colors.gray400}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry={secret && !show}
          accessibilityLabel={label}
          {...props}
        />
        {secret && (
          <TouchableOpacity
            style={a.eye}
            onPress={() => setShow(v => !v)}
            accessibilityLabel={show ? 'Hide password' : 'Show password'}
          >
            {show ? (
              <EyeOff size={16} color={Colors.mutedForeground} />
            ) : (
              <Eye size={16} color={Colors.mutedForeground} />
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

export const CodeField = ({
  label,
  onChangeText,
  ...props
}: { label: string } & TextInputProps) => (
  <View style={a.field}>
    <Text style={a.label}>{label}</Text>
    <TextInput
      style={a.codeInput}
      placeholder="000000"
      placeholderTextColor={Colors.gray400}
      keyboardType="number-pad"
      maxLength={6}
      autoFocus
      accessibilityLabel={label}
      onChangeText={onChangeText}
      {...props}
    />
  </View>
);

export const Primary = ({
  title,
  icon,
  loading,
  disabled,
  onPress,
}: {
  title: string;
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) => (
  <TouchableOpacity
    style={[a.primary, disabled && a.disabled]}
    onPress={onPress}
    disabled={disabled || loading}
    accessibilityRole="button"
  >
    {loading ? (
      <ActivityIndicator color={Colors.white} />
    ) : (
      <>
        {icon}
        <Text style={a.primaryText}>{title}</Text>
      </>
    )}
  </TouchableOpacity>
);

export const LinkText = ({
  title,
  icon,
  onPress,
}: {
  title: string;
  icon?: ReactNode;
  onPress: () => void;
}) => (
  <TouchableOpacity style={a.link} onPress={onPress} accessibilityRole="button">
    {icon}
    <Text style={a.linkText}>{title}</Text>
  </TouchableOpacity>
);

const LEGAL = 'https://www.pixelatenest.com/legal';
export const LegalLinks = () => (
  <Text style={a.legal}>
    By signing in you agree to the{' '}
    <Text style={a.linkText} onPress={() => openUrl(`${LEGAL}/terms-of-service.html`)}>
      Terms
    </Text>{' '}
    and{' '}
    <Text style={a.linkText} onPress={() => openUrl(`${LEGAL}/privacy-policy.html`)}>
      Privacy Policy
    </Text>
  </Text>
);

/** The server's rule; checked here so the person sees it before sending. */
export const passwordProblem = (p: string) =>
  p.length < 8 || !/[A-Z]/.test(p) || !/[a-z]/.test(p) || !/\d/.test(p)
    ? 'Use at least 8 characters with an upper-case letter, a lower-case letter and a number.'
    : null;
