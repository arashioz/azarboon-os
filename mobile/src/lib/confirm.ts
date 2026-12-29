import { Alert, Platform } from "react-native";

/** تأیید حذف/عملیات — روی PWA وب `Alert` دکمه ندارد؛ از `confirm` مرورگر استفاده می‌شود */
export function confirmAsync(
  title: string,
  message?: string,
  options?: { confirmLabel?: string },
): Promise<boolean> {
  const webText = message ? `${title}\n\n${message}` : title;
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return Promise.resolve(window.confirm(webText));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: "انصراف", style: "cancel", onPress: () => resolve(false) },
      {
        text: options?.confirmLabel ?? "تأیید",
        style: "destructive",
        onPress: () => resolve(true),
      },
    ]);
  });
}

export function alertMessage(title: string, message?: string): void {
  const webText = message ? `${title}\n\n${message}` : title;
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.alert(webText);
    return;
  }
  Alert.alert(title, message);
}