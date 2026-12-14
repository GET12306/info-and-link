export const RESOURCE_DOCUMENT_KEYS = ["activity-resources", "performers", "activity-casts", "staff", "activity-staff", "daily-posts", "archived-accounts", "magazines", "notes", "programs"] as const
export type ResourceDocumentKey = typeof RESOURCE_DOCUMENT_KEYS[number]

export interface ActivityReference {
  id: string
  title?: string | { ja?: string; en?: string }
  category?: string
  scheduleLabel?: string
  startAt?: string
  startInstant?: number
  performances?: Array<{ key: string; title: string }>
  castPerformances?: Array<{ key: string; title: string }>
}

export interface EditorField {
  key: string
  kind: "text" | "url" | "select" | "localized" | "archiveText" | "object" | "array" | "resourceTarget" | "resourceLink"
  required?: boolean
  multiline?: boolean
  format?: "date" | "publicationDate"
  placeholder?: string
  options?: readonly string[]
  fields?: readonly EditorField[]
  item?: EditorField
}

const STATUS = ["available", "expired"] as const
const KINDS = ["announcement", "merchandise", "post", "photo", "video", "report", "other"] as const
const PLATFORMS = ["x", "instagram", "youtube", "web", "other"] as const
export const ACTIVITY_SOURCE_FIELD: EditorField = {
  key: "sources", kind: "array",
  item: { key: "source", kind: "object", required: true, fields: [
    { key: "url", kind: "url", required: true },
    { key: "label", kind: "archiveText", required: true },
  ] },
}

export const RESOURCE_LINK_FIELDS: readonly EditorField[] = [
  { key: "url", kind: "url", required: true },
  { key: "date", kind: "text", format: "date", placeholder: "YYYY-MM-DD" },
  { key: "label", kind: "archiveText" },
  { key: "platform", kind: "select", options: PLATFORMS },
  { key: "status", kind: "select", options: STATUS },
]

export const ACTIVITY_RESOURCE_LINK_FIELDS: readonly EditorField[] = [
  { key: "url", kind: "url", required: true },
  { key: "date", kind: "text", required: true, format: "date", placeholder: "YYYY-MM-DD" },
  { key: "label", kind: "archiveText" },
  { key: "platform", kind: "select", options: PLATFORMS },
  { key: "status", kind: "select", options: STATUS },
]

const resourceTarget: EditorField = { key: "target", kind: "resourceTarget", required: true }
const relatedResourceFields: readonly EditorField[] = [
  { key: "date", kind: "text", format: "date", placeholder: "YYYY-MM-DD" },
  { key: "kind", kind: "select", required: true, options: KINDS },
  { key: "platform", kind: "select", required: true, options: PLATFORMS },
  { key: "title", kind: "archiveText", required: true },
  { key: "description", kind: "archiveText", multiline: true },
  { key: "status", kind: "select", options: STATUS },
  resourceTarget,
]

const relatedResources: EditorField = {
  key: "relatedResources", kind: "array",
  item: { key: "relatedResources[]", kind: "object", fields: relatedResourceFields },
}

export const RESOURCE_EDITOR_DOCUMENTS: Record<ResourceDocumentKey, {
  label: string
  filename: string
  description: string
  fields: readonly EditorField[]
  create: () => Record<string, unknown>
}> = {
  "activity-resources": {
    label: "Activity Resources",
    filename: "activity-resources.yaml",
    description: "与活动 ID 关联的官方告知、返图、视频和其他链接。",
    fields: [
      { key: "activityId", kind: "text", required: true, placeholder: "activities.yaml 中的 id" },
      { key: "performance", kind: "text", placeholder: "可选：该回的 startAt / occursOn，与活动日程完全一致" },
      { key: "kind", kind: "select", required: true, options: KINDS },
      { key: "platform", kind: "select", required: true, options: PLATFORMS },
      { key: "title", kind: "localized", required: true },
      { key: "description", kind: "localized", multiline: true },
      { key: "status", kind: "select", options: STATUS },
      { key: "links", kind: "array", required: true, item: { key: "links[]", kind: "object", fields: ACTIVITY_RESOURCE_LINK_FIELDS } },
    ],
    create: () => ({ activityId: "", kind: "post", platform: "x", title: { ja: "", en: "" }, links: [{ url: "", date: "" }] }),
  },
  performers: {
    label: "Performers",
    filename: "performers.yaml",
    description: "演员资料与检索用别名。ID 建立后请保留，改名时更新 name 或 aliases。",
    fields: [
      { key: "id", kind: "text", required: true },
      { key: "name", kind: "archiveText", required: true },
      { key: "reading", kind: "text", placeholder: "よみがな" },
      { key: "aliases", kind: "array", item: { key: "alias", kind: "text", required: true } },
    ],
    create: () => ({ id: "", name: { ja: "", en: "" } }),
  },
  "activity-casts": {
    label: "Activity Casts",
    filename: "activity-casts.yaml",
    description: "每个活动保存一份名单。阵容固定时选「全部场次」，换角时在对应演员下勾选场次。",
    fields: [
      { key: "activityId", kind: "text", required: true },
      { key: "coverage", kind: "select", required: true, options: ["partial", "complete"] },
      { key: "sourceUrl", kind: "url", required: true },
      { key: "defaultPerformances", kind: "select", options: ["all"] },
      { key: "members", kind: "array", required: true, item: { key: "member", kind: "object", required: true, fields: [
        { key: "performerId", kind: "text", required: true },
        { key: "role", kind: "archiveText" },
        { key: "performances", kind: "array",
          item: { key: "performance", kind: "text", required: true },
        },
      ] } },
    ],
    create: () => ({ activityId: "", coverage: "partial", sourceUrl: "", members: [] }),
  },
  staff: {
    label: "Staff",
    filename: "staff.yaml",
    description: "制作人员与机构的共用档案。请先查重再新建，后续活动复用同一 ID。",
    fields: [
      { key: "id", kind: "text", required: true },
      { key: "kind", kind: "select", required: true, options: ["person", "organization"] },
      { key: "name", kind: "archiveText", required: true },
    ],
    create: () => ({ id: "", kind: "person", name: { ja: "", en: "" } }),
  },
  "activity-staff": {
    label: "Activity Staff",
    filename: "activity-staff.yaml",
    description: "每个活动一份制作名单。同一人的多项职务分别添加，detail 可填写当时所属团体或原作书名。校对链接填入活动的 editorSources。",
    fields: [
      { key: "activityId", kind: "text", required: true },
      { key: "credits", kind: "array", required: true, item: { key: "credit", kind: "object", required: true, fields: [
        { key: "staffId", kind: "text", required: true, placeholder: "按姓名、机构名或 ID 选择" },
        { key: "roles", kind: "array", required: true, item: { key: "role", kind: "localized", required: true } },
        { key: "detail", kind: "archiveText" },
      ] } },
    ],
    create: () => ({ activityId: "", credits: [] }),
  },
  "daily-posts": {
    label: "Everyday Posts",
    filename: "daily-posts.yaml",
    description: "不依附活动的日常投稿；同一主题可用 links 收纳原帖、转发和回复。",
    fields: [
      { key: "date", kind: "text", format: "date", placeholder: "YYYY-MM-DD" },
      { key: "url", kind: "url", required: true },
      { key: "title", kind: "archiveText", required: true },
      { key: "description", kind: "archiveText", multiline: true },
      { key: "links", kind: "array", item: { key: "links[]", kind: "resourceLink", required: true } },
      { key: "platform", kind: "select", options: PLATFORMS },
      { key: "status", kind: "select", options: STATUS },
      { key: "tags", kind: "array", item: { key: "tags[]", kind: "archiveText", required: true } },
      { key: "id", kind: "text" },
    ],
    create: () => ({ title: { ja: "", en: "" }, url: "" }),
  },
  "archived-accounts": {
    label: "Past Accounts",
    filename: "archived-accounts.yaml",
    description: "以前使用过的相关账号；停止更新但仍可访问时无需标记 expired。",
    fields: [
      { key: "title", kind: "archiveText", required: true },
      { key: "url", kind: "url", required: true },
      { key: "id", kind: "text" },
      { key: "period", kind: "text", placeholder: "2018-2023 或自由文字" },
      { key: "description", kind: "archiveText", multiline: true },
      { key: "status", kind: "select", options: STATUS },
    ],
    create: () => ({ title: "", url: "" }),
  },
  magazines: {
    label: "Magazines",
    filename: "magazines.yaml",
    description: "杂志的出版信息、封面、链接与相关资料。",
    fields: [
      { key: "title", kind: "archiveText", required: true },
      { key: "id", kind: "text" },
      { key: "issue", kind: "archiveText" },
      { key: "publicationDate", kind: "text", format: "publicationDate", placeholder: "YYYY / YYYY-MM / YYYY-MM-DD" },
      { key: "publisher", kind: "archiveText" },
      { key: "feature", kind: "archiveText", multiline: true },
      { key: "pages", kind: "archiveText" },
      { key: "isbn", kind: "archiveText" },
      { key: "notes", kind: "archiveText", multiline: true },
      { key: "cover", kind: "object", fields: [
        { key: "url", kind: "url", required: true },
        { key: "alt", kind: "archiveText" },
        { key: "sourceUrl", kind: "url" },
      ] },
      { key: "links", kind: "array", item: { key: "links[]", kind: "object", fields: [
        { key: "url", kind: "url", required: true },
        { key: "label", kind: "archiveText" },
        { key: "status", kind: "select", options: STATUS },
      ] } },
      relatedResources,
    ],
    create: () => ({ title: { ja: "", en: "" } }),
  },
  notes: {
    label: "Notes",
    filename: "notes.yaml",
    description: "文章与采访，以及相关链接和补充资料。",
    fields: [
      { key: "title", kind: "localized", required: true },
      { key: "date", kind: "text", format: "date", placeholder: "YYYY-MM-DD" },
      { key: "category", kind: "localized" },
      { key: "description", kind: "localized", multiline: true },
      { key: "link", kind: "url" },
      { key: "status", kind: "select", options: STATUS },
      { key: "relatedLinks", kind: "array", item: { key: "relatedLinks[]", kind: "object", fields: [
        { key: "url", kind: "url", required: true },
        { key: "title", kind: "localized" },
        { key: "type", kind: "localized" },
        { key: "status", kind: "select", options: STATUS },
      ] } },
      relatedResources,
    ],
    create: () => ({ title: { ja: "", en: "" } }),
  },
  programs: {
    label: "Programs",
    filename: "programs.yaml",
    description: "节目与企划档案；具体场次仍在 Activities 中编辑。",
    fields: [
      { key: "date", kind: "text", required: true, placeholder: "页面显示的时期文字" },
      { key: "title", kind: "localized", required: true },
      { key: "description", kind: "localized", multiline: true },
      { key: "url", kind: "url" },
      { key: "status", kind: "select", required: true, options: STATUS },
      relatedResources,
    ],
    create: () => ({ date: "", title: { ja: "", en: "" }, status: "available" }),
  },
}
