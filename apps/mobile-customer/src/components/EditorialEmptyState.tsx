import { ThemedIcon } from "@bawi/mobile-ui";
import type { ComponentProps } from "react";
import { Text, View } from "react-native";

type IconName = ComponentProps<typeof ThemedIcon>["name"];

/** Centred empty screen: icon, short rule, serif title, one line of help, then the main action. */
export function EditorialEmptyState({
  icon,
  title,
  description,
  actions,
}: {
  icon: IconName;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <View className="flex-1 items-center justify-center px-8 py-16">
      <View className="mb-7 h-20 w-20 items-center justify-center rounded-full border border-ink-200 bg-surface">
        <ThemedIcon name={icon} size={30} tone="ink700" />
      </View>
      <View className="mb-5 h-px w-10 bg-gold-500" />
      <Text className="text-center font-serif text-h1 text-ink-950">{title}</Text>
      <Text className="mt-3 max-w-72 text-center text-body leading-6 text-ink-500">{description}</Text>
      {actions ? <View className="mt-8 w-full max-w-80 gap-3">{actions}</View> : null}
    </View>
  );
}
