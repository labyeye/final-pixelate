import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import {
  ArrowRight,
  Lock,
  LogIn,
  Mail,
  Phone,
  Smartphone,
  Unlock,
} from 'lucide-react-native';
import { authAPI } from '../../api';
import { SwitchRow } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { AuthStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { errorText } from '../../utils';
import { CodeField, Field, LegalLinks, LinkText, Primary } from './parts';
import { a } from './styles';

const loginAnim = require('../../assets/lottie/login.json');
const otpAnim = require('../../assets/lottie/otp.json');
const whatsappIcon = require('../../assets/images/whatsapp.png');

type Step = 'email' | 'phone' | 'otp' | '2fa' | 'unlock';
const TITLE: Record<Step, string> = {
  email: 'Login',
  phone: 'Login',
  otp: 'Login',
  '2fa': 'Two-Factor Authentication',
  unlock: 'Account locked',
};
const digits = (t: string) => t.replace(/\D/g, '').slice(0, 6);

const LoginScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParams>>();
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(false);
  const [unlockSent, setUnlockSent] = useState(false);
  // Which sign-in the 2FA code belongs to.
  const [via, setVia] = useState<'password' | 'otp'>('password');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const mode = step === 'phone' || step === 'otp' ? 'phone' : 'email';
  const entrance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    entrance.setValue(0);
    Animated.timing(entrance, {
      toValue: 1,
      duration: 650,
      useNativeDriver: true,
    }).start();
  }, [mode, entrance]);
  const slideUp = (distance: number) => ({
    opacity: entrance,
    transform: [
      {
        translateY: entrance.interpolate({
          inputRange: [0, 1],
          outputRange: [distance, 0],
        }),
      },
    ],
  });

  const go = (next: Step) => {
    setError('');
    setStep(next);
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e: any) {
      const d = e?.response?.data;
      if (e?.response?.status === 423) {
        setUnlockSent(false);
        setOtp('');
        setStep('unlock');
      }
      setError(
        errorText(e, 'Could not sign in.') +
          (typeof d?.attemptsLeft === 'number' && d.attemptsLeft > 0
            ? ` ${d.attemptsLeft} ${d.attemptsLeft === 1 ? 'try' : 'tries'} left.`
            : ''),
      );
    } finally {
      setBusy(false);
    }
  };

  const finish = async (data: any, from: 'password' | 'otp') => {
    if (data?.twoFactorRequired) {
      setVia(from);
      setCode('');
      setStep('2fa');
      return;
    }
    if (!data?.token || !data?.user) throw new Error('The server did not sign you in.');
    await signIn(data.token, data.user);
  };

  const mail = email.trim().toLowerCase();
  const withPassword = (extra = {}) =>
    run(async () => {
      if (!mail || !password) throw new Error('Enter your email and password.');
      await finish((await authAPI.login(mail, password, extra)).data, 'password');
    });
  const sendOtp = () =>
    run(async () => {
      await authAPI.sendOtp(phone.trim());
      setOtp('');
      setStep('otp');
    });
  const withOtp = (extra = {}) =>
    run(async () =>
      finish((await authAPI.verifyOtp(phone.trim(), otp, extra)).data, 'otp'),
    );
  const verify2fa = () => {
    const extra = { code: code.trim(), rememberDevice: remember };
    return via === 'otp' ? withOtp(extra) : withPassword(extra);
  };
  const unlock = () =>
    run(async () => {
      if (!unlockSent) {
        await authAPI.unlock(mail);
        setUnlockSent(true);
        return;
      }
      await authAPI.unlock(mail, otp);
      setPassword('');
      setStep('email');
    });

  return (
    <KeyboardAvoidingView
      style={a.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          a.scroll,
          { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step !== '2fa' && step !== 'unlock' && (
          <Animated.View style={slideUp(50)}>
            <LottieView
              key={mode}
              source={mode === 'phone' ? otpAnim : loginAnim}
              autoPlay
              loop
              style={mode === 'phone' ? a.lottieOtp : a.lottieLogin}
            />
          </Animated.View>
        )}
        <Text style={a.title}>{TITLE[step]}</Text>
        {!!error && (
          <Text style={a.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}

        {step === 'email' && (
          <>
            <Animated.View style={slideUp(30)}>
              <Field
                label="Email Address"
                icon={Mail}
                value={email}
                onChangeText={setEmail}
                placeholder="Enter Email Address"
                keyboardType="email-address"
                autoComplete="email"
              />
              <Field
                label="Password"
                icon={Lock}
                secret
                value={password}
                onChangeText={setPassword}
                placeholder="Enter Password"
                autoComplete="password"
                onSubmitEditing={() => withPassword()}
              />
            </Animated.View>
            <Primary
              title="Sign In"
              icon={<LogIn size={16} color={Colors.white} />}
              loading={busy}
              onPress={() => withPassword()}
            />
            <LinkText
              title="Forgot Password?"
              onPress={() => navigation.navigate('ForgotPassword', { email: mail })}
            />
          </>
        )}

        {step === 'phone' && (
          <>
            <Field
              label="Phone Number"
              icon={Smartphone}
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 98765 43210"
              keyboardType="phone-pad"
              autoComplete="tel"
            />
            <Primary
              title="Send OTP on WhatsApp"
              icon={<Image source={whatsappIcon} style={a.whatsapp} />}
              loading={busy}
              disabled={!phone.trim()}
              onPress={sendOtp}
            />
          </>
        )}

        {step === 'otp' && (
          <>
            <CodeField
              label="Enter OTP (from WhatsApp)"
              value={otp}
              onChangeText={t => setOtp(digits(t))}
            />
            <Primary
              title="Verify OTP"
              icon={<ArrowRight size={16} color={Colors.white} />}
              loading={busy}
              disabled={otp.length < 6}
              onPress={() => withOtp()}
            />
            <LinkText title="← Change number / Resend" onPress={() => go('phone')} />
          </>
        )}

        {step === '2fa' && (
          <>
            <Text style={a.sub}>
              Enter the code from your authenticator app, or one of your backup codes.
            </Text>
            <CodeField
              label="Authentication Code"
              value={code}
              onChangeText={setCode}
              keyboardType="default"
              autoCapitalize="none"
              maxLength={12}
            />
            <SwitchRow
              label="Trust this phone"
              hint="Skip the code here next time"
              value={remember}
              onChange={setRemember}
            />
            <Primary
              title="Verify Code"
              icon={<ArrowRight size={16} color={Colors.white} />}
              loading={busy}
              disabled={code.trim().length < 6}
              onPress={verify2fa}
            />
            <LinkText title="← Back to login" onPress={() => go('email')} />
          </>
        )}

        {step === 'unlock' && (
          <>
            <Text style={a.sub}>
              {unlockSent
                ? `Enter the code we sent to ${mail || 'your email'}.`
                : 'There were too many wrong tries. Wait 15 minutes, or unlock now with a code sent to your email.'}
            </Text>
            {!unlockSent && (
              <Field
                label="Email Address"
                icon={Mail}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
              />
            )}
            {unlockSent && (
              <CodeField
                label="Unlock Code"
                value={otp}
                onChangeText={t => setOtp(digits(t))}
              />
            )}
            <Primary
              title={unlockSent ? 'Unlock account' : 'Email me a code'}
              icon={<Unlock size={16} color={Colors.white} />}
              loading={busy}
              disabled={unlockSent ? otp.length < 6 : !mail}
              onPress={unlock}
            />
            <LinkText title="← Back to login" onPress={() => go('email')} />
          </>
        )}

        {step !== '2fa' && step !== 'unlock' && (
          <>
            <View style={a.orRow}>
              <View style={a.orLine} />
              <Text style={a.orText}>Or login with</Text>
              <View style={a.orLine} />
            </View>
            <TouchableOpacity
              style={a.alt}
              onPress={() => go(mode === 'phone' ? 'email' : 'phone')}
              accessibilityRole="button"
              accessibilityLabel={
                mode === 'phone' ? 'Sign in with email' : 'Sign in with phone OTP'
              }
            >
              {mode === 'phone' ? (
                <Mail size={24} color={Colors.white} />
              ) : (
                <Phone size={24} color={Colors.white} />
              )}
            </TouchableOpacity>
            <Text style={a.altLabel}>{mode === 'phone' ? 'Email' : 'Phone'}</Text>
          </>
        )}
        <LegalLinks />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default LoginScreen;
