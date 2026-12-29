import {
  AdvancedSearchForm,
  closureSelector,
  LabelRow,
  Section,
  SelectRow,
  TriStateSelectRow,
  type FormSectionElement,
} from "@paperback/types";

import type { Term } from "./parsers";

export type Filters = {
  genres?: Record<string, "included" | "excluded">;
  type?: string;
  status?: string;
};

const TYPES: Term[] = ["Manga", "Manhwa", "Manhua", "Webtoon", "Other"].map((t) => ({
  id: t,
  title: t,
}));
const STATUSES: Term[] = [
  { id: "on-going", title: "Ongoing" },
  { id: "end", title: "Completed" },
  { id: "on-hold", title: "On hold" },
  { id: "canceled", title: "Cancelled" },
];

export class FilterForm extends AdvancedSearchForm {
  private genres?: Term[] | Error;
  private filters: Filters;

  constructor(filters: Filters | undefined, genres: Promise<Term[]>) {
    super();
    this.filters = { ...filters };
    genres
      .then((g) => (this.genres = g))
      .catch((e: unknown) => (this.genres = e instanceof Error ? e : new Error(String(e))))
      .finally(() => this.reloadForm());
  }

  private pick(key: "type" | "status", title: string, items: Term[]) {
    const current = this.filters[key];
    return SelectRow(key, {
      title,
      layout: "flow",
      items,
      value: current ? [current] : [],
      minItemCount: 0,
      maxItemCount: 1,
      onValueChange: closureSelector(this, key, async (value: string[]) => {
        this.filters[key] = value[0];
        this.reloadForm();
      }),
    });
  }

  override getSections(): FormSectionElement<unknown>[] {
    let genreRow;
    if (!this.genres) {
      genreRow = LabelRow("loading", { title: "Loading genres" });
    } else if (this.genres instanceof Error) {
      genreRow = LabelRow("error", {
        title: "Could not load genres",
        subtitle: this.genres.message,
      });
    } else {
      genreRow = TriStateSelectRow("genres", {
        title: "Genres",
        layout: "flow",
        value: this.filters.genres ?? {},
        items: this.genres,
        allowExclusion: true,
        allowEmptySelection: true,
        onValueChange: closureSelector(this, "genres", async (value) => {
          this.filters.genres = value;
          this.reloadForm();
        }),
      });
    }
    return [
      Section("basics", [
        this.pick("type", "Type", TYPES),
        this.pick("status", "Status", STATUSES),
      ]),
      Section("genreSection", [genreRow]),
    ];
  }

  override getSearchQueryMetadata(): Filters {
    // Drop unset keys so the metadata stays plain JSON.
    const out: Filters = {};
    if (this.filters.type) out.type = this.filters.type;
    if (this.filters.status) out.status = this.filters.status;
    if (this.filters.genres && Object.keys(this.filters.genres).length) {
      out.genres = this.filters.genres;
    }
    return out;
  }
}
