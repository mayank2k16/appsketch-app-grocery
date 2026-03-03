import { useRouter } from 'expo-router';
import * as React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Easing,
  StatusBar,
  TextInput,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { showMessage } from 'react-native-flash-message';
import { continueAuth, signInAfterVerify, verifyOtp } from '@/api/auth';
import type { AuthNextStep, ContinueAuthResponse } from '@/api/auth/types';
import { FocusAwareStatusBar } from '@/components/ui';

const { width, height } = Dimensions.get('window');

const BRAND_NAME  = 'Flamingo';
const BRAND_TAGLINE = 'Modern Grocery App';

const HERO_IMAGES = [
  'https://cdn.appsketch.ai/phurti-cloudfront/imagestore/Screenshot_2026-03-03_at_3.56.21PM.png',
  'https://cdn.appsketch.ai/phurti-cloudfront/imagestore/Screenshot_2026-03-03_at_4.40.42PM.png',
  'https://cdn.appsketch.ai/phurti-cloudfront/imagestore/Screenshot_2026-03-03_at_4.00.21PM.png',
];

type Step = 'contact' | 'name' | 'otp';

// ─── Flicker-free Ken Burns background ───────────────────────────────────────
// Key insight: never call setValue() while an animation is running.
// Instead keep TWO fully independent slots and always animate the inactive one
// into position BEFORE crossfading, so there is no jump.
function AnimatedHero({ children }: { children: React.ReactNode }) {
  // Which image is showing in which slot
  const slotImg   = React.useRef([0, 1]);          // [slot0Image, slot1Image]
  const activeSlot = React.useRef(0);               // which slot is currently front

  // Animated values — one set per slot, never reset during a cycle
  const opacity0  = React.useRef(new Animated.Value(1)).current;
  const opacity1  = React.useRef(new Animated.Value(0)).current;
  const scale0    = React.useRef(new Animated.Value(1)).current;
  const scale1    = React.useRef(new Animated.Value(1)).current;
  const tx0       = React.useRef(new Animated.Value(0)).current;
  const tx1       = React.useRef(new Animated.Value(0)).current;

  // Force re-render when slotImg changes so Animated.Image sources update
  const [tick, setTick] = React.useState(0);

  const opacities = [opacity0, opacity1];
  const scales    = [scale0, scale1];
  const txs       = [tx0, tx1];

  // Kick off Ken Burns on a slot from a fresh (non-flickering) starting point
  const startKenBurns = React.useCallback(
    (slot: number, fromScale: number, toScale: number, fromTx: number, toTx: number) => {
      // Stop any running animation on this slot first
      scales[slot].stopAnimation();
      txs[slot].stopAnimation();
      // Jump to start values immediately (slot is invisible at this point)
      scales[slot].setValue(fromScale);
      txs[slot].setValue(fromTx);
      // Now animate
      Animated.parallel([
        Animated.timing(scales[slot], {
          toValue: toScale,
          duration: 8000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(txs[slot], {
          toValue: toTx,
          duration: 8000,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start();
    },
    [],
  );

  // Initial Ken Burns on slot 0
  React.useEffect(() => {
    startKenBurns(0, 1, 1.09, 0, 14);
  }, []);

  // Cycle: crossfade to next image every 6s
  React.useEffect(() => {
    const timer = setInterval(() => {
      const front = activeSlot.current;
      const back  = front === 0 ? 1 : 0;

      // Next image index
      const nextImage = (slotImg.current[front] + 1) % HERO_IMAGES.length;
      slotImg.current[back] = nextImage;

      // Prep the back slot with Ken Burns — it's invisible, safe to setValue
      // Alternate direction each cycle for visual variety
      const goRight = nextImage % 2 === 0;
      startKenBurns(
        back,
        goRight ? 1 : 1.09,
        goRight ? 1.09 : 1,
        goRight ? 0 : 14,
        goRight ? 14 : 0,
      );

      // Force re-render so back slot gets the new image source
      setTick((t) => t + 1);

      // Short pause to let the image load, then crossfade
      setTimeout(() => {
        // Fade front out, back in simultaneously
        Animated.parallel([
          Animated.timing(opacities[front], {
            toValue: 0,
            duration: 1600,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(opacities[back], {
            toValue: 1,
            duration: 1600,
            easing: Easing.inOut(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(() => {
          activeSlot.current = back;
        });
      }, 300); // 300ms for image to settle

    }, 6000);

    return () => clearInterval(timer);
  }, []);

  const renderSlot = (slot: number) => (
    <Animated.Image
      key={`slot-${slot}`}
      source={{ uri: HERO_IMAGES[slotImg.current[slot]] }}
      style={[
        StyleSheet.absoluteFill,
        {
          opacity: opacities[slot],
          transform: [{ scale: scales[slot] }, { translateX: txs[slot] }],
        },
      ]}
      resizeMode="cover"
    />
  );

  return (
    <View style={StyleSheet.absoluteFill}>
      {renderSlot(0)}
      {renderSlot(1)}
      {/* Minimal dark tint — no banding */}
      <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.22)' }} />
      {children}
    </View>
  );
}

// ─── Glass input ──────────────────────────────────────────────────────────────
function StepInput({
  label, placeholder, value, onChangeText,
  keyboardType, maxLength, autoCapitalize, autoFocus,
}: {
  label: string; placeholder: string; value: string;
  onChangeText: (v: string) => void; keyboardType?: any;
  maxLength?: number; autoCapitalize?: any; autoFocus?: boolean;
}) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="rgba(255,255,255,0.38)"
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize ?? 'none'}
        autoFocus={autoFocus}
        style={styles.glassInput}
        selectionColor="#fff"
        returnKeyType="done"
      />
    </View>
  );
}

// ─── Pill button ──────────────────────────────────────────────────────────────
function PillBtn({ label, onPress, loading, dark }: {
  label: string; onPress: () => void; loading?: boolean; dark?: boolean;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.82}
      style={[styles.pillBtn, dark && styles.pillBtnDark]}
    >
      {loading
        ? <ActivityIndicator color={dark ? '#fff' : '#111'} size="small" />
        : <Text style={[styles.pillLabel, dark && { color: '#fff' }]}>{label}</Text>}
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

  const [contact, setContact] = React.useState('');
  const [name, setName]       = React.useState('');
  const [otp, setOtp]         = React.useState('');

  // Step transition animation
  const stepAnim = React.useRef(new Animated.Value(1)).current;

  const transitionTo = (newStep: Step) => {
    Animated.timing(stepAnim, {
      toValue: 0, duration: 150,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start(() => {
      setStep(newStep);
      Animated.spring(stepAnim, {
        toValue: 1, tension: 70, friction: 12,
        useNativeDriver: true,
      }).start();
    });
  };

  const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  function showErrorFlash(err: unknown, fallback: string) {
    let msg: string | null = null;
    if (err && typeof err === 'object' && 'response' in err) {
      const res = (err as any).response?.data;
      if (typeof res === 'object' && res !== null && 'detail' in res) {
        const d = res.detail;
        msg = Array.isArray(d) ? d.map(String).join(' ') : String(d);
      }
    }
    showMessage({ message: msg || fallback, type: 'danger' });
  }

  async function handleContinueContact() {
    const c = contact.trim();
    if (!c) { showMessage({ message: 'Please enter your email or phone number', type: 'danger' }); return; }
    setLoading(true);
    try {
      const payload = isEmail(c) ? { email: c } : { phone: c };
      const res: ContinueAuthResponse = await continueAuth(payload);
      setAuthState({ nextStep: res.next_step, otpSentVia: res.otp_sent_via, ...(payload as any) });
      if (res.next_step === 'ASK_NAME') transitionTo('name');
      else if (res.next_step === 'VERIFY_OTP') {
        transitionTo('otp');
        showMessage({ message: `Code sent to your ${(payload as any).email ? 'email' : 'phone'}.`, type: 'success' });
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
      transitionTo('otp');
      showMessage({ message: `Code sent to your ${authState.email ? 'email' : 'phone'}.`, type: 'success' });
    } catch (err) { showErrorFlash(err, 'Registration failed. Please try again.'); }
    finally { setLoading(false); }
  }

  async function handleVerifyOtp() {
    const o = otp.trim();
    if (!o) { showMessage({ message: 'Please enter the verification code', type: 'danger' }); return; }
    if (!authState?.email && !authState?.phone) {
      showMessage({ message: 'Session expired. Please start again.', type: 'danger' });
      transitionTo('contact'); setAuthState(null); return;
    }
    setLoading(true);
    try {
      const payload = authState.email ? { otp: o, email: authState.email } : { otp: o, phone: authState.phone };
      const data = await verifyOtp(payload);
      signInAfterVerify(data);
      showMessage({ message: "You're in! Welcome.", type: 'success' });
      router.replace('/storefront');
    } catch (err) { showErrorFlash(err, 'Invalid code. Please check and try again.'); }
    finally { setLoading(false); }
  }

  function handleBack() {
    if (step === 'name' || step === 'otp') { transitionTo('contact'); setAuthState(null); }
  }

  const stepOpacity   = stepAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const stepTranslateY = stepAnim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] });

  return (
    <>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <FocusAwareStatusBar />

      <View style={styles.screen}>
        <AnimatedHero>
          {/*
            KEY FIX for keyboard covering content:
            - KeyboardAvoidingView wraps everything with behavior="padding" on iOS
              and "height" on Android
            - ScrollView inside with keyboardShouldPersistTaps so tapping Continue works
            - The bottom panel sits at the bottom via flex layout
            - On Android, we also rely on windowSoftInputMode="adjustResize" in app.json
          */}
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 24}
          >
            <ScrollView
              style={{ flex: 1 }}
              contentContainerStyle={{ flexGrow: 1 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              {/* ── Top row ── */}
              <View style={styles.topRow}>
                {step !== 'contact' && (
                  <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
                    <Text style={styles.backBtnText}>← Back</Text>
                  </TouchableOpacity>
                )}
              </View>

              {/* ── Spacer pushes brand + form to bottom ── */}
              <View style={{ flex: 1 }} />

              {/* ── Brand ── */}
              <View style={styles.brandBlock}>
                <Text style={styles.brandName}>{BRAND_NAME}</Text>
                <Text style={styles.brandTagline}>{BRAND_TAGLINE}</Text>
              </View>

              {/* ── Auth form panel ── */}
              <Animated.View
                style={[
                  styles.bottomPanel,
                  { opacity: stepOpacity, transform: [{ translateY: stepTranslateY }] },
                ]}
              >
                {step === 'contact' && (
                  <View style={styles.inlineContactWrap}>
                    <StepInput
                      label="Email or phone number"
                      placeholder="you@example.com or +91…"
                      value={contact}
                      onChangeText={setContact}
                      keyboardType="email-address"
                    />
                    <PillBtn label="Continue" onPress={handleContinueContact} loading={loading} dark />
                  </View>
                )}

                {step === 'name' && (
                  <View>
                    <Text style={styles.stepHeading}>What's your name?</Text>
                    <Text style={styles.stepSub}>We'll use this to personalise your experience.</Text>
                    <StepInput
                      label="Full name" placeholder="Enter your name"
                      value={name} onChangeText={setName}
                      autoCapitalize="words" autoFocus
                    />
                    <PillBtn label="Continue" onPress={handleSubmitName} loading={loading} dark />
                  </View>
                )}

                {step === 'otp' && (
                  <View>
                    <Text style={styles.stepHeading}>Verification code</Text>
                    <Text style={styles.stepSub}>
                      Sent to {authState?.email ?? authState?.phone ?? 'you'}.
                      {authState?.otpSentVia === 'email' ? ' Check your email.' : ' Check your messages.'}
                    </Text>
                    <StepInput
                      label="6-digit code" placeholder="000000"
                      value={otp} onChangeText={setOtp}
                      keyboardType="number-pad" maxLength={6} autoFocus
                    />
                    <PillBtn label="Verify & Continue" onPress={handleVerifyOtp} loading={loading} dark />
                  </View>
                )}
              </Animated.View>
            </ScrollView>
          </KeyboardAvoidingView>
        </AnimatedHero>
      </View>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },

  topRow: {
    paddingTop: Platform.OS === 'ios' ? 58 : 36,
    paddingHorizontal: 24,
    minHeight: 80,
    justifyContent: 'center',
  },
  backBtn:     { paddingVertical: 6 },
  backBtnText: { color: 'rgba(255,255,255,0.85)', fontSize: 15, fontWeight: '600' },

  brandBlock: {
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 12,
  },
  brandName: {
    fontSize: 54,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 8,
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 14,
  },
  brandTagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    letterSpacing: 2.5,
    textAlign: 'center',
    marginTop: 6,
    fontStyle: 'italic',
  },

  bottomPanel: {
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 52 : 36,
    paddingTop: 16,
  },
  inlineContactWrap: { gap: 10 },

  stepHeading: {
    fontSize: 22, fontWeight: '800', color: '#fff',
    letterSpacing: -0.3, marginBottom: 4,
  },
  stepSub: {
    fontSize: 13, color: 'rgba(255,255,255,0.6)',
    marginBottom: 18, lineHeight: 18,
  },

  inputGroup:  { gap: 6, marginBottom: 14 },
  inputLabel:  { fontSize: 11, color: 'rgba(255,255,255,0.55)', fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  glassInput: {
    backgroundColor: 'rgba(255,255,255,0.11)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 15,
    fontSize: 15,
    color: '#fff',
    letterSpacing: 0.2,
  },

  pillBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 50,
    paddingVertical: 16,
    shadowColor: '#000', shadowOpacity: 0.18,
    shadowRadius: 10, shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  pillBtnDark: { backgroundColor: '#111' },
  pillLabel: { fontSize: 15, fontWeight: '700', color: '#111', letterSpacing: 0.2 },
});