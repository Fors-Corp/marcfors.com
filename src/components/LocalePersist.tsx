import type { ReactNode } from "react";
import { LOCALE_KEY, LOCALES } from "@/lib/locale";

/**
 * Language-menu panel markup (must be a direct child of `<details.chrome-menu>`
 * so `.chrome-menu[open] > .chrome-menu-panel` reveals it). Persistence runs in
 * a tiny inline script — no React island — so homepage / chrome TBT does not
 * pay for a client boundary just to write the locale cookie.
 */
export function localePersistScript(): string {
  // LOCALES is a fixed compile-time list; bake it into the script so the click
  // handler never imports the prefs client module.
  const allowed = JSON.stringify([...LOCALES]);
  const key = JSON.stringify(LOCALE_KEY);
  return `(function(){var k=${key};var ok=${allowed};document.addEventListener("click",function(e){var t=e.target;if(!t||!t.closest)return;var a=t.closest("a[data-locale]");if(!a)return;var c=a.getAttribute("data-locale");if(!c||ok.indexOf(c)<0)return;try{localStorage.setItem(k,c)}catch(x){}document.cookie=k+"="+c+"; Path=/; Max-Age=31536000; SameSite=Lax"+(location.protocol==="https:"?"; Secure":"");document.documentElement.lang=c},true)})();`;
}

export function LocalePersist({
  langLabel,
  children,
}: {
  langLabel: string;
  children: ReactNode;
}) {
  return (
    <>
      <div className="chrome-menu-panel langs" role="group" aria-label={langLabel}>
        {children}
      </div>
      <script dangerouslySetInnerHTML={{ __html: localePersistScript() }} />
    </>
  );
}
