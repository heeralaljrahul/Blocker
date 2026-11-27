import { footnoteOrder } from "@content/claims";

/** Numbered sources for every footnoted claim on the page. */
export function Sources() {
  return (
    <section id="sources" aria-labelledby="sources-heading" className="pb-16">
      <div className="container-page max-w-3xl">
        <h2 id="sources-heading" className="font-display text-2xl">
          Sources
        </h2>
        <ol className="mt-4 space-y-4 text-sm leading-relaxed text-moss">
          {footnoteOrder.map((c, i) => (
            <li key={c.id} id={`source-${c.id}`} className="flex gap-3">
              <span className="font-semibold text-forest">{i + 1}.</span>
              <span>
                {c.source.authors} ({c.source.year}). <cite>{c.source.title}</cite>. {c.source.publication}.{" "}
                <a href={c.source.url} rel="noopener" className="break-all font-medium text-forest underline underline-offset-2">
                  {c.source.url}
                </a>
                {c.caveat ? <span className="mt-1 block italic">{c.caveat}</span> : null}{" "}
                <a href={`#ref-${c.id}`} className="font-medium text-forest underline underline-offset-2">
                  Back<span className="sr-only"> to claim {i + 1}</span>
                </a>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
