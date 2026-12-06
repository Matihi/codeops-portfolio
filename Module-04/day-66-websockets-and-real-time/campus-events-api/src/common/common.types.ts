export const Roles = ['admin', 'organizer', 'student'] as const;
export type Role = (typeof Roles)[number];
