// The contact page: the site's approved copy with the contact form the plan
// requires (owner-accounts.md: a <form data-shipsite-contact> with a name, an
// email and a message, posting to the site's own POST /api/_site/contact,
// rate-limited per visitor and kept in the D1 bound as DB). The form posts a
// plain urlencoded body, so it works without a line of client script.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";
import { prose } from "@/lib/copy-sections";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

export default function ContactPage({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const sections = content.sections ?? [];
  const sendLabel = content.ctas?.[0]?.label || "Send message";
  return (
    <div className="site-page">
      <SiteHeader config={config} />

      <main id="main" className="site-main">
        <section className="site-container legal-hero">
          <h1 className="legal-h1">{content.h1}</h1>
          {content.heroText ? <div className="legal-lead">{prose(content.heroText)}</div> : null}

          <form data-shipsite-contact className="contact-form" action="/api/_site/contact" method="post">
            <label className="contact-field">
              <span>Name</span>
              <input type="text" name="name" autoComplete="name" />
            </label>
            <label className="contact-field">
              <span>Email</span>
              <input type="email" name="email" autoComplete="email" required />
            </label>
            <label className="contact-field">
              <span>Message</span>
              <textarea name="message" rows={5} required />
            </label>
            <button type="submit" className="ss-primary">{sendLabel}</button>
          </form>
        </section>

        <div className="legal-doc">
          {sections.map((section) => (
            <Section
              key={section.id}
              id={section.id}
              title={section.title}
              lead={section.body}
              className="legal-section"
            >
              {section.items?.length ? (
                <dl className="legal-items">
                  {section.items.map((item, index) => (
                    <div key={index} className="legal-item">
                      <dt>{item.title}</dt>
                      <dd>{prose(item.body)}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}
            </Section>
          ))}
        </div>

        <div className="site-container site-closing">
          <div className="site-closing-actions">
            <a href="/" className="ss-primary">
              {strings.legal.backToChecker}
            </a>
          </div>
        </div>
      </main>

      <SiteFooter config={config} />
    </div>
  );
}
