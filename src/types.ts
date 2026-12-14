import type { ActivityCategory } from "./config/activityCategories";

export type Language = "ja" | "en";
export type LocalizedText = Record<Language, string>;

export type ActivityMilestoneKind = "update" | "merch" | "doors" | "other";

export interface ActivityMilestone {
  kind: ActivityMilestoneKind;
  at: string;
  until?: string;
  label?: LocalizedText;
}

export type CreditMedium =
  | "anime"
  | "game"
  | "film"
  | "television"
  | "audio"
  | "other";

export type CreditVerification = "seed" | "verified" | "needs-review";

export interface CreditLink {
  url: string;
  label?: LocalizedText;
  status?: "available" | "expired";
}

export interface CreditSource {
  url: string;
  label?: LocalizedText;
}

export interface Credit {
  id: string;
  year: string;
  medium: CreditMedium;
  title: LocalizedText;
  role?: LocalizedText;
  notes?: LocalizedText;
  links?: CreditLink[];
  sources?: CreditSource[];
  verification?: CreditVerification;
}

export interface Activity {
  id: string;
  category: ActivityCategory;
  /** Display fallback, required only when no schedule dates are known. */
  scheduleLabel?: string;
  /** IANA time zone of machine-readable schedule times; defaults to Asia/Tokyo. */
  timeZone?: string;
  startDate?: string;
  endDate?: string;
  recurrence?: ActivityRecurrence;
  program?: {
    display: "episodes";
    /** Hide only the Activities page's schedule disclosure; Museum/calendar stay unchanged. */
    showSchedule?: boolean;
    /** Optional short note following the update frequency, e.g. selected/rotating appearances. */
    appearanceNote?: LocalizedText;
  };
  /** Optional child YAML containing the same performances array used inline. */
  performancesFile?: string;
  durationMinutes?: number;
  calendarExport?: "auto" | "enabled" | "disabled";
  performances?: ActivityPerformance[];
  title: LocalizedText;
  /** Legacy inline venue text retained while records move to venueIds/venueNote. */
  venue?: LocalizedText;
  /** Stable references into venues.yaml. Multiple IDs support multi-city events. */
  venueIds?: string[];
  /** Free-form location text for an area or an as-yet unannounced venue. */
  venueNote?: LocalizedText;
  description?: LocalizedText;
  link: string;
  sources?: ActivitySource[];
  ticketInfo?: TicketInfo;
}

export interface ActivitySource {
  url: string;
  label: ArchiveText;
}

export interface Performer {
  id: string;
  name: ArchiveText;
  reading?: string;
  aliases?: string[];
}

export interface ActivityCastMember {
  performerId: string;
  role?: ArchiveText;
  /** Timed performance IDs or startAt values. An empty list overrides the roster default. */
  performances?: string[];
}

/** Full or partial roster for the activity scope recorded in activities.yaml. */
export interface ActivityCast {
  activityId: string;
  coverage: "complete" | "partial";
  sourceUrl: string;
  defaultPerformances?: "all";
  members: ActivityCastMember[];
}

export interface StaffProfile {
  id: string;
  kind: "person" | "organization";
  name: ArchiveText;
}

export interface StaffCredit {
  staffId: string;
  roles: LocalizedText[];
  /** Work title, affiliation or other billing specific to this production. */
  detail?: ArchiveText;
}

export interface ActivityStaff {
  activityId: string;
  credits: StaffCredit[];
}

export interface VenueSource {
  label: string;
  url: string;
  covers?: string[];
}

export interface VenueAddress {
  postalCode?: string;
  region?: LocalizedText;
  locality?: LocalizedText;
  street?: LocalizedText;
  note?: LocalizedText;
}

export interface VenueCapacity {
  seated?: number;
  standing?: number;
  maximum?: number;
  wheelchairSpaces?: number;
  temporarySeats?: number;
  note?: LocalizedText;
}

export interface VenueTransport {
  type?: string;
  station?: LocalizedText;
  line?: LocalizedText;
  exit?: string | LocalizedText;
  walkingMinutes?: number;
  connected?: boolean;
}

export interface Venue {
  id: string;
  name: LocalizedText;
  reading?: string;
  formalName?: LocalizedText;
  formerName?: LocalizedText;
  aliases?: Partial<Record<Language, string[]>>;
  countryCode: string;
  timeZone: string;
  address: VenueAddress;
  capacity?: VenueCapacity;
  transport?: VenueTransport[];
  spaces?: Array<Record<string, unknown>>;
  officialUrl: string;
  sources: VenueSource[];
  status?: "closed" | "historical" | string;
  closedOn?: string;
  notes?: Array<{ text?: LocalizedText; sourceUrl?: string; effectiveFrom?: string }>;
}

export type ActivityWeekday =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";

export interface ManualActivityRecurrence {
  type: "manual";
}

export interface WeeklyActivityRecurrenceOverride {
  /** The generated occurrence date being replaced or cancelled. */
  date: string;
  /** A replacement same-day time in the activity's timeZone. */
  startTime?: string;
  cancelled?: boolean;
}

export interface WeeklyActivityRecurrence {
  type: "weekly";
  startOn: string;
  endOn: string;
  weekday: ActivityWeekday;
  startTime: string;
  /** Number of the first generated slot; zero supports a pre-opening episode. */
  firstEpisode?: number;
  overrides?: WeeklyActivityRecurrenceOverride[];
}

export interface MonthlyActivityRecurrenceOverride {
  /** Original rule-generated date, even when the actual date changes. */
  date: string;
  occursOn?: string;
  updateTime?: string;
  cancelled?: boolean;
}

export interface MonthlyActivityRecurrence {
  type: "monthly";
  startOn: string;
  /** Inclusive last month for automatically generated episodes (YYYY-MM). */
  endMonth: string;
  weekday: ActivityWeekday;
  weekOfMonth: number;
  /** A display/update milestone; the generated performance remains all-day. */
  updateTime?: string;
  firstEpisode?: number;
  overrides?: MonthlyActivityRecurrenceOverride[];
}

export type ActivityRecurrence =
  | ManualActivityRecurrence
  | WeeklyActivityRecurrence
  | MonthlyActivityRecurrence;

export interface ActivityPerformanceDetails {
  /** Stable within the activity, including when the performance is rescheduled. */
  id?: string;
  label?: LocalizedText;
  milestones?: ActivityMilestone[];
  /** Optional episode identifier, e.g. "200" or "SP". */
  episode?: string;
  link?: string;
  status?: "available" | "expired";
  description?: LocalizedText;
}

export interface TimedActivityPerformance extends ActivityPerformanceDetails {
  startAt: string;
  endAt?: string;
  occursOn?: never;
}

export interface DateOnlyActivityPerformance extends ActivityPerformanceDetails {
  occursOn: string;
  startAt?: never;
  endAt?: never;
}

export type ActivityPerformance =
  | TimedActivityPerformance
  | DateOnlyActivityPerformance;

export interface LinkItem {
  platform: LocalizedText;
  url: string;
  description: LocalizedText;
  icon: string;
}

export interface ProgramArchiveEntry {
  date: string;
  title: LocalizedText;
  description?: LocalizedText;
  url?: string;
  status: "available" | "expired";
  relatedResources?: RelatedResource[];
}

export interface Note {
  title: LocalizedText;
  date?: string;
  category?: LocalizedText;
  description?: LocalizedText;
  link?: string;
  status?: "available" | "expired";
  relatedLinks?: NoteRelatedLink[];
  relatedResources?: RelatedResource[];
}

export interface NoteRelatedLink {
  url: string;
  title?: LocalizedText;
  type?: LocalizedText;
  status?: "available" | "expired";
}

export interface PhotoBookCover {
  url: string;
  alt: LocalizedText;
  sourceUrl: string;
}

export interface PhotoBookLink {
  label: LocalizedText;
  url: string;
}

export interface PhotoBook {
  id: string;
  title: LocalizedText;
  subtitle?: LocalizedText;
  releaseDate: string;
  description: LocalizedText;
  cover?: PhotoBookCover;
  photographer?: string;
  publisher: string;
  distributor?: string;
  isbn?: string;
  format?: LocalizedText;
  price?: LocalizedText;
  links: PhotoBookLink[];
  relatedResources?: RelatedResource[];
}

export interface TicketInfo {
  link?: string;
  price?: LocalizedText;
  entries: TicketEntry[];
}

export interface TicketEntry {
  type: LocalizedText;
  /** Optional override of the activity's timeZone. */
  timeZone?: string;
  /** YYYY-MM-DD, or YYYY-MM-DDTHH:mm in the entry/activity time zone. */
  startAt?: string;
  /** YYYY-MM-DD, or YYYY-MM-DDTHH:mm in the entry/activity time zone. */
  endAt?: string;
  /** Display fallback, required only when neither startAt nor endAt is known. */
  scheduleLabel?: string;
  price?: LocalizedText;
  description?: LocalizedText;
  link?: string;
}

export type ActivityResourceKind = "announcement" | "merchandise" | "post" | "photo" | "video" | "report" | "other";
export type ActivityResourcePlatform = "x" | "instagram" | "youtube" | "web" | "other";

interface RelatedResourceBase {
  date?: string;
  kind: ActivityResourceKind;
  platform: ActivityResourcePlatform;
  title: ArchiveText;
  description?: ArchiveText;
  status?: "available" | "expired";
}

export interface RelatedResourceSingle extends RelatedResourceBase {
  url: string;
  links?: never;
}

export interface RelatedResourceLink {
  url: string;
  date?: string;
  /** Summary of this individual link, also displayed for a one-link collection. */
  label?: ArchiveText;
  platform?: ActivityResourcePlatform;
  status?: "available" | "expired";
}

export interface RelatedResourceCollection extends RelatedResourceBase {
  links: (string | RelatedResourceLink)[];
  url?: never;
}

export type RelatedResource = RelatedResourceSingle | RelatedResourceCollection;

export interface ActivityResourceLink extends RelatedResourceLink {
  date: string;
}

export interface ActivityResource {
  activityId: string;
  /** Exact startAt/occursOn key of the associated episode; omit for program-wide resources. */
  performance?: string;
  kind: ActivityResourceKind;
  platform: ActivityResourcePlatform;
  /** Collection name, commonly identifying the author or source of the links. */
  title: LocalizedText;
  description?: LocalizedText;
  status?: "available" | "expired";
  links: ActivityResourceLink[];
}

/** Archive copy may be a single string or a partially translated value. */
export type ArchiveText = string | Partial<LocalizedText>;

export interface ProfileItem {
  id: string;
  label: ArchiveText;
  value: ArchiveText;
}

export interface Profile {
  name: ArchiveText;
  items: ProfileItem[];
}

export interface Magazine {
  title: ArchiveText;
  id?: string;
  issue?: ArchiveText;
  publicationDate?: string;
  publisher?: ArchiveText;
  feature?: ArchiveText;
  pages?: ArchiveText;
  isbn?: ArchiveText;
  notes?: ArchiveText;
  cover?: { url: string; alt?: ArchiveText; sourceUrl?: string };
  links?: { url: string; label?: ArchiveText; status?: "available" | "expired" }[];
  relatedResources?: RelatedResource[];
}

/** Standalone everyday post with optional reposts, replies, or follow-up links. */
export interface DailyPost {
  title: ArchiveText;
  /** Primary post opened from the card title. */
  url: string;
  id?: string;
  date?: string;
  platform?: ActivityResourcePlatform;
  description?: ArchiveText;
  tags?: ArchiveText[];
  status?: "available" | "expired";
  links?: (string | DailyPostLink)[];
}

/** Optional per-link overrides within one everyday-post series. */
export interface DailyPostLink {
  url: string;
  label?: ArchiveText;
  date?: string;
  platform?: ActivityResourcePlatform;
  status?: "available" | "expired";
}

/** Former accounts kept for browsing their past posts. YAML order is display order. */
export interface ArchivedAccount {
  title: ArchiveText;
  url: string;
  id?: string;
  period?: string;
  description?: ArchiveText;
  /** Inactivity alone does not make a link expired. */
  status?: "available" | "expired";
}
