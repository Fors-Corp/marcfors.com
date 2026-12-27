import { linkLabel } from "@/lib/labels";
import { SHOT_WIDTHS, shotPath, shotSize } from "@/data/caseStudies";

/**
 * The product screenshot at the top of a case study. Files are exported in the
 * widths the layout needs, so there is nothing for an image service to resize.
 * It is near the top of the page and can be the largest paint, so it loads
 * eagerly and at high priority.
 */
export function CaseShot({
  slug,
  project,
  caption,
  altTemplate,
}: {
  slug: string;
  project: string;
  caption: string;
  altTemplate: string;
}) {
  const { width, height } = shotSize(slug);
  return (
    <figure className="case-shot">
      {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static WebP with its own srcset */}
      <img
        src={shotPath(slug, SHOT_WIDTHS[0])}
        srcSet={SHOT_WIDTHS.map((w) => `${shotPath(slug, w)} ${w}w`).join(", ")}
        sizes="(max-width: 1100px) calc(100vw - 48px), 860px"
        alt={linkLabel(altTemplate, project)}
        width={width}
        height={height}
        fetchPriority="high"
        decoding="async"
      />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
