import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { Image, Text } from '@/components/ui';
import { Play } from '@/components/ui/icons';
import type { Story } from '@/api/home';

type HomeStoriesProps = {
  stories: Story[] | undefined;
};

export function HomeStories({ stories }: HomeStoriesProps) {
  if (!stories?.length) return null;

  return (
    <View className="mb-4">
      <Text className="text-lg font-semibold text-gray-900 px-4 mb-3">Stories</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4">
        {stories.map((story) => (
          <Pressable key={story.id} className="mr-3" style={{ width: 120 }}>
            <View className="rounded-xl overflow-hidden" style={{ width: 120, height: 160 }}>
              <Image
                source={{ uri: story.thumbnailUrl }}
                style={{ width: 120, height: 160 }}
                contentFit="cover"
              />
              <View className="absolute inset-0 bg-black/20 items-center justify-center">
                <Play color="#FFF" size={36} />
              </View>
              {story.isLive && (
                <View className="absolute top-2 left-2 bg-red-500 px-2 py-0.5 rounded">
                  <Text className="text-white text-xs font-bold">Live</Text>
                </View>
              )}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
