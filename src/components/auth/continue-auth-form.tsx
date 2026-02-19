import { useRouter } from 'expo-router';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  ImageBackground,
  StatusBar,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { showMessage } from 'react-native-flash-message';
import { continueAuth, signInAfterVerify, verifyOtp } from '@/api/auth';
import type { AuthNextStep, ContinueAuthResponse } from '@/api/auth/types';
import { FocusAwareStatusBar } from '@/components/ui';
import { ControlledInput } from '@/components/ui/input';

const { width, height } = Dimensions.get('window');

// ─── Brand config ─────────────────────────────────────────────────────────────
const BRAND_NAME    = 'FANCY';
const BRAND_TAGLINE = 'Best Fashion Shopping App';

// Hero images — cycles through for a living background
const HERO_IMAGES = [
  'https://femina.wwmindia.com/content/2020/apr/fashionsilde-011588243743.jpg',
  'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80',
  'https://www.fashiongonerogue.com/wp-content/uploads/2022/01/Imaan-Hammam-Black-Model-fashionstock.jpg',
];

// ─── Types ────────────────────────────────────────────────────────────────────
type ContactForm = { contact: string };
type NameForm    = { name: string };
type OtpForm     = { otp: string };
type Step        = 'contact' | 'name' | 'otp';

// ─── Slow Ken Burns animated background ──────────────────────────────────────
function AnimatedHero({ children }: { children: React.ReactNode }) {
  const [imgIdx, setImgIdx]     = React.useState(0);
  const [nextIdx, setNextIdx]   = React.useState(1);
  const crossfade               = React.useRef(new Animated.Value(0)).current;
  const scale1                  = React.useRef(new Animated.Value(1)).current;
  const scale2                  = React.useRef(new Animated.Value(1.08)).current;
  const translateX1             = React.useRef(new Animated.Value(0)).current;
  const translateX2             = React.useRef(new Animated.Value(12)).current;

  const runKenBurns = (scaleAnim: Animated.Value, txAnim: Animated.Value, reverse = false) => {
    scaleAnim.setValue(reverse ? 1.08 : 1);
    txAnim.setValue(reverse ? 12 : 0);
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: reverse ? 1 : 1.08,
        duration: 7000,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(txAnim, {
        toValue: reverse ? 0 : 12,
        duration: 7000,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();
  };

  React.useEffect(() => {
    // Start Ken Burns on the current image
    runKenBurns(scale1, translateX1, false);

    const crossTimer = setTimeout(() => {
      // Start Ken Burns on next image
      runKenBurns(scale2, translateX2, true);
      // Crossfade in
      Animated.timing(crossfade, {
        toValue: 1,
        duration: 1800,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        // Swap images
        setImgIdx(nextIdx);
        setNextIdx((nextIdx + 1) % HERO_IMAGES.length);
        crossfade.setValue(0);
      });
    }, 5000);

    return () => clearTimeout(crossTimer);
  }, [imgIdx, nextIdx]);

  return (
    <View style={StyleSheet.absoluteFill}>
      {/* Layer 1 — current image */}
      <Animated.Image
        source={{ uri: HERO_IMAGES[imgIdx] }}
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [{ scale: scale1 }, { translateX: translateX1 }],
          },
        ]}
        resizeMode="cover"
      />
      {/* Layer 2 — next image, fades in */}
      <Animated.Image
        source={{ uri: HERO_IMAGES[nextIdx] }}
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: crossfade,
            transform: [{ scale: scale2 }, { translateX: translateX2 }],
          },
        ]}
        resizeMode="cover"
      />
      {/* Soft multi-layer vignette — no hard edge */}
      <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.08)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.85, backgroundColor: 'rgba(0,0,0,0.10)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.70, backgroundColor: 'rgba(0,0,0,0.13)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.55, backgroundColor: 'rgba(0,0,0,0.15)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.42, backgroundColor: 'rgba(0,0,0,0.18)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.30, backgroundColor: 'rgba(0,0,0,0.20)' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: height * 0.18, backgroundColor: 'rgba(0,0,0,0.22)' }} />
      {children}
    </View>
  );
}

// ─── Auth form step UI ────────────────────────────────────────────────────────
function StepInput({
  label,
  placeholder,
  value,
  onChangeText,
  keyboardType,
  maxLength,
  autoCapitalize,
  autoFocus,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  keyboardType?: any;
  maxLength?: number;
  autoCapitalize?: any;
  autoFocus?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(255,255,255,0.4)"
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize ?? 'none'}
        autoFocus={autoFocus}
        style={styles.glassInput}
        selectionColor="#fff"
      />
    </View>
  );
}

// ─── Pill button ──────────────────────────────────────────────────────────────
function PillBtn({
  label,
  icon,
  onPress,
  loading,
  dark,
}: {
  label: string;
  icon?: string;
  onPress: () => void;
  loading?: boolean;
  dark?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.82}
      style={[styles.pillBtn, dark && styles.pillBtnDark]}
    >
      {loading
        ? <ActivityIndicator color={dark ? '#fff' : '#111'} size="small" />
        : <>
            {icon && <Text style={[styles.pillIcon, dark && { color: '#fff' }]}>{icon}</Text>}
            <Text style={[styles.pillLabel, dark && { color: '#fff' }]}>{label}</Text>
          </>}
    </TouchableOpacity>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function ContinueAuthForm() {
  const router = useRouter();
  const [step, setStep]       = React.useState<Step>('contact');
  const [loading, setLoading] = React.useState(false);
  const [authState, setAuthState] = React.useState<{
    nextStep: AuthNextStep | null;
    otpSentVia?: string;
    email?: string;
    phone?: string;
  } | null>(null);

  // Form values (plain state — keeps logic identical but no dependency on ControlledInput visuals)
  const [contact, setContact] = React.useState('');
  const [name, setName]       = React.useState('');
  const [otp, setOtp]         = React.useState('');

  // Form slide animation
  const formAnim = React.useRef(new Animated.Value(0)).current;
  const showForm = step !== 'contact';
  React.useEffect(() => {
    Animated.spring(formAnim, {
      toValue: showForm ? 1 : 0,
      useNativeDriver: true,
      tension: 60,
      friction: 12,
    }).start();
  }, [showForm]);

  const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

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

  async function handleContinueContact() {
    const c = contact.trim();
    if (!c) { showMessage({ message: 'Please enter your email or phone number', type: 'danger' }); return; }
    setLoading(true);
    try {
      const payload = isEmail(c) ? { email: c } : { phone: c };
      const res: ContinueAuthResponse = await continueAuth(payload);
      setAuthState({ nextStep: res.next_step, otpSentVia: res.otp_sent_via, email: (payload as any).email, phone: (payload as any).phone });
      if (res.next_step === 'ASK_NAME') { setStep('name'); }
      else if (res.next_step === 'VERIFY_OTP') {
        setStep('otp');
        showMessage({ message: `Verification code sent to your ${(payload as any).email ? 'email' : 'phone'}.`, type: 'success' });
      }
    } catch (err) { showErrorFlash(err, 'Something went wrong. Please try again.'); }
    finally { setLoading(false); }
  }

  async function handleSubmitName() {
    const n = name.trim();
    if (!n) { showMessage({ message: 'Please enter your name', type: 'danger' }); return; }
    if (!authState) return;
    setLoading(true);
    try {
      const payload = authState.email ? { email: authState.email, name: n } : { phone: authState.phone, name: n };
      const res: ContinueAuthResponse = await continueAuth(payload);
      setAuthState((prev) => prev ? { ...prev, nextStep: res.next_step, otpSentVia: res.otp_sent_via } : null);
      setStep('otp');
      showMessage({ message: `Code sent to your ${authState.email ? 'email' : 'phone'}.`, type: 'success' });
    } catch (err) { showErrorFlash(err, 'Registration failed. Please try again.'); }
    finally { setLoading(false); }
  }

  async function handleVerifyOtp() {
    const o = otp.trim();
    if (!o) { showMessage({ message: 'Please enter the verification code', type: 'danger' }); return; }
    if (!authState?.email && !authState?.phone) {
      showMessage({ message: 'Session expired. Please start again.', type: 'danger' });
      setStep('contact'); setAuthState(null); return;
    }
    setLoading(true);
    try {
      const payload = authState.email ? { otp: o, email: authState.email } : { otp: o, phone: authState.phone };
      const data = await verifyOtp(payload);
      signInAfterVerify(data);
      showMessage({ message: "You're in! Welcome.", type: 'success' });
      router.replace('/tenant-selector');
    } catch (err) { showErrorFlash(err, 'Invalid code. Please check and try again.'); }
    finally { setLoading(false); }
  }

  function handleBack() {
    if (step === 'name' || step === 'otp') { setStep('contact'); setAuthState(null); }
  }

  const formTranslateY = formAnim.interpolate({ inputRange: [0, 1], outputRange: [60, 0] });
  const formOpacity    = formAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <FocusAwareStatusBar />

      <View style={styles.screen}>
        <AnimatedHero>
          <KeyboardAvoidingView
            style={styles.kbView}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            {/* ── Top row ── */}
            <View style={styles.topRow}>
              {step !== 'contact'
                ? <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>← Back</Text>
                  </TouchableOpacity>
                : <View />}
            </View>

            {/* ── Brand ── */}
            <View style={styles.brandBlock}>
              <Text style={styles.brandName}>{BRAND_NAME}</Text>
              <Text style={styles.brandTagline}>{BRAND_TAGLINE}</Text>
            </View>

            {/* ── Auth form panel ── */}
            <View style={styles.bottomPanel}>
              {step === 'contact' && (
                <View style={styles.inlineContactWrap}>
                  <StepInput
                    label="Email or phone number"
                    placeholder="you@example.com or +91…"
                    value={contact}
                    onChangeText={setContact}
                    keyboardType="email-address"
                  />
                  <PillBtn
                    label="Continue"
                    onPress={handleContinueContact}
                    loading={loading}
                    dark
                  />
                </View>
              )}

              {(step === 'name' || step === 'otp') && (
                <Animated.View style={{ opacity: formOpacity, transform: [{ translateY: formTranslateY }] }}>
                  {step === 'name' && (
                    <>
                      <Text style={styles.stepHeading}>What's your name?</Text>
                      <Text style={styles.stepSub}>We'll use this to personalize your experience.</Text>
                      <StepInput label="Full name" placeholder="Enter your name" value={name} onChangeText={setName} autoCapitalize="words" autoFocus />
                      <PillBtn label="Continue" onPress={handleSubmitName} loading={loading} dark />
                    </>
                  )}
                  {step === 'otp' && (
                    <>
                      <Text style={styles.stepHeading}>Verification code</Text>
                      <Text style={styles.stepSub}>
                        Sent to {authState?.email ?? authState?.phone ?? 'you'}.
                        {authState?.otpSentVia === 'email' ? ' Check your email.' : ' Check your messages.'}
                      </Text>
                      <StepInput label="6-digit code" placeholder="000000" value={otp} onChangeText={setOtp} keyboardType="number-pad" maxLength={6} autoFocus />
                      <PillBtn label="Verify & Continue" onPress={handleVerifyOtp} loading={loading} dark />
                    </>
                  )}
                </Animated.View>
              )}
            </View>
          </KeyboardAvoidingView>
        </AnimatedHero>
      </View>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  kbView: { flex: 1, justifyContent: 'space-between' },

  // Overlays
  gradientOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
    // Simulate gradient: very slight top darkening + strong bottom darkening
    background: undefined,
    // Use two views stacked
  },
  bottomVignette: {
    position: 'absolute',
    left: 0, right: 0, bottom: 0,
    height: height * 0.65,
    backgroundColor: 'rgba(0,0,0,0.55)',
    // Fade is approximated — bottom is dark, top is transparent
  },

  // Top row
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 58 : 36,
    paddingHorizontal: 24,
  },
  backBtn: { paddingVertical: 6, paddingHorizontal: 2 },
  backBtnText: { color: 'rgba(255,255,255,0.85)', fontSize: 15, fontWeight: '600' },
  loginLink: { color: '#fff', fontSize: 15, fontWeight: '600', letterSpacing: 0.2 },

  // Brand
  brandBlock: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginTop: 'auto',
    marginBottom: 8,
  },
  brandName: {
    fontSize: 64,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 8,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  brandTagline: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
    letterSpacing: 2,
    textAlign: 'center',
    marginTop: 4,
    fontWeight: '400',
    fontStyle: 'italic',
  },

  // Bottom panel
  bottomPanel: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
    paddingTop: 24,
    gap: 12,
  },

  // Inline contact
  inlineContactWrap: { gap: 10, marginTop: 4 },

  // Step form
  stepHeading: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  stepSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginBottom: 16,
    lineHeight: 18,
  },

  // Input
  inputGroup: { gap: 6, marginBottom: 12 },
  inputLabel: { fontSize: 12, color: 'rgba(255,255,255,0.6)', fontWeight: '600', letterSpacing: 0.5 },
  glassInput: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 15,
    color: '#fff',
    letterSpacing: 0.2,
  },

  // Buttons
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 50,
    paddingVertical: 15,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  pillBtnDark: {
    backgroundColor: '#111',
  },
  pillIcon:  { fontSize: 16 },
  pillLabel: { fontSize: 15, fontWeight: '700', color: '#111', letterSpacing: 0.2 },
});