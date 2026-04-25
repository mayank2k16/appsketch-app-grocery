import * as React from 'react';
import {
  View,
  ImageBackground,
  Animated,
  Pressable,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { Text } from '@/components/ui';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';

const { width } = Dimensions.get('window');

const SLIDES = [
  // Video FIRST
  {
    id: '3',
    type: 'video' as const,
    source: 'https://cdn.appsketch.ai/phurti-cloudfront/imagestore/Screen_Recording_2026-03-03_at_3.58.17PM_online-video-cutter.com.mp4',
    tag: 'FARM FRESH',
    title1: 'Pure & Organic',
    title2: 'Vegetables',
    subtitle: 'Handpicked daily — straight from the farm to your doorstep.',
    cta: 'Shop Veggies →',
  },
  {
    id: '1',
    type: 'image' as const,
    source: 'https://cdn.appsketch.ai/phurti-cloudfront/imagestore/Gemini_Generated_Image_2xpnzn2xpnzn2xpn.png',
    tag: 'DAILY ESSENTIALS',
    title1: 'Fresh Groceries',
    title2: 'In 30 Minutes',
    subtitle: '5,000+ everyday essentials delivered fast — fruits, dairy, snacks & more.',
    cta: 'Order Now →',
  },
];

const IMAGE_DURATION = 4000;

export function HomeGreeting() {
  const scrollRef = React.useRef<Animated.ScrollView>(null);
  const scrollX   = React.useRef(new Animated.Value(0)).current;
  const videoRef  = React.useRef<Video>(null);
  const timerRef  = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const [index, setIndex]       = React.useState(0);
  const [videoEnded, setVideoEnded] = React.useState(false);

  const goTo = React.useCallback((nextIndex: number) => {
    const target = nextIndex % SLIDES.length;
    (scrollRef.current as any)?.scrollTo({ x: target * width, animated: true });
    setIndex(target);
  }, []);

  React.useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const current = SLIDES[index];
    if (current.type === 'video') {
      setVideoEnded(false);
      videoRef.current?.replayAsync().catch(() => {});
    } else {
      timerRef.current = setTimeout(() => goTo(index + 1), IMAGE_DURATION);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [index, goTo]);

  const onPlaybackStatusUpdate = React.useCallback(
    (status: AVPlaybackStatus) => {
      if (!status.isLoaded) return;
      if (status.didJustFinish && !videoEnded) {
        setVideoEnded(true);
        goTo(1);
      }
    },
    [videoEnded, goTo]
  );

  const renderSlide = (slide: typeof SLIDES[number], i: number) => {
    const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
    const opacity  = scrollX.interpolate({ inputRange, outputRange: [0.6, 1, 0.6], extrapolate: 'clamp' });
    const scale    = scrollX.interpolate({ inputRange, outputRange: [0.96, 1, 0.96], extrapolate: 'clamp' });
    const translateY = scrollX.interpolate({ inputRange, outputRange: [16, 0, 16], extrapolate: 'clamp' });

    const textContent = (
      <Animated.View style={[styles.textBlock, { transform: [{ translateY }] }]}>
        <View style={styles.tag}>
          <Text className="text-white text-xs tracking-widest">{slide.tag}</Text>
        </View>
        <Text style={styles.title1}>{slide.title1}</Text>
        <Text style={styles.title2}>{slide.title2}</Text>
        <Text style={styles.subtitle}>{slide.subtitle}</Text>
        <Pressable style={styles.cta}>
          <Text style={styles.ctaTxt}>{slide.cta}</Text>
        </Pressable>
      </Animated.View>
    );

    return (
      <Animated.View key={slide.id} style={{ width, opacity, transform: [{ scale }] }}>
        {slide.type === 'video' ? (
          <View style={styles.mediaWrap}>
            <Video
              ref={videoRef}
              source={{ uri: slide.source }}
              style={StyleSheet.absoluteFill}
              resizeMode={ResizeMode.COVER}
              shouldPlay
              isMuted
              isLooping={false}
              onPlaybackStatusUpdate={onPlaybackStatusUpdate}
            />
            {textContent}
          </View>
        ) : (
          <ImageBackground source={{ uri: slide.source }} style={styles.mediaWrap} resizeMode="cover">
            {textContent}
          </ImageBackground>
        )}
      </Animated.View>
    );
  };

  return (
    <View style={styles.root}>
      <View style={styles.carousel}>
        <Animated.ScrollView
          ref={scrollRef as any}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true }
          )}
          onMomentumScrollEnd={e => {
            setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
          }}
        >
          {SLIDES.map(renderSlide)}
        </Animated.ScrollView>
      </View>

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, { width: i === index ? 18 : 6, backgroundColor: i === index ? '#111' : '#ccc' }]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root:      { marginHorizontal: 6, marginTop: 6 },
  carousel:  { borderRadius: 24, overflow: 'hidden' },
  mediaWrap: { width: '100%', height: 380, justifyContent: 'flex-end' },
  textBlock: { padding: 22 },
  tag: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 20, alignSelf: 'flex-start', marginBottom: 12,
  },
  title1:   { color: '#fff', fontSize: 34, fontWeight: '700', lineHeight: 40 },
  title2:   { color: '#fff', fontSize: 34, fontWeight: '700', lineHeight: 40 },
  subtitle: { color: 'rgba(255,255,255,0.88)', marginTop: 12, fontSize: 15, lineHeight: 22 },
  cta: {
    marginTop: 20, backgroundColor: '#fff',
    paddingVertical: 12, paddingHorizontal: 24,
    borderRadius: 30, alignSelf: 'flex-start',
  },
  ctaTxt: { color: '#111827', fontWeight: '600', fontSize: 14 },
  dots:   { flexDirection: 'row', justifyContent: 'center', marginTop: 10 },
  dot:    { height: 6, borderRadius: 3, marginHorizontal: 4 },
});