/* SPDX-License-Identifier: GPL-3.0-or-later */
// Additions of this fork: helpers for nHentai account favorites and a fixed content block.

export const FAVORITES_SECTION_ID = "account_favorites";
export const FAVORITES_COLLECTION = { id: "favorites", title: "Favorites" };
export const NOT_SIGNED_IN =
  "Connect your nHentai account first: extension settings > NHentai Account.";

// lolicon and shotacon are never listed or opened, matching the block in this repo's Hitomi fork.
const BLOCKED_NAMES = ["fhgjhfefioeffifekjf", "fhgjhfefioef"];
const BLOCKED_TAG_IDS = new Set([19440, 32341]);

export function isBlockedListItem(item: { tag_ids?: number[] }): boolean {
  return (item.tag_ids ?? []).some((id) => BLOCKED_TAG_IDS.has(id));
}

export function hasBlockedTag(tags: { id: number; name: string }[] | undefined): boolean {
  return (tags ?? []).some(
    (tag) => BLOCKED_TAG_IDS.has(tag.id) || BLOCKED_NAMES.includes(tag.name.toLowerCase()),
  );
}

/** True when a query asks for a blocked tag. Excluding one with "-" is fine. */
export function queryWantsBlocked(query: string): boolean {
  return (query.toLowerCase().match(/-?(?:[a-z]+:)?"[^"]*"|\S+/g) ?? []).some(
    (term) => !term.startsWith("-") && BLOCKED_NAMES.some((name) => term.includes(name)),
  );
}
