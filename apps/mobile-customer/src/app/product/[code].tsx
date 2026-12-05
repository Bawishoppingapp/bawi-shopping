import { Button, ProductCard, ThemedActivityIndicator, ThemedIcon, useThemeColors } from "@bawi/mobile-ui";
import { Image } from "expo-image";
import { Stack, router, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { getSessionToken } from "@/features/auth/services/token-storage";
import { type PublicProduct, getPublicProduct } from "@/features/products/services/products-client";
import { type ProductHit, searchProducts } from "@/features/discovery/services/discovery-client";
import { useCurrency } from "@/features/currency/hooks/use-currency";
import { toProductCardData } from "@/features/discovery/utils/to-product-card";
import { recordProductView, removeRecentlyViewedProduct } from "@/features/discovery/services/recently-viewed";
import { useCart } from "@/features/cart/hooks/use-cart";
import { useLocale, useTranslations } from "@/features/i18n/hooks/use-locale";
import { useToast } from "@/features/toast/use-toast";
import { type ShippingPolicy, getShippingPolicy } from "@/features/shipping-policy/services/shipping-policy-client";
import { addToWishlist, listWishlist, removeFromWishlist } from "@/features/wishlist/services/wishlist-client";

const RELATED_PRODUCTS_LIMIT = 8;

function OptionChip({
  label,
  selected,
  unavailable,
  onPress,
}: {
  label: string;
  selected: boolean;
  unavailable?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled: unavailable }}
      accessibilityLabel={label}
      hitSlop={4}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress();
      }}
      className={`min-h-11 min-w-11 items-center justify-center rounded-full border px-4 ${
        selected ? "border-ink-solid bg-ink-solid" : unavailable ? "border-ink-100 bg-paper" : "border-ink-200 bg-surface"
      }`}
    >
      <Text
        className={`text-body-sm ${
          selected ? "text-on-solid" : unavailable ? "text-ink-400 line-through" : "text-ink-800"
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function ProductDetailScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const themeColors = useThemeColors();
  const { customer } = useAuth();
  const { addItem } = useCart();
  const locale = useLocale();
  const t = useTranslations();
  const { formatPrice } = useCurrency();
  const toast = useToast();
  const [product, setProduct] = useState<PublicProduct | null | undefined>(undefined);
  const [relatedProducts, setRelatedProducts] = useState<ProductHit[]>([]);
  const [shippingPolicy, setShippingPolicy] = useState<ShippingPolicy | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const galleryRef = useRef<ScrollView>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState(false);
  const [savingWishlist, setSavingWishlist] = useState(false);
  // Keyed to the variant it applied to, so switching color/size
  // automatically "resets" the added/error state without a separate
  // effect - it just no longer matches the currently selected variant.
  const [lastAddResult, setLastAddResult] = useState<
    { variantId: string; status: "added" } | { variantId: string; status: "error"; message: string } | null
  >(null);

  useEffect(() => {
    let cancelled = false;
    getPublicProduct(code, locale)
      .then((result) => {
        if (cancelled) return;
        setProduct(result);
        if (result) {
          setSelectedColor(result.colors[0] ?? null);
          setSelectedSize(result.sizes[0] ?? null);
          const prices = result.variants.map((v) => v.price).filter((p): p is number => p !== null);
          recordProductView({
            productCode: result.product_code,
            title: result.title,
            brand: result.brand,
            thumbnail: result.thumbnail,
            priceMin: prices.length ? Math.min(...prices) : result.base_price,
            priceMax: prices.length ? Math.max(...prices) : result.base_price,
            currencyCode: result.currency_code,
            available: result.variants.some((v) => v.available_quantity > 0),
            categoryIds: [],
          });
          searchProducts({ brand: result.brand, limit: RELATED_PRODUCTS_LIMIT, locale })
            .then((searchResult) =>
              setRelatedProducts(searchResult.products.filter((p) => p.productCode !== result.product_code))
            )
            .catch(() => setRelatedProducts([]));
        } else {
          // The product was archived, removed, or is no longer approved.
          // Do not leave its stale device-local card on Home.
          void removeRecentlyViewedProduct(code);
        }
      })
      .catch(() => {
        // Network/server unreachable, not just a 404 - getPublicProduct
        // only handles non-ok responses itself, so a thrown fetch error
        // (no connection) needs its own catch or this screen is stuck on
        // its loading spinner forever.
        if (!cancelled) setProduct(null);
      });
    return () => {
      cancelled = true;
    };
  }, [code, locale]);

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    getShippingPolicy(product.currency_code).then((policy) => {
      if (!cancelled) setShippingPolicy(policy);
    });
    return () => {
      cancelled = true;
    };
  }, [product]);

  useEffect(() => {
    if (!customer || !code) {
      setSaved(false);
      return;
    }
    let cancelled = false;
    (async () => {
      const token = await getSessionToken();
      const items = await listWishlist(token);
      if (!cancelled) setSaved(items.some((item) => item.productCode === code));
    })();
    return () => {
      cancelled = true;
    };
  }, [customer, code]);

  async function onToggleSave() {
    if (!customer) {
      router.push("/login");
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSavingWishlist(true);
    const wasSaved = saved;
    setSaved(!wasSaved);
    const token = await getSessionToken();
    const ok = wasSaved ? await removeFromWishlist(code, token) : await addToWishlist(code, token);
    if (!ok) setSaved(wasSaved);
    setSavingWishlist(false);
  }

  const selectedVariant = useMemo(() => {
    if (!product) return null;
    return (
      product.variants.find((v) => v.color === selectedColor && v.size === selectedSize) ?? null
    );
  }, [product, selectedColor, selectedSize]);

  async function onAddToBag() {
    if (!selectedVariant) return;
    const variantId = selectedVariant.id;
    setAdding(true);
    try {
      await addItem(variantId, 1);
      setLastAddResult({ variantId, status: "added" });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.show(`${t("cart.addedToCart")}${product ? ` · ${product.title}` : ""}`, {
        actionLabel: t("cart.viewCart"),
        onPress: () => router.push("/(tabs)/cart"),
      });
    } catch {
      setLastAddResult({
        variantId,
        status: "error",
        message: t("cart.errorGeneric"),
      });
    } finally {
      setAdding(false);
    }
  }

  if (product === undefined) {
    return (
      <View className="flex-1 items-center justify-center bg-paper">
        <ThemedActivityIndicator />
      </View>
    );
  }

  if (product === null) {
    return (
      <View className="flex-1 items-center justify-center gap-2 bg-paper px-6">
        <Stack.Screen options={{ title: "" }} />
        <Text className="text-h2 text-ink-950">{t("product.notFound")}</Text>
        <Text className="text-body text-ink-500">{t("product.unavailable")}</Text>
      </View>
    );
  }

  const price = selectedVariant?.price ?? product.base_price;
  const isAvailable = selectedVariant ? selectedVariant.available_quantity > 0 : false;
  const imageSize = width;
  // Thumbnail first, then any additional images not already equal to it -
  // avoids showing the same photo twice when the backend's `images` list
  // already includes the thumbnail.
  const originalImages = product.thumbnail
    ? [product.thumbnail, ...product.images.filter((uri) => uri !== product.thumbnail)]
    : product.images;
  const galleryImages = product.ai_preview_url
    ? [product.ai_preview_url, ...originalImages.filter((uri) => uri !== product.ai_preview_url)]
    : originalImages;

  function onGalleryScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const index = Math.round(event.nativeEvent.contentOffset.x / imageSize);
    setActiveImageIndex(index);
  }

  function goToImage(index: number) {
    setActiveImageIndex(index);
    galleryRef.current?.scrollTo({ x: index * imageSize, animated: true });
  }
  const addResultForSelection =
    selectedVariant && lastAddResult?.variantId === selectedVariant.id ? lastAddResult : null;
  const added = addResultForSelection?.status === "added";
  const addError = addResultForSelection?.status === "error" ? addResultForSelection.message : null;

  return (
    <View className="flex-1 bg-paper">
      <Stack.Screen options={{ title: product.brand }} />
      <ScrollView>
        <View style={{ width: imageSize, height: imageSize }} className="bg-ink-100">
          {galleryImages.length > 0 ? (
            <ScrollView
              ref={galleryRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={onGalleryScroll}
            >
              {galleryImages.map((uri) => (
                <Image
                  key={uri}
                  source={{ uri }}
                  style={{ width: imageSize, height: imageSize }}
                  contentFit="cover"
                />
              ))}
            </ScrollView>
          ) : null}
          {galleryImages.length > 1 ? (
            <View className="absolute bottom-3 w-full flex-row items-center justify-center gap-1.5">
              {galleryImages.map((uri, index) => (
                <View
                  key={uri}
                  className={`h-1.5 rounded-full ${
                    index === activeImageIndex ? "w-4 bg-white" : "w-1.5 bg-white/60"
                  }`}
                />
              ))}
            </View>
          ) : null}
        </View>

        {product.ai_preview_url && activeImageIndex === 0 ? (
          <Text className="mx-4 mt-2 self-start rounded bg-gold-100 px-2 py-1 text-caption text-ink-800">
            {t("product.aiPreview")}
          </Text>
        ) : null}

        {galleryImages.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, padding: 16 }}>
            {galleryImages.map((uri, index) => (
              <Pressable key={uri} accessibilityRole="button" onPress={() => goToImage(index)}>
                <Image
                  source={{ uri }}
                  style={{
                    width: 64,
                    height: 80,
                    borderRadius: 6,
                    borderWidth: index === activeImageIndex ? 2 : 0,
                    borderColor: themeColors.ink950,
                  }}
                  contentFit="cover"
                />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <View className="gap-4 px-4 pb-8 pt-2">
          <View className="flex-row items-start justify-between gap-2">
            <View className="flex-1 gap-1">
              <Text className="text-caption uppercase tracking-wide text-ink-500">{product.brand}</Text>
              <Text className="text-h1 text-ink-950">{product.title}</Text>
              <Text className="text-h3 text-ink-950">{formatPrice(price, product.currency_code)}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={saved ? t("product.removeWishlist") : t("product.saveWishlist")}
              onPress={onToggleSave}
              disabled={savingWishlist}
              className="p-2"
            >
              <ThemedIcon name={saved ? "heart" : "heart-outline"} size={26} />
            </Pressable>
          </View>

          {product.colors.length > 0 ? (
            <View className="gap-2">
              <Text className="text-body-sm font-medium text-ink-800">{t("product.colors")}</Text>
              <View className="flex-row flex-wrap gap-2">
                {product.colors.map((color) => (
                  <OptionChip
                    key={color}
                    label={color}
                    selected={selectedColor === color}
                    unavailable={!product.variants.some((v) => v.color === color && v.available_quantity > 0)}
                    onPress={() => setSelectedColor(color)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {product.sizes.length > 0 ? (
            <View className="gap-2">
              <Text className="text-body-sm font-medium text-ink-800">{t("product.sizes")}</Text>
              <View className="flex-row flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <OptionChip
                    key={size}
                    label={size}
                    selected={selectedSize === size}
                    unavailable={
                      !product.variants.some(
                        (v) => v.size === size && (selectedColor === null || v.color === selectedColor) && v.available_quantity > 0
                      )
                    }
                    onPress={() => setSelectedSize(size)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {!isAvailable ? (
            <Text className="text-body-sm text-danger">
              {selectedVariant ? t("product.outOfStock") : t("product.selectOptions")}
            </Text>
          ) : null}

          {addError ? <Text className="text-body-sm text-danger">{addError}</Text> : null}


          {product.description ? (
            <View className="gap-1 pt-2">
              <Text className="text-body-sm font-medium text-ink-800">{t("common.details")}</Text>
              <Text className="text-body text-ink-700">{product.description}</Text>
            </View>
          ) : null}

          {shippingPolicy ? (
            <View className="gap-2 rounded-md border border-ink-100 p-3">
              <View>
                <Text className="text-body-sm text-ink-700">
                  {price >= shippingPolicy.freeShippingThresholdCents
                    ? t("product.freeShippingItem")
                    : t("product.freeShippingOver", {
                        amount: formatPrice(shippingPolicy.freeShippingThresholdCents, product.currency_code),
                        fee: formatPrice(shippingPolicy.standardShippingFeeCents, product.currency_code),
                      })}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <ThemedIcon name="return-up-back-outline" size={18} tone="ink700" />
                <Text className="flex-1 text-body-sm text-ink-700">
                  {shippingPolicy.returnWindowDays > 0
                    ? t("product.returnsWithin", { days: shippingPolicy.returnWindowDays })
                    : t("product.returnsUnavailable")}
                </Text>
              </View>
            </View>
          ) : null}
        </View>

        {relatedProducts.length > 0 ? (
          <View className="gap-2 pb-8">
            <Text className="px-4 text-h3 text-ink-950">{t("product.moreFrom", { brand: product.brand })}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
              {relatedProducts.map((item) => (
                <View key={item.productCode} style={{ width: 140 }}>
                  <ProductCard
                    product={toProductCardData(item, t, formatPrice)}
                    onPress={() => router.push({ pathname: "/product/[code]", params: { code: item.productCode } })}
                  />
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>
      <View
        className="flex-row items-center gap-3 border-t border-ink-100 bg-paper px-4 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        <View className="min-w-0 flex-1">
          <Text numberOfLines={1} className="text-caption text-ink-500">{product.title}</Text>
          <Text className="text-h3 font-semibold text-ink-950">{formatPrice(price, product.currency_code)}</Text>
        </View>
        <View className="flex-[1.4]">
          <Button disabled={!isAvailable || adding} loading={adding} onPress={onAddToBag}>
            {added ? t("cart.addedToCart") : t("cart.addToCart")}
          </Button>
        </View>
      </View>
    </View>
  );
}
