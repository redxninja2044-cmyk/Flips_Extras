/* SPDX-License-Identifier: GPL-3.0-or-later */
// Additions of this fork: helpers for nHentai account favorites and an optional content block.

export const FAVORITES_SECTION_ID = "account_favorites";
export const FAVORITES_COLLECTION = { id: "favorites", title: "Favorites" };
export const NOT_SIGNED_IN =
  "Connect your nHentai account first: extension settings > NHentai Account.";

// Nothing is blocked by default.
const BLOCKED_NAMES: string[] = [];
const BLOCKED_TAG_IDS = new Set<number>();

export function isBlockedListItem(item: { tag_ids?: number[] }): boolean {
  return (item.tag_ids ?? []).some((id) => BLOCKED_TAG_IDS.has(id));
}
