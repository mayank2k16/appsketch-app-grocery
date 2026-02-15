import { useRouter } from 'expo-router';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { showMessage } from 'react-native-flash-message';
import { continueAuth, signInAfterVerify, verifyOtp } from '@/api/auth';
import type { AuthNextStep, ContinueAuthResponse } from '@/api/auth/types';
import { Button, Text, View } from '@/components/ui';
import { ControlledInput } from '@/components/ui/input';
import { FocusAwareStatusBar } from '@/components/ui';
const PRIMARY = '#2563EB';

type ContactForm = { contact: string };
type NameForm = { name: string };
type OtpForm = { otp: string };

type Step = 'contact' | 'name' | 'otp';

export function ContinueAuthForm() {
  const router = useRouter();
  const [step, setStep] = React.useState<Step>('contact');
  const [loading, setLoading] = React.useState(false);
  const [authState, setAuthState] = React.useState<{
    nextStep: AuthNextStep | null;
    otpSentVia?: string;
    email?: string;
    phone?: string;
  } | null>(null);

  const contactForm = useForm<ContactForm>({
    defaultValues: { contact: '' },
  });
  const contactRules = {
    contact: {
      required: 'Please enter your email or phone number',
      validate: (v: string) => {
        const t = v?.trim();
        if (!t) return true;
        if (t.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return 'Please enter a valid email address';
        return true;
      },
    },
  };
  const nameForm = useForm<NameForm>({
    defaultValues: { name: '' },
  });
  const nameRules = { name: { required: 'Please enter your name' } };
  const otpForm = useForm<OtpForm>({
    defaultValues: { otp: '' },
  });
  const otpRules = {
    otp: {
      required: 'Please enter the verification code',
      minLength: { value: 1, message: 'Enter the code we sent you' },
    },
  };

  const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  async function handleContinueContact(data: ContactForm) {
    const contact = data.contact.trim();
    if (!contact) return;
    setLoading(true);
    try {
      const payload = isEmail(contact)
        ? { email: contact }
        : { phone: contact };
      const res: ContinueAuthResponse = await continueAuth(payload);
      setAuthState({
        nextStep: res.next_step,
        otpSentVia: res.otp_sent_via,
        email: payload.email,
        phone: payload.phone,
      });
      if (res.next_step === 'ASK_NAME') {
        setStep('name');
      } else if (res.next_step === 'VERIFY_OTP') {
        setStep('otp');
        showMessage({
          message: `We've sent a verification code to your ${payload.email ? 'email' : 'phone'}.`,
          type: 'success',
        });
      }
    } catch (err: unknown) {
      showErrorFlash(err, 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitName(data: NameForm) {
    const name = (data?.name ?? '').toString().trim();
    if (!name) {
      showMessage({ message: 'Please enter your name', type: 'danger' });
      return;
    }
    if (!authState) return;
    setLoading(true);
    try {
      const payload = authState.email
        ? { email: authState.email, name }
        : { phone: authState.phone, name };
      const res: ContinueAuthResponse = await continueAuth(payload);
      setAuthState((prev) =>
        prev ? { ...prev, nextStep: res.next_step, otpSentVia: res.otp_sent_via } : null
      );
      setStep('otp');
      showMessage({
        message: `We've sent a verification code to your ${authState.email ? 'email' : 'phone'}.`,
        type: 'success',
      });
    } catch (err: unknown) {
      showErrorFlash(err, 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function onNameContinuePress() {
    const name = (nameForm.getValues('name') ?? '').toString().trim();
    await handleSubmitName({ name });
  }

  async function handleVerifyOtp(data: OtpForm) {
    const otp = (data?.otp ?? '').toString().trim();
    if (!otp) {
      showMessage({ message: 'Please enter the verification code', type: 'danger' });
      return;
    }
    if (!authState?.email && !authState?.phone) {
      showMessage({ message: 'Session expired. Please start again.', type: 'danger' });
      setStep('contact');
      setAuthState(null);
      return;
    }
    setLoading(true);
    try {
      const payload = authState.email
        ? { otp, email: authState.email }
        : { otp, phone: authState.phone };
      const tokens = await verifyOtp(payload);
      signInAfterVerify(tokens);
      showMessage({
        message: "You're in! Welcome.",
        type: 'success',
      });
      router.replace('/tenant-selector');
    } catch (err: unknown) {
      showErrorFlash(err, 'Invalid code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  }

  async function onVerifyPress() {
    // Call API directly on press so it always fires (avoid handleSubmit blocking on validation)
    const otp = (otpForm.getValues('otp') ?? '').toString().trim();
    await handleVerifyOtp({ otp });
  }

  function showErrorFlash(err: unknown, fallback: string) {
    let message: string | null = null;
    if (err && typeof err === 'object' && 'response' in err) {
      const res = (err as { response?: { data?: unknown } }).response?.data;
      if (typeof res === 'object' && res !== null && 'detail' in res) {
        const d = (res as { detail: unknown }).detail;
        message = Array.isArray(d) ? d.map(String).join(' ') : String(d);
      }
    }
    showMessage({ message: message || fallback, type: 'danger' });
  }

  function handleBack() {
    if (step === 'name' || step === 'otp') {
      setStep('contact');
      setAuthState(null);
    }
  }

  return (
    <>
      <FocusAwareStatusBar />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={20}
      >
        <ScrollView
          className="flex-1 bg-white"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 32,
            paddingVertical: 48,
            maxWidth: 440,
            width: '100%',
            alignSelf: 'center',
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="w-full">
          {step === 'contact' && (
            <>
              <Text className="text-2xl font-bold text-gray-900 mb-1">
                Welcome to Fashion
              </Text>
              <Text className="text-gray-600 mb-8">
                Continue with your email or phone number to sign in or create an account.
              </Text>
              <ControlledInput
                control={contactForm.control}
                name="contact"
                label="Email or phone"
                placeholder="you@example.com or +1234567890"
                keyboardType="email-address"
                autoCapitalize="none"
                rules={contactRules}
              />
              <Button
                label="Continue"
                onPress={contactForm.handleSubmit(handleContinueContact)}
                loading={loading}
                className="mt-4 rounded-xl"
                style={{ backgroundColor: PRIMARY }}
                textClassName="text-white"
              />
            </>
          )}

          {step === 'name' && (
            <>
              <Text className="text-2xl font-bold text-gray-900 mb-1">
                What's your name?
              </Text>
              <Text className="text-gray-600 mb-8">
                We'll use this to personalize your experience.
              </Text>
              <ControlledInput
                control={nameForm.control}
                name="name"
                label="Full name"
                placeholder="Enter your name"
                rules={nameRules}
              />
              <Button
                label="Continue"
                onPress={() => void onNameContinuePress()}
                loading={loading}
                className="mt-4 rounded-xl"
                style={{ backgroundColor: PRIMARY }}
                textClassName="text-white"
              />
              <Button
                label="Back"
                variant="ghost"
                onPress={handleBack}
                disabled={loading}
                className="mt-2"
              />
            </>
          )}

          {step === 'otp' && (
            <>
              <Text className="text-2xl font-bold text-gray-900 mb-1">
                Enter verification code
              </Text>
              <Text className="text-gray-600 mb-8">
                We sent a code to {authState?.email ?? authState?.phone ?? 'you'}.
                {authState?.otpSentVia === 'email'
                  ? ' Check your email.'
                  : ' Check your messages.'}
              </Text>
              <ControlledInput
                control={otpForm.control}
                name="otp"
                label="Verification code"
                placeholder="000000"
                keyboardType="number-pad"
                maxLength={6}
                rules={otpRules}
              />
              <Button
                label="Verify"
                onPress={() => void onVerifyPress()}
                loading={loading}
                className="mt-4 rounded-xl"
                style={{ backgroundColor: PRIMARY }}
                textClassName="text-white"
              />
              <Button
                label="Back"
                variant="ghost"
                onPress={handleBack}
                disabled={loading}
                className="mt-2"
              />
            </>
          )}
        </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
