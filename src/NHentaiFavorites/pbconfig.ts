/* SPDX-License-Identifier: GPL-3.0-or-later */
import { ContentRating, ExtensionInfo, SourceIntents } from "@paperback/types";

export default {
  name: "Ustoppablescans",
  description: "Ustoppablescans.net with your account favorites. Fork of pisshammy's Ustoppablescans.",
  version: "3.3.0-fav.1",
  icon: "icon.png",
  language: "multi",
  contentRating: ContentRating.ADULT,
  capabilities: [
    SourceIntents.DISCOVER_SECTION_PROVIDING,
    SourceIntents.SEARCH_RESULT_PROVIDING,
    SourceIntents.CHAPTER_PROVIDING,
    SourceIntents.SETTINGS_FORM_PROVIDING,
    SourceIntents.CLOUDFLARE_BYPASS_PROVIDING,
    SourceIntents.MANAGED_COLLECTION_PROVIDING,
  ],
  badges: [],
  developers: [
    {
      name: "pisshammy",
      website: "$0hammy0 cashapp",
    },
  ],
} satisfies ExtensionInfo;
