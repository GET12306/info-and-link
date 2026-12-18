import { isRecord, isNonempty, isHttpUrl, isCalendarDate, isCalendarDateTime } from "../utils/contentValidation"
import { ACTIVITY_SOURCE_FIELD, RESOURCE_EDITOR_DOCUMENTS, RESOURCE_LINK_FIELDS, type EditorField, type ResourceDocumentKey } from "./resourceEditorSchema"
import type { ActivityReference } from "./resourceEditorSchema"

export interface ResourceValidationIssue {
  path: string
  message: string
  duplicate?: { index: number; field: string }
}

export function resourceUrls(entry: Record<string, unknown>) {
  const result: { url: string; field: string }[] = []
  function add(value: unknown, field: string) {
    if (isNonempty(value)) result.push({ url: value.trim(), field })
  }
  function collect(record: Record<string, unknown>, prefix: string) {
    add(record.url, prefix + "url")
    add(record.link, prefix + "link")
    for (const key of ["links", "relatedLinks"]) {
      const items = record[key]
      if (!Array.isArray(items)) continue
      items.forEach((item, index) => {
        const field = `${prefix}${key}[${index}]`
        if (isRecord(item)) add(item.url, field + ".url")
        else add(item, field)
      })
    }
  }
  collect(entry, "")
  if (Array.isArray(entry.relatedResources)) entry.relatedResources.forEach((item, index) => {
    if (isRecord(item)) collect(item, `relatedResources[${index}].`)
  })
  return result
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function validateField(value: unknown, field: EditorField, path: string, issues: ResourceValidationIssue[]) {
  if (value === undefined || value === null) {
    if (field.required) issues.push({ path, message: "必填字段缺失" })
    return
  }

  if (field.kind === "resourceTarget") {
    if (!isRecord(value)) { issues.push({ path, message: "资源链接结构无效" }); return }
    const hasUrl = value.url !== undefined
    const hasLinks = value.links !== undefined
    if (hasUrl === hasLinks) {
      issues.push({ path, message: "url 与 links 必须且只能填写一种" })
    }
    if (hasUrl) validateField(value.url, { key: "url", kind: "url", required: true }, `${path}.url`, issues)
    if (hasLinks) validateField(value.links, {
      key: "links", kind: "array", required: true,
      item: { key: "links[]", kind: "resourceLink" },
    }, `${path}.links`, issues)
    return
  }

  if (field.kind === "resourceLink") {
    if (typeof value === "string") {
      if (!isHttpUrl(value)) issues.push({ path, message: "链接必须是完整的 http(s) URL" })
    } else if (isRecord(value)) {
      for (const child of RESOURCE_LINK_FIELDS) {
        validateField(value[child.key], child, `${path}.${child.key}`, issues)
      }
    } else issues.push({ path, message: "链接必须是 URL 字符串或对象" })
    return
  }

  if (field.kind === "array") {
    if (!Array.isArray(value)) { issues.push({ path, message: "必须是列表" }); return }
    if (field.required && value.length === 0) issues.push({ path, message: "至少需要一项" })
    value.forEach((item, index) => {
      if (field.item) validateField(item, field.item, `${path}[${index}]`, issues)
    })
    return
  }

  if (field.kind === "object") {
    if (!isRecord(value)) { issues.push({ path, message: "必须是对象" }); return }
    for (const child of field.fields ?? []) {
      validateField(child.kind === "resourceTarget" ? value : value[child.key], child,
        child.kind === "resourceTarget" ? path : `${path}.${child.key}`, issues)
    }
    return
  }

  if (field.kind === "localized" || field.kind === "archiveText") {
    if (field.kind === "archiveText" && isNonempty(value)) return
    if (!isRecord(value)) { issues.push({ path, message: "需要填写文本或 ja/en 对象" }); return }
    if (field.kind === "localized") {
      for (const lang of ["ja", "en"]) {
        if (!isNonempty(value[lang])) issues.push({ path: `${path}.${lang}`, message: "需要填写文本" })
      }
    } else {
      for (const lang of ["ja", "en"]) {
        if (value[lang] !== undefined && typeof value[lang] !== "string") {
          issues.push({ path: `${path}.${lang}`, message: "翻译必须是文本" })
        }
      }
      if (!isNonempty(value.ja) && !isNonempty(value.en)) {
        issues.push({ path, message: "ja 和 en 至少填写一种" })
      }
    }
    return
  }

  if (!isNonempty(value)) { issues.push({ path, message: "需要填写文本" }); return }
  if (field.kind === "url" && !isHttpUrl(value)) {
    issues.push({ path, message: "链接必须是完整的 http(s) URL" })
  }
  if (field.kind === "select" && !field.options?.includes(value)) {
    issues.push({ path, message: "请选择有效选项" })
  }
  if (field.format === "date" && !isCalendarDate(value)) {
    issues.push({ path, message: "日期须为有效的 YYYY-MM-DD" })
  }
  if (field.format === "publicationDate" && !(/^\d{4}$/.test(value) ||
    /^\d{4}-(0[1-9]|1[0-2])$/.test(value) || isCalendarDate(value))) {
    issues.push({ path, message: "日期须为 YYYY、YYYY-MM 或 YYYY-MM-DD" })
  }
}

export function validateActivitySources(value: unknown, path: string) {
  const issues: ResourceValidationIssue[] = []
  validateField(value, ACTIVITY_SOURCE_FIELD, path, issues)
  return issues
}

export function validateResourceDocument(
  key: ResourceDocumentKey,
  value: unknown,
  activityIds?: ReadonlySet<string>,
  activityReferences?: ReadonlyMap<string, ActivityReference>,
  profileIds?: ReadonlySet<string>
): ResourceValidationIssue[] {
  const issues: ResourceValidationIssue[] = []
  if (!Array.isArray(value)) return [{ path: key, message: "顶层必须是列表" }]
  const schema = RESOURCE_EDITOR_DOCUMENTS[key]
  const uniqueIds = new Set<string>()
  const checkLinks = schema.fields.some(field => field.key === "links" || field.key === "relatedResources")
  const byUrl = new Map<string, { index: number; field: string }[]>()

  value.forEach((entry, index) => {
    const path = `${key}[${index}]`
    if (!isRecord(entry)) { issues.push({ path, message: "每项必须是对象" }); return }
    if (checkLinks) {
      for (const { url, field } of resourceUrls(entry)) {
        const matches = byUrl.get(url)
        if (matches) matches.push({ index, field })
        else byUrl.set(url, [{ index, field }])
      }
    }
    for (const field of schema.fields) {
      validateField(field.kind === "resourceTarget" ? entry : entry[field.key], field,
        field.kind === "resourceTarget" ? path : `${path}.${field.key}`, issues)
    }
    if ((key === "activity-resources" || key === "activity-casts" || key === "activity-staff") && activityIds && isNonempty(entry.activityId) && !activityIds.has(entry.activityId)) {
      issues.push({ path: `${path}.activityId`, message: "activities.yaml 中找不到这个 id" })
    }
    if (key === "activity-resources" && entry.performance !== undefined && activityReferences &&
        !activityReferences.get(String(entry.activityId))?.performances?.some(item => item.key === entry.performance)) {
      issues.push({ path: `${path}.performance`, message: "请选择该节目日程中已记录的回数" })
    }
    if (key === "activity-resources" && entry.date !== undefined) {
      issues.push({ path: `${path}.date`, message: "日期应填写在对应的 links[].date 中" })
    }
    if (key === "activity-resources" && entry.url !== undefined) {
      issues.push({ path: `${path}.url`, message: "链接应作为带 date 的对象填写在 links[] 中" })
    }
    if ((key === "performers" || key === "staff") && (!isNonempty(entry.id) || !SLUG.test(entry.id))) {
      issues.push({ path: `${path}.id`, message: "ID 只能使用小写字母、数字和单个连字符" })
    }
    if ((key === "magazines" || key === "daily-posts" || key === "archived-accounts" || key === "performers" || key === "staff") && isNonempty(entry.id)) {
      if (uniqueIds.has(entry.id)) issues.push({ path: `${path}.id`, message: "id 不能重复" })
      uniqueIds.add(entry.id)
    }
    if (key === "activity-casts" || key === "activity-staff") {
      if (isNonempty(entry.activityId)) {
        if (!SLUG.test(entry.activityId)) issues.push({ path: `${path}.activityId`, message: "活动 ID 格式无效" })
        if (uniqueIds.has(entry.activityId)) issues.push({ path: `${path}.activityId`, message: "同一活动只能有一份名单" })
        uniqueIds.add(entry.activityId)
      }
    }
    if (key === "activity-staff" && Array.isArray(entry.credits)) {
      const staffIds = new Set<string>()
      entry.credits.forEach((credit, index) => {
        if (!isRecord(credit) || !isNonempty(credit.staffId)) return
        const creditPath = `${path}.credits[${index}]`
        if (!SLUG.test(credit.staffId) || (profileIds && !profileIds.has(credit.staffId))) {
          issues.push({ path: `${creditPath}.staffId`, message: "请选择 Staff 中已登记的人员或机构" })
        }
        if (staffIds.has(credit.staffId)) issues.push({ path: `${creditPath}.staffId`, message: "同一人员或机构请合并到一条记录" })
        staffIds.add(credit.staffId)
        const roles = new Set<string>()
        if (Array.isArray(credit.roles)) credit.roles.forEach((role, roleIndex) => {
          if (!isRecord(role) || !isNonempty(role.ja)) return
          if (roles.has(role.ja)) issues.push({ path: `${creditPath}.roles[${roleIndex}]`, message: "职务不能重复" })
          roles.add(role.ja)
        })
      })
    }
    if (key === "activity-casts") {
      const members = new Set<string>()
      const performanceKeys = activityReferences
        ? new Set(activityReferences.get(String(entry.activityId))?.castPerformances?.map(item => item.key))
        : undefined
      if (Array.isArray(entry.members)) entry.members.forEach((member, memberIndex) => {
        if (!isRecord(member) || !isNonempty(member.performerId)) return
        const memberPath = `${path}.members[${memberIndex}]`
        const performerPath = `${memberPath}.performerId`
        if (!SLUG.test(member.performerId) || (profileIds && !profileIds.has(member.performerId))) {
          issues.push({ path: performerPath, message: "请使用 performers.yaml 中已登记的 ID" })
        }
        if (members.has(member.performerId)) issues.push({ path: performerPath, message: "同一名单不能重复收录一人" })
        members.add(member.performerId)
        const assigned = new Set<string>()
        if (Array.isArray(member.performances)) member.performances.forEach((performance, performanceIndex) => {
          if (!isNonempty(performance)) return
          const performancePath = `${memberPath}.performances[${performanceIndex}]`
          if ((!SLUG.test(performance) && !isCalendarDateTime(performance)) ||
              (performanceKeys && !performanceKeys.has(performance))) {
            issues.push({ path: performancePath, message: "请选择该活动日程中已登记的场次 ID 或开始时间" })
          } else if (assigned.has(performance)) {
            issues.push({ path: performancePath, message: "同一出演者的场次不能重复" })
          }
          assigned.add(performance)
        })
      })
    }
  })
  for (const matches of byUrl.values()) {
    if (matches.length < 2) continue
    matches.forEach(({ index, field }, i) => {
      const duplicate = matches[(i + 1) % matches.length]
      issues.push({
        path: `${key}[${index}].${field}`,
        message: `资料链接不能重复，已出现 ${matches.length} 次（另一处：${key}[${duplicate.index}].${duplicate.field}）`,
        duplicate,
      })
    })
  }
  return issues
}
