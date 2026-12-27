// The shared header and footer every page renders. All words come from
// lib/ui-strings by key; the look comes from the site's tokens in globals.css.

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor, type UiStrings } from "@/lib/ui-strings";

type NavEntry = { label: string; href: string };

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

/** The logo the config paints; the drawn check mark stands in only when the
 * config carries no logo of its own. */
function brandImage(logo: string | null | undefined) {
  if (!logo) return null;
  return <img className="brand-logo" src={logo} alt="" width={30} height={30} />;
}

export function SiteHeader({ config }: { config: SiteConfig }) {
  // The chrome is a client component: it takes its words from lib/ui-strings
  // itself, because the strings object carries functions that cannot cross
  // from a server component into a client one.
  const strings = uiStringsFor("en");
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const brand = config.brandName ?? strings.chrome.brand;
  const logo = brandImage(config.brandLogo);
  const nav: NavEntry[] = config.nav ?? [];
  const navGroups: { label: string; items: NavEntry[] }[] =
    config.navGroups ?? [];
  const headerActions: NavEntry[] = config.navMore ?? [];
  const footerHintText = footerHint(strings);

  const navRow = (
    <>
      {nav.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="nav-link"
          aria-current={currentPath(pathname, item.href)}
        >
          {item.label}
        </Link>
      ))}
      {navGroups.map((group) => (
        <span key={group.label} className="nav-group">
          <span className="nav-group-label">{group.label}</span>
          <span className="nav-group-items">
            {group.items.map((item) => (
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
      {headerActions.map((item) => (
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
        <Link href="/" className="brand" aria-label={`${brand} — home`}>
          {logo ?? brandMark}
          <span className="brand-name">{brand}</span>
        </Link>

        <nav className="site-nav" aria-label={strings.chrome.nav}>
          {navRow}
        </nav>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">
            {open ? strings.chrome.menuClose : strings.chrome.menuOpen}
          </span>
          <span className="menu-bars" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <nav id="site-menu" className="site-menu" aria-label={strings.chrome.nav}>
          <div className="site-menu-inner">
            {nav.map((item) => (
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
            {navGroups.map((group) =>
              group.items.map((item) => (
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
            {headerActions.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="site-menu-link"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <p className="site-menu-brand">{footerHintText}</p>
          </div>
        </nav>
      )}
    </header>
  );
}

function footerHint(strings: UiStrings): string {
  return strings.tool.readyLabel;
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const strings = uiStringsFor("en");
  const logo = brandImage(config.brandLogo);
  const groups = config.footerGroups ?? [];
  const tagline = strings.chrome.footerTagline;
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-container site-footer-grid">
        <div className="site-footer-brand">
          <span className="brand">{logo ?? brandMark}</span>
          <span className="brand-name">{config.brandName ?? strings.chrome.brand}</span>
          <p className="site-footer-tagline">{tagline}</p>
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
        {config.footerNote ? <p>{config.footerNote}</p> : null}
        <p>{strings.chrome.copyright.split("{year}").join(String(year))}</p>
      </div>
    </footer>
  );
}
