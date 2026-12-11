import type { CloudUser, Entitlements } from "@/types";

// This build grants Pro unconditionally.
const PRO: Entitlements = {
  active: true,
  browserAutomation: true,
  crossOsFingerprints: true,
  cloudBackup: true,
  teamCollaboration: false,
  cookieBot: true,
  remoteInteractive: true,
  remoteControl: true,
  scheduledAutomation: true,
  agent: true,
  profileLimit: 1_000_000,
  requestsPerHour: 1_000_000,
  remoteBrowserHours: 1_000_000,
};

/** The user's effective entitlements: always the Pro set in this build. */
export function getEntitlements(
  _user: CloudUser | null | undefined,
): Entitlements {
  return PRO;
}

/**
 * The plan this account is served under. A team member's own `plan` is
 * `"free"` (the owner pays) while the backend resolves `effectivePlan` to the
 * owner's tier. The login response and an older backend omit the key, and then
 * the row's own plan is the only answer there is. Every "what plan is this?"
 * label or gate goes through here; billing surfaces keep reading `plan`,
 * because a seat has no subscription of its own.
 */
export function effectivePlanOf(user: CloudUser | null | undefined): string {
  return user?.effectivePlan ?? user?.plan ?? "free";
}

/**
 * Whether this user may enrol profiles in Cookie Bot. Every gate in the UI
 * goes through here so a plan change is one edit, and so the Pro badge and the
 * control it guards can never disagree.
 */
/** Recipes on a schedule: Solo, Pro, Team and Enterprise. */
export function canUseScheduledAutomation(
  user: CloudUser | null | undefined,
): boolean {
  const entitlements = getEntitlements(user);
  return entitlements.active && entitlements.scheduledAutomation;
}

/**
 * Whether the account has the agent rollout flag. Any plan, including free;
 * signed out is never.
 */
export function hasAgentAccess(user: CloudUser | null | undefined): boolean {
  if (!user) return false;
  return getEntitlements(user).agent;
}

/** Agent webhooks and result subscriptions: a rollout flag on top of the agent. */
export function hasAgentIntegrations(
  user: CloudUser | null | undefined,
): boolean {
  if (!user) return false;
  const entitlements = getEntitlements(user);
  return entitlements.agent && entitlements.agentIntegrations === true;
}

export function canUseCookieBot(user: CloudUser | null | undefined): boolean {
  const entitlements = getEntitlements(user);
  return entitlements.active && entitlements.cookieBot;
}

/**
 * Whether this user may drive this desktop from donutbrowser.com.
 *
 * The bridge itself does not read this, the server decides who may send work,
 * and a cached entitlement that is a refresh cycle out of date must not be what
 * refuses a customer their own machine. This is what the UI reads to explain
 * WHY a connected desktop cannot be driven.
 */
export function canUseRemoteControl(
  user: CloudUser | null | undefined,
): boolean {
  const entitlements = getEntitlements(user);
  return entitlements.active && entitlements.remoteControl;
}

/**
 * Only a team owner sees per-member attribution. An admin can change team
 * settings but the pooled spend is the owner's bill.
 */
export function isTeamOwner(user: CloudUser | null | undefined): boolean {
  return (
    getEntitlements(user).teamCollaboration &&
    user?.teamRole === "owner" &&
    Boolean(user.teamId)
  );
}

/**
 * A team seat that may open the team's profiles and keep what a session
 * changes, but not change the team's profiles, proxies or groups.
 */
export function isTeamLauncher(user: CloudUser | null | undefined): boolean {
  return Boolean(user?.teamId) && user?.teamRole === "launcher";
}

/** Owners and admins read the team's activity log. The cloud checks again. */
export function canViewTeamActivity(
  user: CloudUser | null | undefined,
): boolean {
  return (
    getEntitlements(user).teamCollaboration &&
    Boolean(user?.teamId) &&
    (user?.teamRole === "owner" || user?.teamRole === "admin")
  );
}
