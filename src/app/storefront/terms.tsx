import * as React from 'react';
import { ScrollView } from 'react-native';

import { Footer } from '@/components/footer';
import { Text, View } from '@/components/ui';

export default function TermsScreen() {
  return (
    <ScrollView className="flex-1 bg-white">
      <View className="p-6">
        <Text className="text-2xl font-bold mb-4">Terms & Conditions</Text>
        <Text className="text-base text-gray-700 mb-4">
          Last updated: {new Date().toLocaleDateString()}
        </Text>
        <Text className="text-base text-gray-700 mb-4">
          Please read these terms and conditions carefully before using our service.
        </Text>
        <Text className="text-base text-gray-700 mb-4">
          By accessing or using our service, you agree to be bound by these terms.
        </Text>
        <Text className="text-lg font-semibold mb-2">1. Acceptance of Terms</Text>
        <Text className="text-base text-gray-700 mb-4">
          By accessing and using this website, you accept and agree to be bound by the terms
          and provision of this agreement.
        </Text>
        <Text className="text-lg font-semibold mb-2">2. Use License</Text>
        <Text className="text-base text-gray-700 mb-4">
          Permission is granted to temporarily download one copy of the materials on our website
          for personal, non-commercial transitory viewing only.
        </Text>
      </View>
      <Footer />
    </ScrollView>
  );
}

