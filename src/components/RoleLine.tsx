/** Split "Fors Corp office · engineering role" without dropping the separator from the text. */
export function splitRole(text: string): { lead: string; tail: string } {
  const [lead, ...rest] = text.split(" · ");
  return { lead: lead ?? text, tail: rest.join(" · ") };
}

/**
 * Public title on two lines: the Fors Corp office, then Artificial Intelligence engineer.
 * The line break is presentational; the text is still the headline string.
 */
export function RoleLine({ headline }: { headline: string }) {
  const { lead, tail } = splitRole(headline);
  return (
    <p className="role">
      {lead}
      {tail ? (
        <>
          {" · "}
          <br />
          {tail}
        </>
      ) : null}
    </p>
  );
}
