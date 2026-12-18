import { Suspense } from "react";
import "./globals.css";
import { AppProviders } from "@/context/appproviders";

export const metadata = {
  title: "Campaign Salesforce | Email Warm-up & Campaign Platform",
  description: "Manage email accounts, warm-up health, leads, templates, and scheduled campaigns.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#e8eaef] bg-app-canvas text-slate-800 transition-colors duration-300">
        <Suspense fallback={null}>
          <AppProviders>{children}</AppProviders>
        </Suspense>
      </body>
    </html>
  );
}
