// Who sees what. Eckho works as Administrator (or Developer); the client's team is invited as Editor.
// Editors get a simpler Studio: agency setup is hidden and fields that can break checkout or tracking are locked.
// Locked ≠ secret: editors still see the values, they just can't change them.

const AGENCY_ROLES = new Set(['administrator', 'developer']);

export const isAgency = (user) => Boolean(user?.roles?.some((role) => AGENCY_ROLES.has(role.name)));

/** Use as a field's `readOnly`: locked for everyone except the agency. */
export const agencyOnly = ({ currentUser }) => !isAgency(currentUser);

export const LOCKED_NOTE = 'Locked: ask Eckho to change this.';
