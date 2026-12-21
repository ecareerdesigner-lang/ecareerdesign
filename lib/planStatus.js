import { hasPremium } from "./premium";

// plan_status values sent to GA4. Flags come from the signed-in profile only.
// Never include email, user id, or other identifiers.
export function planStatusFromProfile({ loggedIn, profile, authChecked = true } = {}) {
  if (!authChecked) return "unknown";
  if (!loggedIn) return "anonymous";
  if (!profile) return "unknown";
  if (profile.is_premium) return "premium";
  if (profile.premium_until && new Date(profile.premium_until) > new Date()) return "pass";
  if (profile.grandfathered) return "grandfathered";
  if (hasPremium(profile)) return "premium";
  return "free";
}
