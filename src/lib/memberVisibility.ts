export interface MemberVisibilityCandidate {
  uid?: string;
  displayName?: string;
  mpesaName?: string;
  email?: string;
  role?: string;
  status?: string;
  memberCode?: string;
  excludeFromGroupCounts?: boolean;
}

export const EXCLUDED_DUPLICATE_MEMBER_REASON =
  'Excluded from group counts, payments, attendance, and meeting reminders (Secretary alias account).';

export const EXCLUDED_ADMIN_DUPLICATE_REASON =
  'Excluded from member lists, counts, payments, attendance, and meetings (Admin shares the Treasurer identity).';

const NON_EXCLUDED_OFFICER_ROLES = new Set([
  'secretary',
  'treasurer',
  'assistant_treasurer',
  'chairperson',
]);

/**
 * Returns a human-readable explanation when an account is intentionally excluded
 * from group member lists, counts, payments, meetings, and reminders.
 */
export function getExcludedMemberReason(candidate?: MemberVisibilityCandidate | null): string {
  if (!candidate) return '';
  const role = String(candidate.role || '').trim().toLowerCase();
  if (role === 'admin') {
    return EXCLUDED_ADMIN_DUPLICATE_REASON;
  }
  if (isExcludedDuplicateMemberAccount(candidate)) {
    return EXCLUDED_DUPLICATE_MEMBER_REASON;
  }
  return '';
}

/**
 * Identifies duplicate / system-generated alias accounts:
 * 1. The `admin` role account (which shares the Treasurer's identity and must never
 *    appear twice as a separate group member in lists, payments, or meetings).
 * 2. The web-admin-generated `zachotieno9 member` account belonging to the Secretary.
 * 3. Any account explicitly flagged with `excludeFromGroupCounts: true`.
 *
 * These accounts keep full login, RBAC permissions, and personal dashboard access,
 * but are excluded from:
 * - Member counts and directories
 * - Paid / unpaid contribution trackers and reminders
 * - Meeting attendance, quorum, absent rosters, and minutes roll calls
 * - Meeting notices, 9:00 PM links, 9:10 PM bells, and SMS dispatches
 * - Disbursement batch allocations, loan scoring, and Backup Treasurer candidate lists
 *
 * Operational officer roles (`secretary`, `treasurer`, `assistant_treasurer`, `chairperson`)
 * remain active and counted once.
 */
export function isExcludedDuplicateMemberAccount(
  candidate?: MemberVisibilityCandidate | null
): boolean {
  if (!candidate) return false;
  if (candidate.excludeFromGroupCounts === true) return true;

  const role = String(candidate.role || '').trim().toLowerCase();
  if (role === 'admin') return true;
  if (NON_EXCLUDED_OFFICER_ROLES.has(role)) return false;

  const rawName = String(candidate.displayName || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  const compactName = rawName.replace(/[^a-z0-9]/g, '');

  const rawMpesaName = String(candidate.mpesaName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  const rawEmail = String(candidate.email || '').trim().toLowerCase();

  if (
    compactName === 'zachotieno9' ||
    compactName === 'zachotieno9member' ||
    rawName.startsWith('zachotieno9 ') ||
    /^zachotieno9(?:\s*[-_.]?\s*member|\s*\(\s*member\s*\))?$/i.test(rawName)
  ) {
    return true;
  }

  if (rawMpesaName === 'zachotieno9' || rawMpesaName === 'zachotieno9member') {
    return true;
  }

  if (/^zachotieno9(?:[+.@]|$)/i.test(rawEmail)) {
    return true;
  }

  return false;
}

/**
 * Returns true only for approved group members that should be counted in payments,
 * meeting attendance, reminders, SMS dispatch, disbursements, and group statistics.
 */
export function isCountedApprovedMember(
  candidate?: MemberVisibilityCandidate | null
): boolean {
  if (!candidate) return false;
  return candidate.status === 'approved' && !isExcludedDuplicateMemberAccount(candidate);
}

/**
 * Filters a member/directory list to approved, counted group members only
 * (excluding duplicate/system alias accounts such as `zachotieno9 member`).
 */
export function filterCountedApprovedMembers<T extends MemberVisibilityCandidate>(
  members: T[] | null | undefined
): T[] {
  if (!Array.isArray(members)) return [];
  return members.filter((m) => isCountedApprovedMember(m));
}
