import { ACTIVITY_CATEGORY_ORDER } from "../config/activityCategories"

export type ActivityEditorScalarKey =
  | "id"
  | "category"
  | "scheduleLabel"
  | "timeZone"
  | "link"
  | "startDate"
  | "endDate"
  | "durationMinutes"
  | "calendarExport"

export interface ActivityEditorField {
  key: ActivityEditorScalarKey
  label: string
  description?: string
  input: "text" | "url" | "number" | "checkbox" | "select"
  required?: boolean
  options?: readonly { value: string; label: string }[]
  placeholder?: string
}

export interface ActivityEditorSection {
  id: string
  title: string
  description: string
  fields: readonly ActivityEditorField[]
}

export const ACTIVITY_EDITOR_SECTIONS: readonly ActivityEditorSection[] = [
  {
    id: "identity",
    title: "基本信息",
    description: "ID 是页面跳转与日历 UID 使用的永久标识，创建后不应随标题或日期修改。",
    fields: [
      {
        key: "id",
        label: "id",
        input: "text",
        required: true,
        placeholder: "2026-example-event",
      },
      {
        key: "category",
        label: "category",
        input: "select",
        required: true,
        options: ACTIVITY_CATEGORY_ORDER.map((value) => ({ value, label: value })),
      },
      {
        key: "scheduleLabel",
        label: "scheduleLabel",
        input: "text",
        description: "定期节目必填更新频率（如 Weekly、Monthly），不会被具体日期覆盖；其他活动仅在没有日期时用作回落文字。",
        placeholder: "Weekly / Monthly / 日程未定",
      },
      {
        key: "link",
        label: "link",
        input: "url",
        required: true,
        description: "核实到活动官方页时，将旧索引链接移到 sources。",
        placeholder: "https://example.com/event",
      },
    ],
  },
  {
    id: "schedule",
    title: "状态与连续日期",
    description: "所有机器可读时间按活动时区填写，默认 Asia/Tokyo（东九区）；访客页面会自动转换为其本地时间。连续日期使用开始/结束日；非连续日期和精确时间请使用下方的场次编辑器。",
    fields: [
      {
        key: "timeZone", label: "timeZone", input: "text",
        placeholder: "Asia/Tokyo（留空即东九区）",
        description: "仅当原始资料按其他时区发布时填写 IANA 时区，例如 Asia/Hong_Kong、Asia/Taipei。不要根据活动地点自动改写。",
      },
      { key: "startDate", label: "startDate", input: "text", placeholder: "YYYY-MM-DD" },
      { key: "endDate", label: "endDate", input: "text", placeholder: "YYYY-MM-DD" },
      {
        key: "durationMinutes",
        label: "durationMinutes",
        input: "number",
        description: "仅用于未单独填写结束时间的定时场次。",
      },
      {
        key: "calendarExport",
        label: "calendarExport",
        input: "select",
        options: [
          { value: "", label: "(omit) — auto behavior" },
          { value: "auto", label: "auto" },
          { value: "enabled", label: "enabled" },
          { value: "disabled", label: "disabled" },
        ],
      },
    ],
  },
] as const

export const ACTIVITY_EDITOR_KNOWN_FIELDS = new Set([
  "id",
  "category",
  "scheduleLabel",
  "timeZone",
  "startDate",
  "endDate",
  "recurrence",
  "program",
  "durationMinutes",
  "calendarExport",
  "performances",
  "performancesFile",
  "title",
  "venueIds",
  "venueNote",
  "description",
  "link",
  "sources",
  "editorSources",
  "ticketInfo",
])
