
import type { Metadata } from "next";
import { Mona_Sans } from "next/font/google";
import { Toaster } from "sonner";

import "./globals.css";

const monaSans = Mona_Sans({
  variable: "--font-mona-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CrackIt — Practice with purpose",
    template: "%s | CrackIt",
  },
  description:
    "Prepare for your next opportunity with realistic AI-powered mock interviews, personalized feedback, and focused practice.",
  applicationName: "CrackIt",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${monaSans.variable} font-sans antialiased`}
      >
        {children}

        <Toaster
          theme="light"
          position="bottom-right"
          closeButton
          toastOptions={{
            style: {
              background: "var(--card)",
              color: "var(--foreground)",
              border: "1px solid var(--border)",
              borderRadius: "12px",
            },
          }}
        />
      </body>
    </html>
  );
}
