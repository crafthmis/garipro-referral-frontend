/** True when the list holds the permission (`resource.action`). */
export const holdsPermission = (permissions: readonly string[], permission: string): boolean =>
  permissions.includes(permission);

/** True when the list holds at least one of the permissions; an empty request is never satisfied. */
export const holdsAnyPermission = (permissions: readonly string[], wanted: readonly string[]): boolean =>
  wanted.some((permission) => permissions.includes(permission));
