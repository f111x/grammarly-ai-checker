// The pricing page: the approved plans, the comparison table and the billing FAQ.
// Free-first launch: no checkout control is rendered. The free plan links to the
// checker; the paid tiers say "Coming soon" until the owner connects payments.
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { Section, Plans, PlanCard } from "@/components/Layout";
import { CopySections, prose } from "@/lib/copy-sections";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** Split an approved plan item's body into its leading price and the rest. */
function priceOf(body: string): { price: string; terms: string } {
  const end = body.indexOf(". ");
  if (end === -1) return { price: body, terms: "" };
  return { price: body.slice(0, end), terms: body.slice(end + 2) };
}

export default function PricingPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const sections = content.sections ?? [];
  const plansSection = sections.find((section) => section.id === "plans");
  const restSections = sections.filter((section) => section.id !== "plans");

  // The approved copy lists the plans as items. Free-first: only the free plan
  // is an action (to the checker); the paid tiers stay as "Coming soon".
  const items = plansSection?.items ?? [];

  return (
    <div className="site-page">
      <SiteHeader config={config} />

      <main id="main" className="site-main">
        <section className="site-container pricing-hero">
          <h1 className="pricing-h1">{content.h1}</h1>
          {content.heroText ? <div className="pricing-lead">{prose(content.heroText)}</div> : null}
        </section>

        <Section id="plans" title={plansSection?.title} lead={plansSection?.body}>
          <Plans periods={{ month: "Monthly", year: "Yearly" }}>
            {items.map((item, index) => {
              // The free plan is the first approved item; the rest are paid tiers.
              const isFree = index === 0;
              const billing = index === 2 || index === 4 ? "year" : index === 0 ? undefined : "month";
              return (
                <PlanCard
                  key={item.title}
                  name={item.title}
                  price={priceOf(item.body).price}
                  terms={priceOf(item.body).terms}
                  billing={billing}
                  featured={index === 1}
                  action={
                    isFree ? (
                      <a href="/" className="ss-primary">
                        {strings.pricing.runFree}
                      </a>
                    ) : (
                      <span className="ss-plan-coming">{strings.pricing.comingSoon}</span>
                    )
                  }
                />
              );
            })}
          </Plans>
        </Section>

        <CopySections sections={restSections} faq={content.faq} />
      </main>

      <SiteFooter config={config} />
    </div>
  );
}
