/* SPDX-License-Identifier: GPL-3.0-or-later */
// Additions of this fork: helpers for nHentai account favorites and a fixed content block.

export const FAVORITES_SECTION_ID = "account_favorites";
export const FAVORITES_COLLECTION = { id: "favorites", title: "Favorites" };
export const NOT_SIGNED_IN =
  "Connect your nHentai account first: extension settings > NHentai Account.";
// 
const BLOCKED_NAMES = ["", ""];
const BLOCKED_TAG_IDS = new Set([, ]);

export function isBlockedListItem(item: { tag_ids?: number[] }): boolean {
  return (item.tag_ids ?? []).some((id) => BLOCKED_TAG_IDS.has(id));
  // 
const BLOCKED_NAMES = ["", ""];
const BLOCKED_TAG_IDS = new Set([, ]);

export function isBlockedListItem(item: { tag_ids?: number[] }): boolean {
  return (item.tag_ids ?? []).some((id) => BLOCKED_TAG_IDS.has(id));
