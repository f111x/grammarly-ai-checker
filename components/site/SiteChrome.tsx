// The shared header and footer every page renders. All words come from
// lib/ui-strings by key; the look comes from the site's tokens in globals.css.

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";

type NavItem = { label: string; href: string };
type GroupItem = { label: string; href: string };

/** The chrome-only slice of the site config, read defensively so a field the
 * config gains or drops can never break the header. */
type ChromeConfig = {
  brandName?: string;
  nav?: NavItem[];
  navGroups?: Record<string, GroupItem[]>;
  navMore?: GroupItem[];
  headerActions?: { label: string; href: string; primary?: boolean }[];
  footerGroups?: { title: string; links: { label: string; href: string }[] }[];
  footerNote?: string;
  footerLegalLinks?: { label: string; href: string }[];
  footerPoweredBy?: { label: string; href: string } | null;
  footerCopyright?: string;
  description?: string;
  signIn?: { enabled?: boolean };
};

const brandMark = (
  <svg
    className="brand-mark"
    width="30"
    height="30"
    viewBox="0 0 30 30"
    aria-hidden="true"
    focusable="false"
  >
    <rect x="3" y="3" width="24" height="24" rx="7" fill="var(--accent)" />
    <path
      d="M9.5 15.6l3.6 3.4 7.4-8"
      fill="none"
      stroke="var(--on-accent)"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function SkipLink({ label }: { label: string }) {
  return (
    <a className="skip-link" href="#checker-tool">
      {label}
    </a>
  );
}

function currentPath(pathname: string, href: string): "page" | undefined {
  const target = href.replace(/\/$/, "") || "/";
  const here = pathname.replace(/\/$/, "") || "/";
  return here === target ? "page" : undefined;
}

export function SiteHeader({
  config,
  strings,
}: {
  config: SiteConfig;
  strings: UiStrings;
}) {
  const c = config as unknown as ChromeConfig;
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const links = c.nav ?? [];
  const groups = Object.entries(c.navGroups ?? {});
  const more = c.navMore ?? [];
  const actions = c.headerActions ?? [];
  const signEnabled = c.signIn?.enabled === true;

  const navRow = (
    <>
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="nav-link"
          aria-current={currentPath(pathname, item.href)}
        >
          {item.label}
        </Link>
      ))}
      {groups.map(([label, items]) => (
        <span key={label} className="nav-group">
          <span className="nav-group-label">{label}</span>
          <span className="nav-group-items">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="nav-link"
                aria-current={currentPath(pathname, item.href)}
              >
                {item.label}
              </Link>
            ))}
          </span>
        </span>
      ))}
      {more.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="nav-link"
          aria-current={currentPath(pathname, item.href)}
        >
          {item.label}
        </Link>
      ))}
    </>
  );

  return (
    <header className="site-header">
      <div className="site-container site-header-row">
        <Link href="/" className="brand" aria-label={`${c.brandName ?? strings.chrome.brand} — home`}>
          {brandMark}
          <span className="brand-name">{c.brandName ?? strings.chrome.brand}</span>
        </Link>

        <nav className="site-nav" aria-label={strings.chrome.nav}>
          {navRow}
        </nav>

        <div className="site-header-actions">
          {signEnabled && (
            <Link href="/api/auth/google/start" className="ss-secondary header-signin">
              {strings.chrome.signIn}
            </Link>
          )}
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className={action.primary ? "ss-primary" : "ss-secondary"}
            >
              {action.label}
            </Link>
          ))}
          <button
            type="button"
            className="menu-toggle"
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? strings.chrome.menuClose : strings.chrome.menuOpen}</span>
            <span className="menu-bars" aria-hidden="true" />
          </button>
        </div>
      </div>

      {open && (
        <nav id="site-menu" className="site-menu" aria-label={strings.chrome.nav}>
          <div className="site-menu-inner">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="site-menu-link"
                aria-current={currentPath(pathname, item.href)}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            {groups.map(([label, items]) =>
              items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="site-menu-link"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              )),
            )}
            {more.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="site-menu-link"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <p className="site-menu-brand">{label_footerHint(strings)}</p>
          </div>
        </nav>
      )}
    </header>
  );
}

function label_footerHint(strings: UiStrings): string {
  return strings.tool.readyLabel;
}

export function SiteFooter({
  config,
  strings,
}: {
  config: SiteConfig;
  strings: UiStrings;
}) {
  const c = config as unknown as ChromeConfig;
  const groups = c.footerGroups ?? [];
  const legal = c.footerLegalLinks ?? [];
  const poweredBy = c.footerPoweredBy ?? null;
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-container site-footer-grid">
        <div className="site-footer-brand">
          <span className="brand">{brandMark}</span>
          <span className="brand-name">{c.brandName ?? strings.chrome.brand}</span>
          <p className="site-footer-tagline">{strings.chrome.footerTagline}</p>
        </div>
        {groups.map((group) => (
          <nav key={group.title} className="site-footer-col" aria-label={group.title}>
            <h3 className="site-footer-title">{group.title}</h3>
            <ul className="site-footer-list">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="site-footer-link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="site-container site-footer-smallprint">
        <p>{c.footerNote}</p>
        <p className="site-footer-legal">
          {legal.map((link, index) => (
            <span key={link.href}>
              {index > 0 && <span className="legal-sep"> · </span>}
              <Link href={link.href} className="site-footer-link">
                {link.label}
              </Link>
            </span>
          ))}
        </p>
        <p>
          {(c.footerCopyright ?? strings.chrome.copyright)
            .split("{year}")
            .join(String(year))}
        </p>
        {poweredBy && (
          <p>
            <a href={poweredBy.href} className="site-footer-link">
              {poweredBy.label}
            </a>
          </p>
        )}
      </div>
    </footer>
  );
}
