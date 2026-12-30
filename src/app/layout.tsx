import "./globals.css";
import localFont from "next/font/local";
import { AppShell } from "@/components/layout/AppShell";

// Kept in the project (latin only): fetching them from Google while building made a deploy fail.
const sans = localFont({ src: "./fonts/geist.woff2", variable: "--font-sans", display: "swap", weight: "100 900" });
const display = localFont({ src: "./fonts/bricolage-grotesque.woff2", variable: "--font-display", display: "swap", weight: "200 800" });
const mono = localFont({ src: "./fonts/geist-mono.woff2", variable: "--font-mono", display: "swap", weight: "100 900" });

const fontVars = `${sans.variable} ${display.variable} ${mono.variable}`;

// Restore the color mode and motion preference before first paint so nothing flashes, and keep
// «Como el sistema» following the OS while the app is open.
const appearanceBootstrap = `(function(){try{var d=document.documentElement,s=localStorage,q=matchMedia("(prefers-color-scheme: dark)"),m=s.getItem("dss-mode")||"light";if(m==="system"){m=q.matches?"dark":"light"}d.setAttribute("data-mode",m);d.setAttribute("data-motion",s.getItem("dss-motion")||"full");q.addEventListener("change",function(e){if(s.getItem("dss-mode")==="system")d.setAttribute("data-mode",e.matches?"dark":"light")})}catch(e){}})();`;

export const metadata = {
  title: { default: "bria.", template: "%s · bria." },
  description: "Ventas, inventario y pronóstico de demanda para tu tienda.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-mode="light" data-motion="full" className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: appearanceBootstrap }} />
      </head>
      {/* Browser extensions add attributes to <body> before React loads (e.g. location="…"): not a real mismatch. */}
      <body suppressHydrationWarning>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
