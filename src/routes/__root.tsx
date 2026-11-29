import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { SITE_NAME, siteTagline } from "../lib/siteConfig";
import { AuthProvider } from "../lib/auth";
import { CookieNotice } from "../components/CookieNotice";
import { LangProvider, readStoredLang, tr, isLang, type Lang } from "../lib/i18n";
import { fetchLangFn } from "../lib/i18n/functions";
import { rootMessages } from "../lib/i18n/messages/root";
import { RoleOnboardingDialog } from "../components/RoleOnboardingDialog";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // La llengua ve de la galeta `radio-lang`: així el primer render del servidor
  // ja surt en la llengua triada i la hidratació no difereix del client.
  loader: () => fetchLangFn(),
  staleTime: Infinity,
  head: ({ loaderData }) => {
    const lang: Lang = isLang(loaderData?.lang) ? loaderData.lang : "ca";
    const tagline = siteTagline(lang);
    const description = tr(lang, rootMessages, "description", { tagline });
    const ogDescription = tr(lang, rootMessages, "ogDescription", { tagline });
    return {
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: SITE_NAME },
      { name: "description", content: description },
      { name: "theme-color", content: "#10182B" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:title", content: SITE_NAME },
      { property: "og:description", content: ogDescription },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: lang === "es" ? "es_ES" : lang === "en" ? "en_GB" : "ca_ES" },
      // Sense imatge de previsualització general: targeta petita. Les pàgines
      // de pòdcast amb caràtula ja demanen la gran pel seu compte.
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: SITE_NAME },
      { name: "twitter:description", content: ogDescription },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/favicon.svg" },
    ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ca" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const loaderData = Route.useLoaderData();
  const [lang, setLang] = useState<Lang>(loaderData?.lang ?? "ca");

  useEffect(() => {
    // Si el navegador tenia la llengua desada (localStorage) però la galeta no
    // ha arribat al servidor, ens hi alineem un cop hidratats.
    const stored = readStoredLang();
    if (stored && stored !== lang) setLang(stored);
    document.documentElement.lang = stored ?? lang;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <LangProvider initialLang={lang} onChange={setLang}>
        <AuthProvider>
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <Outlet />
          <RoleOnboardingDialog />
          <CookieNotice />
        </AuthProvider>
      </LangProvider>
    </QueryClientProvider>
  );
}
