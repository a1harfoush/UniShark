"use client"; // Needed for path checking and UserButton

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type KeyboardEvent } from "react";
import { useDashboard } from "@/lib/context/DashboardContext";

const navItems = [
  { name: "[DASHBOARD]", href: "/dashboard", key: "d" },
  { name: "[HISTORY]", href: "/history", key: "h" },
  { name: "[CALENDAR]", href: "/calendar", key: "c" },
  { name: "[ABSENCE]", href: "/absence", key: "a" },
  { name: "[SETTINGS]", href: "/settings", key: "s" },
];

export default function Header() {
  const router = useRouter();
  const menuButton = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { isScanning } = useDashboard();

  function navigate(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && isMobileMenuOpen) {
      setIsMobileMenuOpen(false);
      menuButton.current?.focus();
      return;
    }

    const target = event.target;
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      !(target instanceof HTMLElement) || target.closest('input, textarea, select, [contenteditable], [role="textbox"], [role="dialog"]')) return;

    const item = navItems.find((item) => item.key === event.key);
    if (item) {
      event.preventDefault();
      if (isMobileMenuOpen) menuButton.current?.focus();
      setIsMobileMenuOpen(false);
      router.push(item.href);
    }
  }

  return (
    <header onKeyDown={navigate} className="bg-background-secondary/50 border-b border-state-disabled/50 backdrop-blur-sm sticky top-0 z-50">
      <nav aria-label="Main navigation" className="container mx-auto flex items-center justify-between p-3 md:p-4">
        {/* Left Side: App Logo */}
        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="font-heading text-sm md:text-lg text-text-heading hover:text-accent-primary transition-colors duration-300">
            UNI SHARK
          </Link>
          {isScanning && (
            <span className="font-heading text-xs text-accent-primary animate-pulse hidden md:inline">
              {'>'} HUNTING...
            </span>
          )}
        </div>

        {/* Center: Navigation Links */}
        <div className="hidden lg:flex items-center gap-4 font-heading text-[10px] xl:text-xs">
          {navItems.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                aria-keyshortcuts={item.key.toUpperCase()}
                title={`Shortcut: ${item.key.toUpperCase()} (while focused in the header)`}
                className={`
                  ${isActive ? "text-accent-primary text-shadow-glow-primary" : "text-text-primary"}
                  hover:text-accent-primary hover:text-shadow-glow-primary transition-all duration-300
                `}
              >
                {item.name}
              </Link>
            );
          })}
        </div>

        {/* Mobile Menu Button */}
        <button
          ref={menuButton}
          type="button"
          aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation"
          className="lg:hidden min-h-11 min-w-11 flex items-center justify-center text-text-primary hover:text-accent-primary transition-colors duration-300"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* Right Side: User Button */}
        <div className="border border-state-disabled p-1">
          <UserButton 
            afterSignOutUrl="/" 
            appearance={{
              elements: {
                avatarBox: "w-8 h-8 md:w-10 md:h-10"
              }
            }}
          />
        </div>
      </nav>

      {/* Mobile Menu */}
        <div id="mobile-navigation" hidden={!isMobileMenuOpen} className="lg:hidden bg-background-secondary border-t border-state-disabled">
          <div className="container mx-auto p-4">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                aria-current={isActive ? "page" : undefined}
                aria-keyshortcuts={item.key.toUpperCase()}
                title={`Shortcut: ${item.key.toUpperCase()} (while focused in the header)`}
                  className={`
                    block py-2 font-heading text-sm
                    ${isActive ? "text-accent-primary" : "text-text-primary"}
                    hover:text-accent-primary transition-all duration-300
                  `}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name} <kbd className="ml-2 font-body text-xs text-text-secondary">{item.key.toUpperCase()}</kbd>
                </Link>
              );
            })}
          </div>
        </div>
    </header>
  );
}