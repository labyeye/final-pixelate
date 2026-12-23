import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import { ArrowLeft, CheckCircle2, Lock, Mail } from 'lucide-react-native';
import { authAPI } from '../../api';
import { AuthStackParams } from '../../navigation/types';
import { Colors } from '../../theme';
import { errorText } from '../../utils';
import { CodeField, Field, LinkText, passwordProblem, Primary } from './parts';
import { a } from './styles';

const forgotAnim = require('../../assets/lottie/forgot.json');

type Step = 'email' | 'choose' | 'code' | 'done';
type Method = 'otp' | 'totp';

const ForgotPasswordScreen = () => {
  const navigation = useNavigation<NativeStackNavigationProp<AuthStackParams>>();
  const { params } = useRoute<RouteProp<AuthStackParams, 'ForgotPassword'>>();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('email');
  const [method, setMethod] = useState<Method>('otp');
  const [hasApp, setHasApp] = useState(false);
  const [email, setEmail] = useState(params?.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mail = email.trim().toLowerCase();

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const start = (m: Method) =>
    run(async () => {
      if (m === 'otp') await authAPI.sendResetCode(mail);
      setMethod(m);
      setCode('');
      setStep('code');
    });

  const next = () => {
    if (!/^\S+@\S+\.\S+$/.test(mail)) return setError('Enter a valid email address.');
    run(async () => {
      const { data } = await authAPI.resetMethods(mail);
      setHasApp(!!data?.totp);
      if (data?.totp) setStep('choose');
      else {
        await authAPI.sendResetCode(mail);
        setMethod('otp');
        setCode('');
        setStep('code');
      }
    });
  };

  const reset = () => {
    const problem =
      passwordProblem(password) || (password !== again ? 'The passwords do not match.' : null);
    if (problem) return setError(problem);
    run(async () => {
      await authAPI.resetPassword({ email: mail, password, [method]: code.trim() });
      setStep('done');
    });
  };

  const back = () => {
    setError('');
    if (step === 'code') setStep(hasApp ? 'choose' : 'email');
    else if (step === 'choose') setStep('email');
    else navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={a.screen}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          a.scroll,
          { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <LottieView source={forgotAnim} autoPlay loop style={a.lottieForgot} />

        {step === 'done' ? (
          <View style={a.success}>
            <View style={a.successIcon}>
              <CheckCircle2 size={32} color={Colors.success} />
            </View>
            <Text style={a.titleSmall}>All set</Text>
            <Text style={a.sub}>Your password has been reset. You can now sign in.</Text>
            <View style={{ alignSelf: 'stretch' }}>
              <Primary title="Back to Sign In" onPress={() => navigation.navigate('Login')} />
            </View>
          </View>
        ) : (
          <>
            <Text style={a.titleSmall}>
              {step === 'email'
                ? 'Forgot password?'
                : step === 'choose'
                ? 'How do you want to reset it?'
                : method === 'totp'
                ? 'Enter authenticator code'
                : 'Enter email code'}
            </Text>
            <Text style={a.sub}>
              {step === 'email'
                ? 'Enter the email address of your account.'
                : step === 'choose'
                ? 'Choose one of the methods set up on your account.'
                : method === 'totp'
                ? 'Open your authenticator app and enter the current 6-digit code.'
                : `If ${mail} has an account, a 6-digit code is on its way.`}
            </Text>
            {!!error && <Text style={a.error}>{error}</Text>}

            {step === 'email' && (
              <>
                <Field
                  label="Email Address"
                  icon={Mail}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Enter Email Address"
                  keyboardType="email-address"
                  autoComplete="email"
                  onSubmitEditing={next}
                />
                <Primary title="Continue" loading={busy} onPress={next} />
              </>
            )}

            {step === 'choose' && (
              <>
                <TouchableOpacity style={a.method} disabled={busy} onPress={() => start('otp')}>
                  <Text style={a.methodLabel}>Email code</Text>
                  <Text style={a.methodDesc}>Get a 6-digit code in your inbox</Text>
                </TouchableOpacity>
                <TouchableOpacity style={a.method} disabled={busy} onPress={() => start('totp')}>
                  <Text style={a.methodLabel}>Authenticator app</Text>
                  <Text style={a.methodDesc}>Enter the code from your authenticator app</Text>
                </TouchableOpacity>
              </>
            )}

            {step === 'code' && (
              <>
                <CodeField
                  label={method === 'totp' ? 'Authenticator Code' : 'Email Code'}
                  value={code}
                  onChangeText={t => setCode(t.replace(/\D/g, ''))}
                />
                <Field
                  label="New Password"
                  icon={Lock}
                  secret
                  value={password}
                  onChangeText={setPassword}
                  placeholder="8+ characters, upper, lower and a number"
                />
                <Field
                  label="Confirm New Password"
                  icon={Lock}
                  secret
                  value={again}
                  onChangeText={setAgain}
                />
                <Primary
                  title="Reset Password"
                  loading={busy}
                  disabled={code.length < 6 || !password}
                  onPress={reset}
                />
              </>
            )}

            <LinkText
              title={step === 'email' ? 'Back to Sign In' : 'Back'}
              icon={<ArrowLeft size={14} color={Colors.primary} />}
              onPress={back}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default ForgotPasswordScreen;
