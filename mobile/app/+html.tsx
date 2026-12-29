import { ScrollViewStyleReset } from "expo-router/html";
import type { ReactNode } from "react";

const webBase =
  (process.env.EXPO_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "") || "";

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="format-detection" content="telephone=no" />
        <link rel="manifest" href={`${webBase}/manifest.json`} />
        <link rel="icon" type="image/png" href={`${webBase}/favicon.png`} />
        <link
          rel="icon"
          type="image/png"
          sizes="192x192"
          href={`${webBase}/icon-192.png`}
        />
        <link rel="apple-touch-icon" href={`${webBase}/apple-touch-icon.png`} />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href={`${webBase}/apple-touch-icon.png`}
        />
        <meta name="apple-mobile-web-app-title" content="اذربون" />
        <meta name="theme-color" content="#fffaf5" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: webStyles }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const webStyles = `
html {
  height: 100%;
  overflow: hidden;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}
body {
  height: 100%;
  margin: 0;
  overflow: hidden;
  overscroll-behavior: none;
  touch-action: manipulation;
  background-color: #F7F2E8;
  font-family: 'Vazirmatn', system-ui, sans-serif;
  direction: rtl;
  position: fixed;
  inset: 0;
  width: 100%;
}
body > div,
#__next,
#root {
  height: 100% !important;
  max-height: 100dvh !important;
  overflow: hidden !important;
  display: flex !important;
  flex-direction: column !important;
}
input, textarea, select, button {
  font-family: 'Vazirmatn', system-ui, sans-serif;
  font-size: 16px;
}
/* اسکرول فقط داخل محتوا — نه کل صفحه / منو */
[data-testid="tab-bar"] {
  flex-shrink: 0;
}
`;