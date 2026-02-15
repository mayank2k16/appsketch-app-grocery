import * as React from 'react';
import { ScrollView } from 'react-native';

import { Footer } from '@/components/footer';
import { Text, View } from '@/components/ui';

export default function PrivacyScreen() {
  return (
    <ScrollView className="flex-1 bg-white">
      <View className="p-6">
        <Text className="text-2xl font-bold mb-4">Privacy Policy</Text>
        <Text className="text-base text-gray-700 mb-4">
          Last updated: {new Date().toLocaleDateString()}
        </Text>
        <Text className="text-base text-gray-700 mb-4">
          We respect your privacy and are committed to protecting your personal data.
        </Text>
        <Text className="text-lg font-semibold mb-2">1. Information We Collect</Text>
        <Text className="text-base text-gray-700 mb-4">
          We collect information that you provide directly to us, including when you create an
          account, make a purchase, or contact us for support.
        </Text>
        <Text className="text-lg font-semibold mb-2">2. How We Use Your Information</Text>
        <Text className="text-base text-gray-700 mb-4">
          We use the information we collect to provide, maintain, and improve our services,
          process transactions, and communicate with you.
        </Text>
        <Text className="text-lg font-semibold mb-2">3. Data Security</Text>
        <Text className="text-base text-gray-700 mb-4">
          We implement appropriate technical and organizational measures to protect your
          personal data against unauthorized access, alteration, disclosure, or destruction.
        </Text>
      </View>
      <Footer />
    </ScrollView>
  );
}

