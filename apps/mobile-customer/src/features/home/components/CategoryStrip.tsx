import { Image } from "expo-image";
import { router } from "expo-router";
import { FlatList, Platform, Pressable, Text, View } from "react-native";

import type { CategoryNode, ProductHit } from "@/features/discovery/services/discovery-client";
import { useTranslations } from "@/features/i18n/hooks/use-locale";

// Warm Bawi tones for a category that has no product photo yet. Fixed
// (not theme colors) because the white serif name sits on top of them in
// both light and dark mode, the same as it does on a photo.
const TILE_TONES = ["#A88B73", "#6F5E51", "#2F5D50", "#8A4B2A", "#B9967A", "#5E5048"];

export function CategoryStrip({ categories, products }: { categories: CategoryNode[]; products: ProductHit[] }) {
  const t = useTranslations();
  const imageProducts = products.filter((product) => product.thumbnail);

  return (
    <View style={{ gap: 12 }}>
      <Text className="px-4 font-serif text-h2 font-semibold text-ink-950">{t("home.shopByCategory")}</Text>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={categories.slice(0, 8)}
        keyExtractor={(category) => category.id}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={3}
        removeClippedSubviews={Platform.OS === "android"}
        contentContainerStyle={{ gap: 10, paddingHorizontal: 16 }}
        renderItem={({ item, index }) => {
          const product = imageProducts.find((candidate) => candidate.categoryIds.includes(item.id))
            ?? imageProducts.find((candidate) => candidate.categoryIds.some((id) => item.children.some((child) => child.id === id)));
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() => router.push({ pathname: "/(tabs)/search", params: { category: item.id, categoryName: item.name } })}
              className="w-36 active:opacity-80"
            >
              <View
                className="aspect-[3/4] overflow-hidden rounded-lg"
                style={{ backgroundColor: TILE_TONES[index % TILE_TONES.length] }}
              >
                {product?.thumbnail ? (
                  <Image source={{ uri: product.thumbnail }} style={{ width: "100%", height: "100%" }} contentFit="cover" cachePolicy="memory-disk" transition={120} />
                ) : null}
                <View
                  className="absolute bottom-0 left-0 right-0 px-3 pb-3 pt-8"
                  style={product?.thumbnail ? { backgroundColor: "rgba(21,18,16,0.35)" } : undefined}
                >
                  <Text numberOfLines={2} className="font-serif text-h3 text-white">{item.name}</Text>
                </View>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}
