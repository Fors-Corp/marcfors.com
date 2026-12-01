/** Two current roles, office first. They stay separate elements — no middle dot between them. */
export function RoleLine({ roles }: { roles: readonly [string, string] }) {
  return (
    <p className="role">
      <span className="role-office">{roles[0]}</span>
      <span className="role-engineer">{roles[1]}</span>
    </p>
  );
}

/** Single string for alt text and metadata. A comma, not a blended title. */
export function roleLabel(roles: readonly [string, string]): string {
  return `${roles[0]}, ${roles[1]}`;
}
