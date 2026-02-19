import * as React from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  Image,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { authenticatedClient } from '@/api/common/client';

const { width } = Dimensions.get('window');

export default function CategoriesScreen() {
  const params = useLocalSearchParams();
  const { categoryId, categoryName } = params as any;

  const [products, setProducts] = React.useState<any[]>([]);
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [hasMore, setHasMore] = React.useState(true);

  // Fetch Products
  const fetchProducts = async (pageNumber = 1) => {
    if (loading || !hasMore) return;

    try {
      setLoading(true);

      const payload = {
        page: pageNumber,
        subCategoryName: categoryName,
        subCategoryId: Number(categoryId),
      };
      
      const res = await authenticatedClient.get(
        'api/shop/products/Pagination/',
        {
          params: {
            data: JSON.stringify(payload),
          },
        }
      );

      const newData = res?.data?.data || [];

      if (newData.length === 0) {
        setHasMore(false);
      }

      setProducts((prev) =>
        pageNumber === 1 ? newData : [...prev, ...newData]
      );
      setPage(pageNumber);
    } catch (err) {
      console.log('Category fetch error', err);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchProducts(1);
  }, [categoryId]);

  const loadMore = () => {
    if (!loading && hasMore) {
      fetchProducts(page + 1);
    }
  };

  const renderProduct = ({ item }: any) => (
    <View
      style={{
        width: '48%',
        marginBottom: 16,
      }}
    >
      <Image
        source={{ uri: item.photo }}
        style={{
          width: '100%',
          height: 200,
          borderRadius: 14,
        }}
        resizeMode="cover"
      />

      <Text
        numberOfLines={1}
        style={{
          fontWeight: '700',
          marginTop: 8,
        }}
      >
        {item.product_name}
      </Text>

      <Text
        style={{
          fontSize: 14,
          color: '#111',
          marginTop: 4,
        }}
      >
        ₹{item.price}
      </Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      {/* ===== Header ===== */}
      <View
        style={{
          paddingTop: 50,
          paddingHorizontal: 16,
          paddingBottom: 12,
          borderBottomWidth: 1,
          borderColor: '#eee',
        }}
      >
        <Text style={{ fontSize: 20, fontWeight: '700' }}>
          {categoryName}
        </Text>
      </View>

      {/* ===== Product Grid ===== */}
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={{
          justifyContent: 'space-between',
          paddingHorizontal: 16,
        }}
        contentContainerStyle={{ paddingTop: 16 }}
        renderItem={renderProduct}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          loading ? (
            <ActivityIndicator style={{ marginVertical: 20 }} />
          ) : null
        }
        showsVerticalScrollIndicator={false}
      />

      {/* ===== Bottom Sticky Bar ===== */}
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: '#fff',
          borderTopWidth: 1,
          borderColor: '#eee',
          flexDirection: 'row',
          justifyContent: 'space-around',
          paddingVertical: 14,
        }}
      >

        <Pressable>
          <Text style={{ fontWeight: '600' }}>SORT</Text>
        </Pressable>

        <Pressable>
          <Text style={{ fontWeight: '600' }}>FILTER</Text>
        </Pressable>
      </View>
    </View>
  );
}
