import type { Claim } from "@content/claims";
import { footnoteNumber } from "@content/claims";

/** Superscript link to the claim's entry in the Sources list. */
export function Footnote({ claim }: { claim: Claim }) {
  const n = footnoteNumber(claim);
  return (
    <sup className="ml-0.5 align-super text-[0.7em] font-semibold">
      <a href={`#source-${claim.id}`} id={`ref-${claim.id}`} aria-label={`Source ${n}`} className="text-coral-ink underline underline-offset-2">
        [{n}]
      </a>
    </sup>
  );
}
