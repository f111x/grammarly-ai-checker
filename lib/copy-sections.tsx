import type { ReactNode } from "react";
import { Section, Faq, Cards, inline } from "@/components/Layout";

export type CopyItem = { title?: string; body?: string };
export type CopyTableRow = string[] | { cells?: string[] };
/** A copy table: either `{head, rows}` or the plan's `{columns, rows:[{cells}]}` with its own `lastCheckedAt`. */
export type CopyTable = {
  caption?: string;
  head?: string[];
  columns?: string[];
  rows?: CopyTableRow[];
  lastCheckedAt?: string;
};
export type CopyImage = { src?: string; alt?: string; caption?: string };
export type CopySectionData = {
  id: string;
  title?: string;
  subtitle?: string;
  body?: string;
  items?: CopyItem[];
  steps?: CopyItem[];
  table?: CopyTable;
  image?: CopyImage;
};

/** Normalises either table shape into a head row plus string rows. */
function tableCells(table: CopyTable): { head: string[]; rows: string[][] } {
  const head = table.head ?? table.columns ?? [];
  const rows = (table.rows ?? []).map((row) => (Array.isArray(row) ? row : row.cells ?? []));
  return { head, rows };
}

/** A string of copy is prose (one paragraph per blank-line block), its markdown links live. */
export function prose(text?: string): ReactNode {
  if (!text) return null;
  return (
    <>
      {String(text)
        .split(/\n{2,}/)
        .filter((part) => part.trim())
        .map((part, index) => (
          <p key={index}>{inline(part)}</p>
        ))}
    </>
  );
}

function CopyTableBlock({ table }: { table: CopyTable }) {
  const { head, rows } = tableCells(table);
  if (!head.length && !rows.length) return null;
  return (
    <div className="ss-scroll">
      <table>
        {table.caption ? <caption>{inline(table.caption)}</caption> : null}
        {head.length ? (
          <thead>
            <tr>{head.map((cell, i) => <th key={i}>{inline(cell)}</th>)}</tr>
          </thead>
        ) : null}
        {rows.length ? (
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>{row.map((cell, c) => <td key={c}>{inline(cell)}</td>)}</tr>
            ))}
          </tbody>
        ) : null}
      </table>
      {table.lastCheckedAt ? (
        <p className="ss-table-note">
          <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>
        </p>
      ) : null}
    </div>
  );
}

/** One approved copy section, rendered in the site's system: heading, prose, cards, steps, table or FAQ. */
export function CopySection({ section, faq }: { section: CopySectionData; faq?: readonly { question: string; answer: string }[] }) {
  if (section.id === "faq") {
    const items = (faq ?? []).map((entry, index) => ({ key: `${section.id}-${index}`, question: inline(entry.question), answer: inline(entry.answer) }));
    return (
      <Section key={section.id} id={section.id} title={section.title} lead={section.subtitle ? inline(section.subtitle) : undefined}>
        <Faq items={items} />
      </Section>
    );
  }
  return (
    <Section key={section.id} id={section.id} title={section.title} lead={section.subtitle ? inline(section.subtitle) : undefined}>
      {prose(section.body)}
      {section.items?.length ? (
        <Cards>
          {section.items.map((item, index) => (
            <div key={index} className="ss-card">
              {item.title ? <h3>{inline(item.title)}</h3> : null}
              {item.body ? <p>{inline(item.body)}</p> : null}
            </div>
          ))}
        </Cards>
      ) : null}
      {section.steps?.length ? (
        <ol className="ss-steps">
          {section.steps.map((step, index) => (
            <li key={index}>
              {step.title ? <h3>{inline(step.title)}</h3> : null}
              {step.body ? <p>{inline(step.body)}</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
      {section.table ? <CopyTableBlock table={section.table} /> : null}
    </Section>
  );
}

/** The page's sections, in the approved order, each as CopySection. */
export function CopySections({ sections, faq }: { sections: readonly CopySectionData[]; faq?: readonly { question: string; answer: string }[] }) {
  return <>{sections.map((section) => <CopySection key={section.id} section={section} faq={faq} />)}</>;
}
