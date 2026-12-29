/* SPDX-License-Identifier: GPL-3.0-or-later */
// Additions of this fork: helpers for nHentai account favorites and an optional content block.

export const FAVORITES_SECTION_ID = "account_favorites";
export const FAVORITES_COLLECTION = { id: "favorites", title: "Favorites" };
export const NOT_SIGNED_IN =
  "Connect your nHentai account first: extension settings > NHentai Account.";

// Nothing is blocked by default. Add lowercase tag names and tag ids here to block them.
const BLOCKED_NAMES: string[] = [];
const BLOCKED_TAG_IDS = new Set<number>();

export function isBlockedListItem(item: { tag_ids?: number[] }): boolean {
  return (item.tag_ids ?? []).some((id) => BLOCKED_TAG_IDS.has(id));
}

export function hasBlockedTag(
  tags?: { id?: number; name?: string }[],
): boolean {
  return (tags ?? []).some(
    (tag) =>
      (tag.id !== undefined && BLOCKED_TAG_IDS.has(tag.id)) ||
      BLOCKED_NAMES.includes((tag.name ?? "").toLowerCase()),
  );
}

export function queryWantsBlocked(query: string): boolean {
  const text = query.toLowerCase();
  return BLOCKED_NAMES.some((name) => text.includes(name));
}
