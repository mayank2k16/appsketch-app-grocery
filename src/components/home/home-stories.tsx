import * as React from 'react';
import { View, ScrollView, Dimensions } from 'react-native';
import { Image, Text } from '@/components/ui';

type Story = {
  id: string;
  quote: string;
  logos: { id: string; logoUrl: string }[];
  rating?: string;
};

type HomeStoriesProps = {
  stories: Story[] | undefined;
};

const { width } = Dimensions.get('window');

/* ---------- Premium Dummy Editorial Data ---------- */

const DUMMY_STORIES: Story[] = [
  {
    id: '1',
    quote:
      'Blending high fashion with everyday wear, offering elegant and affordable styles.',
    logos: [
      { id: 'zara', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5e/Zara_Logo.svg' },
      { id: 'hm', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/53/H%26M-Logo.svg' },
      { id: 'nike', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/a6/Logo_NIKE.svg' },
      { id: 'adidas', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/2/20/Adidas_Logo.svg' },
    ],
    rating: '4.5',
  },
  {
    id: '2',
    quote:
      'Modern silhouettes crafted for bold statements and timeless elegance.',
    logos: [
      { id: 'gucci', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/79/1960s_Gucci_Logo.svg' },
      { id: 'prada', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/9/9d/Prada-Logo.svg' },
      { id: 'balenciaga', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/4/4f/Balenciaga_logo.svg' },
    ],
    rating: '4.8',
  },
];

/* -------------------------------------------------- */

export function HomeStories({ stories }: HomeStoriesProps) {
  const scrollRef = React.useRef<ScrollView>(null);
  const [index, setIndex] = React.useState(0);

  const data =
    Array.isArray(stories) && stories.length > 0
      ? stories
      : DUMMY_STORIES;

  // Auto rotation
  React.useEffect(() => {
    const interval = setInterval(() => {
      const nextIndex = (index + 1) % data.length;
      scrollRef.current?.scrollTo({
        x: nextIndex * width,
        animated: true,
      });
      setIndex(nextIndex);
    }, 4000);

    return () => clearInterval(interval);
  }, [index, data.length]);

  return (
    <View className="py-12 bg-[#f3f3f3]">
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
      >
        {data.map((story) => (
          <View
            key={story.id}
            style={{ width }}
            className="items-center px-6"
          >
            {/* Section Label */}
            <Text className="text-xs tracking-[4px] uppercase text-gray-500 mb-4">
              Quote of the Week
            </Text>

            {/* Gold Divider */}
            <View className="h-[1px] w-16 bg-amber-600 mb-6" />

            {/* Editorial Quote */}
            <Text
              className="text-3xl text-center text-gray-800 leading-relaxed"
              style={{
                fontFamily: 'serif',
              }}
            >
              {story.quote}
            </Text>

            {/* Brand Logos */}
            <View className="flex-row items-center justify-center mt-12 space-x-8">
              {story.logos.map((logo) => (
                <Image
                  key={logo.id}
                  source={{ uri: logo.logoUrl }}
                  style={{
                    width: 70,
                    height: 40,
                    opacity: 0.6,
                  }}
                  contentFit="contain"
                />
              ))}
            </View>

            {/* Rating Badge */}
            {story.rating && (
              <View className="mt-6 bg-yellow-400 px-4 py-2 rounded-full">
                <Text className="text-black font-semibold">
                  ★★★★★ {story.rating}
                </Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
