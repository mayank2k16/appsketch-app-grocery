import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  StatusBar,
  Image,
  LayoutAnimation,
  UIManager,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { authenticatedClient } from '@/api/common/client';
import { Ionicons } from '@expo/vector-icons';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

type OrderItem = {
  id: number;
  title: string;
  photo: string;
  quantity: string;
  final_price: string;
};

type Order = {
  id: number;
  items: OrderItem[];
  created_on: string;
  total_price: string;
  delivery_charge: string;
  status: string;
};

export default function MyOrdersScreen() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] =
    useState<'RECENT' | 'COMPLETED' | 'CANCELLED'>('RECENT');

  const [expandedId, setExpandedId] = useState<number | null>(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await authenticatedClient.get(
        'api/shop/recent_order/?page=1'
      );
      setOrders(res?.data?.data || []);
    } catch (e) {
      console.log('orders error', e);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [])
  );

  const filteredOrders = orders.filter((order) => {
    if (activeTab === 'COMPLETED') return order.status === 'COMPLETED';
    if (activeTab === 'CANCELLED') return order.status === 'CANCELLED';
    return true; // RECENT = all
  });

  const toggleAccordion = (id: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedId(expandedId === id ? null : id);
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" />

      {/* <Text style={styles.header}>My Orders</Text> */}

      {/* Tabs */}
      <View style={styles.tabRow}>
        {['RECENT', 'COMPLETED', 'CANCELLED'].map((tab) => (
          <Pressable
            key={tab}
            onPress={() => setActiveTab(tab as any)}
            style={[
              styles.tabBtn,
              activeTab === tab && styles.activeTab,
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab && styles.activeTabText,
              ]}
            >
              {tab === 'RECENT'
                ? 'Recently Ordered'
                : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#4F46E5" />
        </View>
      ) : (
        <ScrollView showsVerticalScrollIndicator={false}>
          {filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id;
            const date = new Date(order.created_on);

            return (
              <View key={order.id} style={styles.card}>
                <Pressable
                  style={styles.cardHeader}
                  onPress={() => toggleAccordion(order.id)}
                >
                  <View>
                    <Text style={styles.orderTitle}>
                      Order #{order.id}
                    </Text>
                    <Text style={styles.orderDate}>
                      {date.toDateString()}
                    </Text>
                  </View>

                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={22}
                    color="#111"
                  />
                </Pressable>

                {/* Accordion Content */}
                {isExpanded && (
                  <View style={styles.accordionContent}>
                    {order.items.map((item) => (
                      <View key={item.id} style={styles.itemRow}>
                        <Image
                          source={{ uri: item.photo }}
                          style={styles.itemImage}
                        />

                        <View style={{ flex: 1 }}>
                          <Text style={styles.itemTitle}>
                            {item.title}
                          </Text>
                          <Text style={styles.itemMeta}>
                            Qty: {item.quantity}
                          </Text>
                          <Text style={styles.itemMeta}>
                            ₹{Number(item.final_price).toFixed(2)}
                          </Text>
                        </View>
                      </View>
                    ))}

                    {/* Breakdown */}
                    <View style={styles.breakdown}>
                      <View style={styles.breakRow}>
                        <Text style={styles.breakLabel}>
                          Delivery Charge
                        </Text>
                        <Text style={styles.breakValue}>
                          ₹{Number(order.delivery_charge || 0).toFixed(2)}
                        </Text>
                      </View>

                      <View style={styles.breakRow}>
                        <Text style={styles.breakLabelBold}>
                          Total
                        </Text>
                        <Text style={styles.breakValueBold}>
                          ₹{Number(order.total_price).toFixed(2)}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    paddingTop: 60,
    paddingHorizontal: 20,
  },

  header: {
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 20,
  },

  tabRow: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 10,
  },

  tabBtn: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
  },

  activeTab: {
    backgroundColor: '#4F46E5',
  },

  tabText: {
    fontSize: 14,
    color: '#6B7280',
  },

  activeTabText: {
    color: '#FFF',
  },

  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  card: {
    backgroundColor: '#FFF',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
  },

  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  orderTitle: {
    fontSize: 16,
    fontWeight: '600',
  },

  orderDate: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },

  accordionContent: {
    marginTop: 16,
  },

  itemRow: {
    flexDirection: 'row',
    marginBottom: 14,
    gap: 12,
  },

  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 10,
    backgroundColor: '#EEE',
  },

  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
  },

  itemMeta: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 4,
  },

  breakdown: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 10,
  },

  breakRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },

  breakLabel: {
    fontSize: 13,
    color: '#6B7280',
  },

  breakValue: {
    fontSize: 13,
  },

  breakLabelBold: {
    fontSize: 14,
    fontWeight: '600',
  },

  breakValueBold: {
    fontSize: 14,
    fontWeight: '700',
  },
});
