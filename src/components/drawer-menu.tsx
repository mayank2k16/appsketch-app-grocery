import { useRouter } from 'expo-router';
import * as React from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';

import { Text } from '@/components/ui';
import {
  Cart as CartIcon,
  Category as CategoryIcon,
  Feed as ProductsIcon,
  Settings as SettingsIcon,
  User as UserIcon,
} from '@/components/ui/icons';
import { signOut } from '@/lib/auth';
import { useTenant } from '@/lib/tenant';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const DRAWER_W = Math.min(SCREEN_W * 0.62, 260);

type DrawerMenuProps = {
  visible: boolean;
  onClose: () => void;
};

const MENU_ITEMS = [
  { id: 'profile',    label: 'Profile',             icon: UserIcon,     route: '/storefront/profile' },
  { id: 'products',   label: 'Products',            icon: ProductsIcon, route: '/storefront/explore' },
  { id: 'cart',       label: 'Cart',                icon: CartIcon,     route: '/storefront/cart' },
  { id: 'categories', label: 'Categories',          icon: CategoryIcon, route: '/storefront/categories' },
  { id: 'terms',      label: 'Terms & Conditions',  icon: SettingsIcon, route: '/storefront/terms' },
  { id: 'privacy',    label: 'Privacy Policy',      icon: SettingsIcon, route: '/storefront/privacy' },
];

export function DrawerMenu({ visible, onClose }: DrawerMenuProps) {
  const router       = useRouter();
  const { tenantConfig } = useTenant();

  // Tenant branding
  const logo        = tenantConfig?.logo ?? tenantConfig?.branding?.logo ?? null;
  const tenantName  = tenantConfig?.name ?? tenantConfig?.storeName ?? '';
  const primaryColor= tenantConfig?.theme?.colors?.primary ?? '#111827';

  // ── Animation values ──────────────────────────────────────────────────────
  // translateX: drawer slides from right (DRAWER_W → 0)
  // overlayOpacity: backdrop fades in (0 → 1)
  // itemAnims: each menu item staggers in
  const translateX     = React.useRef(new Animated.Value(DRAWER_W)).current;
  const overlayOpacity = React.useRef(new Animated.Value(0)).current;
  const itemAnims      = React.useRef(
    MENU_ITEMS.map(() => new Animated.Value(0))
  ).current;
  const logoBrandAnim  = React.useRef(new Animated.Value(0)).current;

  // Track whether the Modal itself should stay mounted (we need it open during
  // the close animation too, so we control mounting separately).
  const [modalVisible, setModalVisible] = React.useState(false);

  React.useEffect(() => {
    if (visible) {
      setModalVisible(true);
      // Reset positions before animating in
      translateX.setValue(DRAWER_W);
      overlayOpacity.setValue(0);
      logoBrandAnim.setValue(0);
      itemAnims.forEach(a => a.setValue(0));

      Animated.parallel([
        // Overlay fade in
        Animated.timing(overlayOpacity, {
          toValue: 1, duration: 200,
          useNativeDriver: true,
        }),
        // Drawer slides in
        Animated.spring(translateX, {
          toValue: 0,
          tension: 80, friction: 12,
          useNativeDriver: true,
        }),
        // Logo fades in immediately alongside drawer
        Animated.timing(logoBrandAnim, {
          toValue: 1, duration: 200, delay: 60,
          useNativeDriver: true,
        }),
        // Items stagger in immediately — no waiting for drawer to land
        Animated.stagger(
          40,
          itemAnims.map(a =>
            Animated.spring(a, {
              toValue: 1, tension: 100, friction: 12,
              useNativeDriver: true,
            })
          )
        ),
      ]).start();
    } else {
      // Slide out + fade overlay simultaneously
      Animated.parallel([
        Animated.timing(overlayOpacity, {
          toValue: 0, duration: 160,
          useNativeDriver: true,
        }),
        Animated.timing(translateX, {
          toValue: DRAWER_W, duration: 180,
          useNativeDriver: true,
        }),
      ]).start(() => setModalVisible(false));
    }
  }, [visible]);

  function handlePress(route: string) {
    onClose();
    // Small delay so the close animation starts before navigation
    setTimeout(() => router.push(route as never), 80);
  }

  function handleLogout() {
    onClose();
    setTimeout(() => {
      signOut();
      router.replace('/login');
    }, 80);
  }

  return (
    <Modal
      visible={modalVisible}
      transparent
      animationType="none"   // ← we handle animation ourselves
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {/* ── Backdrop ── */}
      <Animated.View
        style={[StyleSheet.absoluteFillObject, { opacity: overlayOpacity }]}
        pointerEvents="none"
      >
        <View style={st.overlay} />
      </Animated.View>

      {/* Tap outside to close */}
      <Pressable
        style={StyleSheet.absoluteFillObject}
        onPress={onClose}
      />

      {/* ── Drawer panel ── */}
      <Animated.View
        style={[st.drawer, { transform: [{ translateX }] }]}
      >
        {/* ── Brand header ── */}
        <Animated.View
          style={[
            st.brandHeader,
            { borderBottomColor: primaryColor + '22' },
            {
              opacity: logoBrandAnim,
              transform: [{
                translateY: logoBrandAnim.interpolate({
                  inputRange: [0, 1], outputRange: [10, 0],
                }),
              }],
            },
          ]}
        >
          {/* Logo */}
          {logo ? (
            <Image
              source={{ uri: logo }}
              style={st.logo}
              resizeMode="contain"
            />
          ) : (
            <View style={[st.logoFallback, { backgroundColor: primaryColor }]}>
              <Text style={st.logoFallbackText}>
                {tenantName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={{ flex: 1 }}>
            {tenantName ? (
              <Text style={st.tenantName} numberOfLines={1}>{tenantName}</Text>
            ) : null}
            <Text style={st.tenantSubtitle}>Your Fashion Store</Text>
          </View>

          {/* Close button */}
          <TouchableOpacity onPress={onClose} style={st.closeBtn} activeOpacity={0.7}>
            <Text style={st.closeBtnTxt}>✕</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Menu items ── */}
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 8, paddingBottom: 32 }}
        >
          {MENU_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const anim = itemAnims[idx];
            return (
              <Animated.View
                key={item.id}
                style={{
                  opacity: anim,
                  transform: [{
                    translateX: anim.interpolate({
                      inputRange: [0, 1], outputRange: [24, 0],
                    }),
                  }],
                }}
              >
                <TouchableOpacity
                  onPress={() => handlePress(item.route)}
                  style={st.menuRow}
                  activeOpacity={0.65}
                >
                  <View style={[st.iconWrap, { backgroundColor: primaryColor + '12' }]}>
                    <Icon color={primaryColor} size={18} />
                  </View>
                  <Text style={st.menuLabel}>{item.label}</Text>
                  <Text style={[st.chevron, { color: primaryColor + '60' }]}>›</Text>
                </TouchableOpacity>
              </Animated.View>
            );
          })}

          {/* Divider */}
          <View style={st.divider} />

          {/* Logout */}
          <Animated.View
            style={{
              opacity: itemAnims[itemAnims.length - 1],
              transform: [{
                translateX: itemAnims[itemAnims.length - 1].interpolate({
                  inputRange: [0, 1], outputRange: [24, 0],
                }),
              }],
            }}
          >
            <TouchableOpacity
              onPress={handleLogout}
              style={st.menuRow}
              activeOpacity={0.65}
            >
              <View style={[st.iconWrap, { backgroundColor: '#FEE2E2' }]}>
                <SettingsIcon color="#EF4444" size={18} />
              </View>
              <Text style={[st.menuLabel, { color: '#EF4444' }]}>Log out</Text>
            </TouchableOpacity>
          </Animated.View>
        </ScrollView>

        {/* ── Bottom version text ── */}
        <View style={st.bottomBar}>
          <Text style={st.versionText}>Powered by Flamingo</Text>
        </View>
      </Animated.View>
    </Modal>
  );
}

const st = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
  },

  drawer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: DRAWER_W,
    backgroundColor: '#FFFFFF',
    // Elevation / shadow for depth
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 24,
  },

  // Brand header
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: Platform.OS === 'ios' ? 58 : 24,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    marginBottom: 4,
  },

  logo: {
    width: 44,
    height: 44,
    borderRadius: 10,
  },
  logoFallback: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoFallbackText: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  tenantName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111',
    letterSpacing: -0.3,
  },
  tenantSubtitle: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 1,
    fontWeight: '500',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnTxt: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '700',
    lineHeight: 16,
  },

  // Menu rows
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 14,
    marginHorizontal: 8,
    borderRadius: 12,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: '#111827',
    letterSpacing: -0.2,
  },
  chevron: {
    fontSize: 20,
    lineHeight: 22,
    fontWeight: '300',
  },

  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginHorizontal: 20,
    marginVertical: 12,
  },

  bottomBar: {
    borderTopWidth: 1,
    borderColor: '#F3F4F6',
    paddingVertical: 14,
    alignItems: 'center',
  },
  versionText: {
    fontSize: 11,
    color: '#D1D5DB',
    fontWeight: '500',
    letterSpacing: 0.3,
  },
});