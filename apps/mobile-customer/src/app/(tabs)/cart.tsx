import { Button, ProductCard, ThemedActivityIndicator } from "@bawi/mobile-ui";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import { Image } from "expo-image";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { getSessionToken } from "@/features/auth/services/token-storage";
import { type ProductHit, searchProducts } from "@/features/discovery/services/discovery-client";
import { toProductCardData } from "@/features/discovery/utils/to-product-card";
import { useCurrency } from "@/features/currency/hooks/use-currency";
import { useCart } from "@/features/cart/hooks/use-cart";
import type { CartItem } from "@/features/cart/services/cart-client";
import { useLocale, useTranslations } from "@/features/i18n/hooks/use-locale";
import { addToWishlist } from "@/features/wishlist/services/wishlist-client";
import { EditorialEmptyState } from "@/components/EditorialEmptyState";
import { useToast } from "@/features/toast/use-toast";

const RECOMMENDATIONS_LIMIT = 8;

function CartLineItem({
  item,
  currencyCode,
  onIncrement,
  onDecrement,
  onRemove,
  onSaveForLater,
  t,
  formatPrice,
  busy,
}: {
  busy: boolean;
  item: CartItem;
  currencyCode: string;
  onIncrement: () => void;
  onDecrement: () => void;
  onRemove: () => void;
  onSaveForLater: (() => void) | null;
  t: ReturnType<typeof useTranslations>;
  formatPrice: (minorUnits: number, currencyCode: string | null) => string;
}) {
  return (
    <View className="flex-row gap-4 border-b border-ink-200 py-5" style={{ opacity: busy ? 0.55 : 1 }}>
      <View className="h-32 w-24 overflow-hidden bg-ink-100">
        {item.thumbnail ? (
          <Image source={{ uri: item.thumbnail }} style={{ width: "100%", height: "100%" }} contentFit="cover" />
        ) : null}
      </View>
      <View className="flex-1 gap-1">
        {item.brand ? <Text className="text-caption uppercase tracking-wide text-ink-500">{item.brand}</Text> : null}
        <Text numberOfLines={2} className="font-serif text-h3 text-ink-950">
          {item.title}
        </Text>
        {item.color || item.size ? (
          <Text className="text-caption text-ink-500">
            {[item.color, item.size].filter(Boolean).join(" · ")}
          </Text>
        ) : null}
        {!item.is_available ? (
          <Text className="text-caption text-danger">{t("cart.unavailableShort")}</Text>
        ) : item.quantity > item.available_quantity ? (
          <Text className="text-caption text-warning">{t("cart.onlyLeft", { count: item.available_quantity })}</Text>
        ) : null}
        <View className="mt-1 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3 border border-ink-200 px-2 py-1">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("cart.decrease")}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onDecrement();
              }}
              hitSlop={8}
            >
              <Text className="text-h3 text-ink-950">−</Text>
            </Pressable>
            <Text className="text-body-sm text-ink-950">{item.quantity}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t("cart.increase")}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onIncrement();
              }}
              hitSlop={8}
            >
              <Text className="text-h3 text-ink-950">+</Text>
            </Pressable>
          </View>
          <Text className="text-body-sm font-semibold text-ink-950">{formatPrice(item.line_total, currencyCode)}</Text>
        </View>
        <View className="flex-row gap-4">
          <Pressable accessibilityRole="button" onPress={onRemove}>
            <Text className="text-caption text-ink-500 underline">{t("cart.remove")}</Text>
          </Pressable>
          {onSaveForLater ? (
            <Pressable accessibilityRole="button" onPress={onSaveForLater}>
              <Text className="text-caption text-ink-500 underline">{t("cart.saveLater")}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export default function CartScreen() {
  const { cart, isLoading, updateQuantity, removeItem } = useCart();
  const { customer } = useAuth();
  const locale = useLocale();
  const tabBarHeight = useBottomTabBarHeight();
  const t = useTranslations();
  const { formatPrice } = useCurrency();
  const [savingForLater, setSavingForLater] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<ProductHit[]>([]);
  const toast = useToast();
  const [busyLineId, setBusyLineId] = useState<string | null>(null);

  // One change per line at a time, and a visible message instead of a
  // silent no-op (or an unhandled rejection) when the network drops.
  async function changeLine(lineId: string, action: () => Promise<void>) {
    if (busyLineId) return;
    setBusyLineId(lineId);
    try {
      await action();
    } catch {
      toast.show(t("cart.errorGeneric"));
    } finally {
      setBusyLineId(null);
    }
  }

  async function onSaveForLater(item: CartItem) {
    if (!item.product_code || savingForLater) return;
    setSavingForLater(item.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const token = await getSessionToken();
    const ok = await addToWishlist(item.product_code, token);
    if (ok) await removeItem(item.id);
    setSavingForLater(null);
  }

  // Recommendations are keyed off the first line item's brand - simple,
  // honest proxy for "similar to what's in your bag" without a real
  // recommendation engine. Re-fetched whenever that brand changes, and
  // filtered against everything currently in cart so it never suggests
  // an item already there.
  const firstBrand = cart?.items[0]?.brand ?? null;
  useEffect(() => {
    if (!firstBrand) {
      setRecommendations([]);
      return;
    }
    let cancelled = false;
    const inCartCodes = new Set(cart?.items.map((i) => i.product_code).filter(Boolean));
    searchProducts({ brand: firstBrand, limit: RECOMMENDATIONS_LIMIT, locale })
      .then((result) => {
        if (!cancelled) setRecommendations(result.products.filter((p) => !inCartCodes.has(p.productCode)));
      })
      .catch(() => {
        if (!cancelled) setRecommendations([]);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cart.items is intentionally excluded: it changes on every quantity tick and would refetch far more often than the brand-based recommendation set needs to change.
  }, [firstBrand, locale]);

  if (isLoading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-paper">
        <ThemedActivityIndicator />
      </SafeAreaView>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <SafeAreaView className="flex-1 bg-paper">
        <View className="border-b border-ink-100 px-4 pb-5 pt-3">
          <Text className="font-serif text-display text-ink-950">{t("nav.cart")}</Text>
        </View>
        <EditorialEmptyState
          icon="bag-outline"
          title={t("cart.empty")}
          description={t("cart.emptyHint")}
          actions={<Button onPress={() => router.push("/(tabs)")}>{t("cart.continueShopping")}</Button>}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-paper">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, paddingBottom: 28 }}>
        <View className="mb-6 border-b border-ink-200 pb-5">
          <Text className="font-serif text-display text-ink-950">{t("cart.title")}</Text>
        </View>

        {cart.warnings.length > 0 ? (
          <View className="mb-2 gap-1 rounded-md bg-warning/10 p-3">
            {cart.warnings.map((w) => (
              <Text key={`${w.line_item_id}-${w.code}`} className="text-body-sm text-warning">
                {w.code === "unavailable"
                  ? t("cart.itemUnavailable")
                  : w.code === "price_changed"
                    ? t("cart.priceChanged")
                    : w.code === "quantity_exceeds_inventory"
                      ? t("cart.quantityExceedsInventory")
                      : t("cart.errorGeneric")}
              </Text>
            ))}
          </View>
        ) : null}

        {cart.items.map((item) => (
          <CartLineItem
            key={item.id}
            item={item}
            currencyCode={cart.currency_code}
            busy={busyLineId === item.id}
            onIncrement={() =>
              item.quantity < item.max_quantity
                ? changeLine(item.id, () => updateQuantity(item.id, item.quantity + 1))
                : undefined
            }
            onDecrement={() =>
              changeLine(item.id, () =>
                item.quantity > 1 ? updateQuantity(item.id, item.quantity - 1) : removeItem(item.id)
              )
            }
            onRemove={() => changeLine(item.id, () => removeItem(item.id))}
            onSaveForLater={customer && item.product_code ? () => onSaveForLater(item) : null}
            t={t}
            formatPrice={formatPrice}
          />
        ))}

        {recommendations.length > 0 ? (
          <View className="gap-2 pt-6">
            <Text className="text-h3 text-ink-950">{t("cart.recommendations")}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              {recommendations.map((item) => (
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

      {/* Sticky checkout summary - sits above the floating tab bar rather
          than scrolling away with a potentially long line-item list. */}
      <View
        style={{ paddingBottom: tabBarHeight }}
        className="gap-2 border-t border-ink-100 bg-paper px-4 pt-3"
      >
        <View className="flex-row justify-between">
          <Text className="text-body text-ink-700">{t("cart.subtotal")}</Text>
          <Text className="text-body text-ink-950">{formatPrice(cart.subtotal, cart.currency_code)}</Text>
        </View>
        <Text className="text-body-sm text-ink-500">{t("checkout.quoteNotice")}</Text>

        {cart.checkout_blocked ? (
          <>
            <Button disabled>{t("cart.checkoutUnavailable")}</Button>
            <Text className="pb-2 text-center text-caption text-ink-500">
              {t("cart.checkoutAttention")}
            </Text>
          </>
        ) : (
          <Button onPress={() => router.push(customer ? "/checkout" : "/login")}>{t("checkout.action")}</Button>
        )}
      </View>
    </SafeAreaView>
  );
}
