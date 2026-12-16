// A policy page: its sections as a readable document, each section's terms as
// a definition list, ending back at the checker. The four legal pages share
// this shell and differ only by their approved copy (content/privacy|terms|
// cookies|refund), so no legal page is a template of another.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section } from "@/components/Layout";
import { prose } from "@/lib/copy-sections";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "@/components/native/registry";

export default function LegalShell({ route, content, config }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const sections = content.sections ?? [];
  return (
    <div className="site-page">
      <SiteHeader config={config} strings={strings} />

      <main id="main" className="site-main">
        <section className="site-container legal-hero">
          <h1 className="legal-h1">{content.h1}</h1>
          {content.heroText ? <div className="legal-lead">{prose(content.heroText)}</div> : null}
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

      <SiteFooter config={config} strings={strings} />
    </div>
  );
}
