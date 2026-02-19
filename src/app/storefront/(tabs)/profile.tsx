import * as React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Platform,
  Dimensions,
  Animated,
  TextInput,
  Modal,
  TouchableWithoutFeedback,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useUserProfile } from '@/api/home/use-home';
import { authenticatedClient } from '@/api/common/client';

const { width, height } = Dimensions.get('window');
const GREEN      = '#1A4D2E';
const GREEN_DARK = '#122E1C';
const GREEN_MID  = '#2E6B45';
const ORANGE     = '#F4A024';
const LIGHT_BG   = '#F5F5F5';
const DARK       = '#111111';
const MUTED      = '#888888';

// ─── Types ────────────────────────────────────────────────────────────────────
type Address = {
  id: number;
  pk?: string;
  label?: string | null;
  address?: string | null;
  pincode?: string | null;
  primary?: boolean;
  landmark?: string | null;
  verified?: boolean;
  phone_number?: string | null;
  value?: string;
  value_type?: number;
};

// ─── Avatar with initials fallback ───────────────────────────────────────────
function Avatar({ name, imageUrl, size = 90 }: { name: string; imageUrl?: string; size?: number }) {
  const [imgError, setImgError] = React.useState(false);
  const initials = name
    .split(' ')
    .map((w) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');

  if (imageUrl && !imgError) {
    return (
      <Image
        source={{ uri: imageUrl }}
        style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: '#fff' }}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <View style={[styles.avatarFallback, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={{ fontSize: size * 0.33, fontWeight: '800', color: GREEN, letterSpacing: 1 }}>
        {initials}
      </Text>
    </View>
  );
}

// ─── Menu Row ─────────────────────────────────────────────────────────────────
function MenuRow({
  icon,
  label,
  iconBg,
  onPress,
  danger,
}: {
  icon: string;
  label: string;
  iconBg: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.menuRow} activeOpacity={0.7}>
      <View style={[styles.menuIcon, { backgroundColor: iconBg }]}>
        <Text style={{ fontSize: 17 }}>{icon}</Text>
      </View>
      <Text style={[styles.menuLabel, danger && { color: '#E53935' }]}>{label}</Text>
      <Text style={[styles.menuChevron, danger && { color: '#E53935' }]}>›</Text>
    </TouchableOpacity>
  );
}

// ─── Address Card ─────────────────────────────────────────────────────────────
function AddressCard({ addr, onDelete }: { addr: Address; onDelete: () => void }) {
  const displayText = addr.value || addr.address || '—';
  const label = addr.label || (addr.primary ? 'Primary' : `Address #${addr.id}`);

  return (
    <View style={styles.addrCard}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
          <Text style={styles.addrLabel}>{label}</Text>
          {addr.primary && (
            <View style={styles.primaryBadge}>
              <Text style={styles.primaryBadgeText}>Primary</Text>
            </View>
          )}
        </View>
        <Text style={styles.addrText} numberOfLines={3}>{displayText}</Text>
        {addr.pincode && <Text style={styles.addrPin}>📍 {addr.pincode}</Text>}
        {addr.phone_number && <Text style={styles.addrPin}>📞 {addr.phone_number}</Text>}
      </View>
      <TouchableOpacity onPress={onDelete} style={styles.addrDelete}>
        <Text style={{ fontSize: 18, color: '#E53935' }}>🗑</Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Add Address Form ─────────────────────────────────────────────────────────
function AddAddressForm({
  onSave,
  saving,
}: {
  onSave: (value: string) => void;
  saving: boolean;
}) {
  const [value, setValue] = React.useState('');
  const err = value.trim().length > 0 && value.trim().length < 10;

  return (
    <View style={styles.addForm}>
      <Text style={styles.addFormTitle}>New Address</Text>
      <TextInput
        value={value}
        onChangeText={setValue}
        placeholder="Street, area, city, state, pincode…"
        placeholderTextColor="#BBB"
        style={[styles.addrInput, err && { borderColor: '#E53935' }]}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />
      {err && <Text style={{ color: '#E53935', fontSize: 11, marginTop: 4 }}>Address must be at least 10 characters</Text>}
      <TouchableOpacity
        onPress={() => {
          if (value.trim().length < 10) return;
          onSave(value.trim());
        }}
        style={[styles.saveAddrBtn, (saving || value.trim().length < 10) && { opacity: 0.5 }]}
        disabled={saving || value.trim().length < 10}
      >
        {saving
          ? <ActivityIndicator color="#fff" size="small" />
          : <Text style={styles.saveAddrBtnText}>Save Address</Text>}
      </TouchableOpacity>
    </View>
  );
}

// ─── Address Modal ────────────────────────────────────────────────────────────
function AddressModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const slideAnim = React.useRef(new Animated.Value(height)).current;
  const [addresses, setAddresses] = React.useState<Address[]>([]);
  const [loading, setLoading]     = React.useState(false);
  const [saving, setSaving]       = React.useState(false);
  const [showForm, setShowForm]   = React.useState(false);

  React.useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: visible ? 0 : height,
      useNativeDriver: true,
      tension: 65,
      friction: 12,
    }).start();
    if (visible) fetchAddresses();
  }, [visible]);

  const fetchAddresses = async () => {
    try {
      setLoading(true);
      const res = await authenticatedClient.get('api/account/add_alternative/');
      const raw: Address[] = res.data?.data || [];
      // Filter out empty placeholder entries
      const cleaned = raw.filter((a) => a.value || a.address || a.label);
      setAddresses(cleaned);
    } catch {
      Alert.alert('Error', 'Could not load addresses.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (value: string) => {
    try {
      setSaving(true);
      await authenticatedClient.post('api/account/add_alternative/', {
        pk: '',
        value,
        value_type: 3,
      });
      setShowForm(false);
      await fetchAddresses();
    } catch {
      Alert.alert('Error', 'Could not save address. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (addr: Address) => {
    Alert.alert('Delete Address', 'Remove this address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await authenticatedClient.delete('api/account/add_alternative/', {
              data: { pk: addr.pk || addr.id },
            });
            setAddresses((prev) => prev.filter((a) => a.id !== addr.id));
          } catch {
            Alert.alert('Error', 'Could not delete address.');
          }
        },
      },
    ]);
  };

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay} />
      </TouchableWithoutFeedback>
      <Animated.View style={[styles.addrSheet, { transform: [{ translateY: slideAnim }] }]}>
        {/* Handle */}
        <View style={styles.sheetHandle} />
        {/* Header */}
        <View style={styles.sheetHeader}>
          <Text style={styles.sheetTitle}>My Addresses</Text>
          <TouchableOpacity onPress={() => setShowForm((v) => !v)} style={styles.addAddrBtn}>
            <Text style={styles.addAddrBtnText}>{showForm ? '✕ Cancel' : '+ Add New'}</Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
            {/* Add form */}
            {showForm && <AddAddressForm onSave={handleSave} saving={saving} />}

            {/* Addresses list */}
            {loading ? (
              <View style={{ alignItems: 'center', paddingTop: 40 }}>
                <ActivityIndicator color={GREEN} />
                <Text style={{ color: MUTED, marginTop: 8, fontSize: 13 }}>Loading addresses…</Text>
              </View>
            ) : addresses.length === 0 && !showForm ? (
              <View style={{ alignItems: 'center', paddingTop: 40 }}>
                <Text style={{ fontSize: 36 }}>📍</Text>
                <Text style={{ color: MUTED, marginTop: 8, fontSize: 14, fontWeight: '600' }}>No addresses saved</Text>
                <Text style={{ color: '#BBB', fontSize: 12, marginTop: 4 }}>Tap "+ Add New" to get started</Text>
              </View>
            ) : (
              addresses.map((addr) => (
                <AddressCard key={addr.id} addr={addr} onDelete={() => handleDelete(addr)} />
              ))
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
}

// ─── Decorative blobs (background shapes) ─────────────────────────────────────
function HeaderBlobs() {
  return (
    <>
      <View style={[styles.blob, { width: 110, height: 110, borderRadius: 55, top: -30, left: -30, backgroundColor: GREEN_MID, opacity: 0.5 }]} />
      <View style={[styles.blob, { width: 80, height: 80, borderRadius: 40, top: 20, right: 30, backgroundColor: GREEN_MID, opacity: 0.35 }]} />
      <View style={[styles.blob, { width: 60, height: 60, borderRadius: 30, bottom: 40, left: 60, backgroundColor: '#2E8B57', opacity: 0.3 }]} />
      <View style={[styles.blob, { width: 90, height: 90, borderRadius: 45, bottom: -20, right: -20, backgroundColor: GREEN_MID, opacity: 0.4 }]} />
    </>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const router = useRouter();
  const { data: user } = useUserProfile();
  const [addrVisible, setAddrVisible] = React.useState(false);

  const fullName = user?.fullName || 'User';
  const phone    = (user as any)?.phone || (user as any)?.phoneNumber || '';

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        {/* ── Green header ── */}
        <View style={styles.header}>
          <HeaderBlobs />

          {/* Top row */}
          <View style={styles.headerTop}>
            <Text style={styles.headerTitle}>Profile</Text>
            <TouchableOpacity style={styles.menuDots}>
              <Text style={{ color: '#fff', fontSize: 20, letterSpacing: 2 }}>⋯</Text>
            </TouchableOpacity>
          </View>

          {/* Avatar */}
          <View style={styles.avatarWrap}>
            <Avatar name={fullName} imageUrl={user?.profilePictureUrl} size={92} />
            <TouchableOpacity style={styles.editBadge}>
              <Text style={{ fontSize: 14 }}>✏️</Text>
            </TouchableOpacity>
          </View>

          {/* Name & phone */}
          <Text style={styles.userName}>{fullName}</Text>
          {!!phone && <Text style={styles.userPhone}>{phone}</Text>}
        </View>

        {/* ── White card ── */}
        <View style={styles.menuCard}>
          <Text style={styles.sectionTitle}>Account Overview</Text>

          <MenuRow
            icon="👤"
            label="My Profile"
            iconBg="#EAF2FF"
            onPress={() => router.push('/profile/edit' as never)}
          />
          <View style={styles.divider} />

          <MenuRow
            icon="📦"
            label="My Orders"
            iconBg="#E8F8EE"
            onPress={() => router.push('/storefront/myorders' as never)}
          />
          <View style={styles.divider} />

          <MenuRow
            icon="📍"
            label="My Address"
            iconBg="#FFF3E0"
            onPress={() => setAddrVisible(true)}
          />
          <View style={styles.divider} />

          <MenuRow
            icon="💸"
            label="Refund"
            iconBg="#F3E8FF"
            onPress={() => router.push('/refund' as never)}
          />
          <View style={styles.divider} />

          <MenuRow
            icon="🔐"
            label="Change Password"
            iconBg="#FFE8E8"
            onPress={() => router.push('/change-password' as never)}
          />
          <View style={styles.divider} />

          <MenuRow
            icon="🌐"
            label="Change Language"
            iconBg="#E8F8EE"
            onPress={() => {}}
          />
          <View style={styles.divider} />

          <MenuRow
            icon="🚪"
            label="Log Out"
            iconBg="#FFF0F0"
            danger
            onPress={() =>
              Alert.alert('Log Out', 'Are you sure you want to log out?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Log Out', style: 'destructive', onPress: () => router.replace('/login' as never) },
              ])
            }
          />
        </View>
      </ScrollView>

      {/* ── Address modal ── */}
      <AddressModal visible={addrVisible} onClose={() => setAddrVisible(false)} />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: LIGHT_BG },

  // Header
  header: {
    backgroundColor: GREEN,
    paddingTop: Platform.OS === 'ios' ? 60 : 36,
    paddingBottom: 48,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  blob: { position: 'absolute' },
  headerTop: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#fff', letterSpacing: -0.5 },
  menuDots: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Avatar
  avatarWrap: { position: 'relative', marginBottom: 14 },
  avatarFallback: {
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: -4,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: ORANGE,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  userName:  { fontSize: 20, fontWeight: '800', color: '#fff', letterSpacing: -0.3 },
  userPhone: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 4 },

  // Menu card
  menuCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    marginTop: -26,
    paddingTop: 24,
    paddingHorizontal: 20,
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: DARK,
    letterSpacing: -0.2,
    marginBottom: 16,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    gap: 14,
  },
  menuIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel:   { flex: 1, fontSize: 15, fontWeight: '600', color: DARK },
  menuChevron: { fontSize: 20, color: '#CCC', fontWeight: '300' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: '#F0F0F0', marginLeft: 56 },

  // Overlay
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.42)' },

  // Address sheet
  addrSheet: {
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
    height: height * 0.78,
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 12,
    paddingHorizontal: 20,
    paddingBottom: Platform.OS === 'ios' ? 34 : 20,
  },
  sheetHandle: { width: 36, height: 4, backgroundColor: '#DDD', borderRadius: 2, alignSelf: 'center', marginBottom: 18 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sheetTitle:  { fontSize: 17, fontWeight: '800', color: DARK, letterSpacing: -0.3 },
  addAddrBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    backgroundColor: GREEN,
    borderRadius: 50,
  },
  addAddrBtnText: { color: '#fff', fontSize: 13, fontWeight: '700' },

  // Address cards
  addrCard: {
    flexDirection: 'row',
    backgroundColor: '#F8F8F8',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  addrLabel:  { fontSize: 13, fontWeight: '700', color: DARK },
  addrText:   { fontSize: 13, color: '#555', lineHeight: 18, marginTop: 2 },
  addrPin:    { fontSize: 11, color: MUTED, marginTop: 4 },
  addrDelete: { padding: 4, alignSelf: 'flex-start' },
  primaryBadge: {
    backgroundColor: '#E8F8EE',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  primaryBadgeText: { fontSize: 10, color: GREEN, fontWeight: '700' },

  // Add form
  addForm: {
    backgroundColor: '#F0F8F4',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#D4EBE0',
  },
  addFormTitle: { fontSize: 14, fontWeight: '700', color: GREEN, marginBottom: 10 },
  addrInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#DDD',
    padding: 12,
    fontSize: 13,
    color: DARK,
    minHeight: 90,
  },
  saveAddrBtn: {
    marginTop: 12,
    backgroundColor: GREEN,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  saveAddrBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
});