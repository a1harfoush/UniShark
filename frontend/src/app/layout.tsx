import type { Metadata } from "next";
import { Fira_Code, Press_Start_2P, Share_Tech_Mono, VT323 } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { initializeErrorTracker } from "@/lib/error-tracker";
import ScanlineOverlay from "@/components/ScanlineOverlay";
import AuthStorageCleanup from "@/components/auth/AuthStorageCleanup";

initializeErrorTracker();

const heading = Press_Start_2P({ subsets: ["latin"], weight: "400", variable: "--font-press-start", display: "swap", preload: false });
const body = Fira_Code({ subsets: ["latin"], variable: "--font-fira-code", display: "swap", preload: false });
const pixel = VT323({ subsets: ["latin"], weight: "400", variable: "--font-vt323", display: "swap" });
const terminal = Share_Tech_Mono({ subsets: ["latin"], weight: "400", variable: "--font-share-tech", display: "swap" });

export const metadata: Metadata = {
  title: "UniShark - DULMS Academic Monitoring System",
  description: "Automated university portal monitoring for deadlines, absences, grades, registration changes, and useful alerts.",
  openGraph: {
    title: "UniShark - DULMS Academic Monitoring System",
    description: "Monitor academic portal changes and turn them into clear dashboard signals and alerts.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  if (!publishableKey) {
    throw new Error('Missing Clerk Publishable Key');
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      appearance={{
        layout: {
          termsPageUrl: "/terms",
        },
        variables: {
          colorPrimary: "#89DDFF", // Accent for buttons and highlights
          colorBackground: "#1A1A1D",
          colorText: "#C3E88D",
          colorInputBackground: "#252528",
          colorInputText: "#C3E88D",
          colorTextOnPrimaryBackground: "#1A1A1D", // Text on primary buttons
          colorTextSecondary: "#9CA3AF", // Secondary text
          colorNeutral: "#4A4A4D", // Neutral elements
          colorDanger: "#FF6B6B", // Error states
          colorSuccess: "#51CF66", // Success states
          colorWarning: "#FFD93D", // Warning states
          borderRadius: '0.125rem', // Sharper corners for cyber theme
          fontFamily: 'var(--font-fira-code), monospace',
        },
        elements: {
          card: {
            backgroundColor: 'rgba(37, 37, 40, 0.95)',
            border: '1px solid #4A4A4D',
            boxShadow: '0 0 20px rgba(137, 221, 255, 0.1)',
            backdropFilter: 'blur(10px)',
          },
          headerTitle: {
            color: '#89DDFF',
            fontFamily: 'var(--font-fira-code), monospace',
            fontWeight: '700',
            fontSize: '1.5rem',
          },
          headerSubtitle: {
            color: '#C3E88D',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
          },
          formButtonPrimary: {
            backgroundColor: '#89DDFF',
            color: '#1A1A1D',
            border: '1px solid #89DDFF',
            fontFamily: 'var(--font-fira-code), monospace',
            fontWeight: '600',
            textTransform: 'uppercase',
            fontSize: '1rem',
            '&:hover': { 
              backgroundColor: '#FFFFFF',
              boxShadow: '0 0 10px rgba(137, 221, 255, 0.5)',
            },
          },
          formButtonSecondary: {
            backgroundColor: '#252528',
            color: '#C3E88D',
            border: '1px solid #4A4A4D',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
            '&:hover': {
              backgroundColor: '#4A4A4D',
              borderColor: '#89DDFF',
            },
          },
          socialButtonsBlockButton: {
            backgroundColor: '#4A4A4D',
            color: '#FFFFFF',
            border: '2px solid #89DDFF',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
            fontWeight: '600',
            '&:hover': {
              backgroundColor: '#89DDFF',
              borderColor: '#FFFFFF',
              color: '#1A1A1D',
              boxShadow: '0 0 10px rgba(137, 221, 255, 0.5)',
            },
          },
          formFieldInput: {
            backgroundColor: '#252528',
            border: '1px solid #4A4A4D',
            color: '#C3E88D',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
            '&:focus': {
              borderColor: '#89DDFF',
              boxShadow: '0 0 5px rgba(137, 221, 255, 0.3)',
            },
          },
          formFieldLabel: {
            color: '#C3E88D',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '0.9rem',
          },
          identityPreviewText: {
            color: '#FFFFFF',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
          },
          identityPreviewEditButton: {
            color: '#89DDFF',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
          },
          userButtonPopoverCard: {
            backgroundColor: 'rgba(37, 37, 40, 0.98)',
            border: '1px solid #4A4A4D',
          },
          userButtonPopoverActionButton: {
            color: '#FFFFFF',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
            '&:hover': {
              backgroundColor: '#4A4A4D',
              color: '#89DDFF',
            },
          },
          footerActionText: {
            color: '#C3E88D',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
          },
          footerActionLink: {
            color: '#89DDFF',
            fontFamily: 'var(--font-fira-code), monospace',
            fontSize: '1rem',
            textDecoration: 'underline',
            '&:hover': {
              color: '#FFFFFF',
            },
          },
          footer: {
            '& > div': {
              backgroundColor: 'transparent',
            },
          },
          modalContent: {
            backgroundColor: 'rgba(37, 37, 40, 0.98)',
          },
          modalCloseButton: {
            color: '#89DDFF',
          },
        },
      }}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
    >
      <html lang="en" className={`${heading.variable} ${body.variable} ${pixel.variable} ${terminal.variable}`}>
        <body className="bg-background-primary text-text-primary font-body">
          {/* Permanent scanline overlay for Terminal Glow aesthetic */}
          <ScanlineOverlay />
          <AuthStorageCleanup />
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
