interface ThemeGlobals {
  routes: Record<string, string>;
  translations: Record<string, string>;
}

interface Window {
  Theme: ThemeGlobals;
  Shopify: {
    designMode?: boolean;
    shop?: string;
    locale?: string;
    currency?: { active: string; rate: string };
  };
}

declare const Theme: ThemeGlobals;
