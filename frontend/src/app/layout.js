import "./globals.css";
import { AuthProvider } from "@/context/authprovider";
import { ToastProvider } from "@/context/toastprovider";

export const metadata = {
  title: "Campaign Salesforce | Email Warm-up & Campaign Platform",
  description: "Manage email accounts, warm-up health, leads, templates, and scheduled campaigns.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-gray-50 text-gray-900">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
