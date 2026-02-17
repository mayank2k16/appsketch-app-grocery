import * as React from 'react';
import {
  View,
  ImageBackground,
  Animated,
  Easing,
  Pressable,
  Dimensions,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Text } from '@/components/ui';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    image:
      'https://cdn.appsketch.ai/phurti-cloudfront/imagestore/Screenshot_2026-02-18_at_2.15.59AM.png',
    title1: 'Elevate',
    title2: 'Your Style',
    subtitle: 'Discover statement pieces crafted for the modern wardrobe.',
  },
  {
    id: '2',
    image:
      'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=80',
    title1: 'Timeless',
    title2: 'Essentials',
    subtitle: 'Minimal silhouettes. Maximum impact.',
  },
  {
    id: '3',
    image:
      'https://images.unsplash.com/photo-1503341455253-b2e723bb3dbb?auto=format&fit=crop&w=1200&q=80',
    title1: 'Modern',
    title2: 'Luxury',
    subtitle: 'Designed for bold confidence and refined taste.',
  },
];

export function HomeGreeting() {
  const scrollRef = React.useRef<ScrollView>(null);
  const scrollX = React.useRef(new Animated.Value(0)).current;
  const [index, setIndex] = React.useState(0);

  // Auto Slide
  React.useEffect(() => {
    const interval = setInterval(() => {
      const nextIndex = (index + 1) % SLIDES.length;
      scrollRef.current?.scrollTo({
        x: nextIndex * width,
        animated: true,
      });
      setIndex(nextIndex);
    }, 4000);

    return () => clearInterval(interval);
  }, [index]);

  return (
    <View style={{ marginHorizontal: 6, marginTop: 6 }}>
      <View
        style={{
          borderRadius: 24,
          overflow: 'hidden',
        }}
      >
        <Animated.ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { x: scrollX } } }],
            { useNativeDriver: true }
          )}
          scrollEventThrottle={16}
        >
          {SLIDES.map((slide, i) => {
            const inputRange = [
              (i - 1) * width,
              i * width,
              (i + 1) * width,
            ];

            const opacity = scrollX.interpolate({
              inputRange,
              outputRange: [0.5, 1, 0.5],
              extrapolate: 'clamp',
            });

            const scale = scrollX.interpolate({
              inputRange,
              outputRange: [0.95, 1, 0.95],
              extrapolate: 'clamp',
            });

            const translateY = scrollX.interpolate({
              inputRange,
              outputRange: [20, 0, 20],
              extrapolate: 'clamp',
            });

            return (
              <Animated.View
                key={slide.id}
                style={{
                  width,
                  opacity,
                  transform: [{ scale }],
                }}
              >
                <ImageBackground
                  source={{ uri: slide.image }}
                  style={{
                    width: '100%',
                    height: 380,
                    justifyContent: 'flex-end',
                  }}
                  resizeMode="cover"
                >
                  {/* Dark Overlay */}
                  <View
                    style={{
                      ...StyleSheet.absoluteFillObject,
                      backgroundColor: 'rgba(0,0,0,0.45)',
                    }}
                  />

                  <Animated.View
                    style={{
                      padding: 22,
                      transform: [{ translateY }],
                    }}
                  >
                    {/* Collection Tag */}
                    <View
                      style={{
                        backgroundColor: 'rgba(255,255,255,0.15)',
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 20,
                        alignSelf: 'flex-start',
                        marginBottom: 12,
                      }}
                    >
                      <Text className="text-white text-xs tracking-widest">
                        NEW COLLECTION
                      </Text>
                    </View>

                    {/* Headline */}
                    <Text
                      style={{
                        color: 'white',
                        fontSize: 34,
                        fontWeight: '700',
                        lineHeight: 40,
                      }}
                    >
                      {slide.title1}
                    </Text>
                    <Text
                      style={{
                        color: 'white',
                        fontSize: 34,
                        fontWeight: '700',
                        lineHeight: 40,
                      }}
                    >
                      {slide.title2}
                    </Text>

                    {/* Subtitle */}
                    <Text
                      style={{
                        color: 'rgba(255,255,255,0.85)',
                        marginTop: 12,
                        fontSize: 15,
                        lineHeight: 22,
                      }}
                    >
                      {slide.subtitle}
                    </Text>

                    {/* CTA */}
                    <Pressable
                      style={{
                        marginTop: 20,
                        backgroundColor: 'white',
                        paddingVertical: 12,
                        paddingHorizontal: 24,
                        borderRadius: 30,
                        alignSelf: 'flex-start',
                      }}
                    >
                      <Text
                        style={{
                          color: '#111827',
                          fontWeight: '600',
                          fontSize: 14,
                        }}
                      >
                        Shop Now →
                      </Text>
                    </Pressable>
                  </Animated.View>
                </ImageBackground>
              </Animated.View>
            );
          })}
        </Animated.ScrollView>
      </View>

      {/* Dots Indicator */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'center',
          marginTop: 10,
        }}
      >
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={{
              width: i === index ? 18 : 6,
              height: 6,
              borderRadius: 3,
              marginHorizontal: 4,
              backgroundColor: i === index ? '#111' : '#ccc',
            }}
          />
        ))}
      </View>
    </View>
  );
}
