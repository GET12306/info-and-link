import { useEffect, useMemo, useRef, useState } from "react"
import { RecordId } from "./CopyIdButton"
import { AlertCircle, ChevronDown, ChevronUp, Copy, FileCode2, Plus, RefreshCw, Save, Search, Trash2 } from "lucide-react"
import { stringify } from "yaml"
import type { Performer, StaffProfile } from "../types"
import {
  RESOURCE_EDITOR_DOCUMENTS,
  RESOURCE_LINK_FIELDS,
  type ActivityReference,
  type EditorField,
  type ResourceDocumentKey,
} from "./resourceEditorSchema"
import { resourceUrls, validateResourceDocument } from "./resourceValidation"
import { useEditorAutoRefresh, useUnsavedChanges } from "./useEditorAutoRefresh"
import { ACTIVITY_CATEGORY_ORDER } from "../config/activityCategories"
import { activityDateLabel, activitySearchText, compareEditorActivities, groupActivityResourceEntries } from "./activityNavigation"
import ActivityResourceTitleEditor from "./ActivityResourceTitleEditor"
import EditorTextInput from "./EditorTextInput"

type RecordValue = Record<string, unknown>
type ResourceResponse = {
  entries: RecordValue[]
  revision: string
  activityReferences?: ActivityReference[]
  performerReferences?: Performer[]
  staffReferences?: StaffProfile[]
  error?: string
}

function isRecord(value: unknown): value is RecordValue {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function localizedLabel(value: unknown): string {
  if (typeof value === "string") return value
  if (isRecord(value)) return String(value.ja || value.en || "")
  return ""
}

function localizedSearchText(value: unknown): string {
  return isRecord(value) ? [value.ja, value.en].filter(text => typeof text === "string").join(" ") : localizedLabel(value)
}

function resourceLinkDates(entry: RecordValue): string[] {
  if (!Array.isArray(entry.links)) return []
  return [...new Set(entry.links.flatMap(link => isRecord(link) && typeof link.date === "string" ? [link.date] : []))].sort()
}

function resourceDateLabel(entry: RecordValue): string {
  const dates = resourceLinkDates(entry)
  if (dates.length < 2) return dates[0] ?? ""
  return `${dates[0]}–${dates[dates.length - 1]}`
}

function unknownFieldNames(record: RecordValue, fields: readonly EditorField[], path = ""): string[] {
  const known = new Set(fields.flatMap(field => field.kind === "resourceTarget" ? ["url", "links"] : [field.key]))
  const unknown = Object.keys(record).filter(key => !known.has(key)).map(key => `${path}${key}`)
  for (const field of fields) {
    const value = record[field.key]
    if (field.kind === "object" && isRecord(value)) {
      unknown.push(...unknownFieldNames(value, field.fields ?? [], `${path}${field.key}.`))
    }
    if (field.kind === "array" && Array.isArray(value) && field.item?.kind === "object") {
      value.forEach((item, index) => {
        if (isRecord(item)) unknown.push(...unknownFieldNames(item, field.item?.fields ?? [], `${path}${field.key}[${index}].`))
      })
    }
  }
  return unknown
}

function createFieldValue(field: EditorField): unknown {
  if (field.kind === "array") return []
  if (field.kind === "resourceTarget") return { url: "" }
  if (field.kind === "resourceLink") return ""
  if (field.kind === "localized") return { ja: "", en: "" }
  if (field.kind === "object") {
    const value: RecordValue = {}
    for (const child of field.fields ?? []) {
      if (child.required && child.kind !== "resourceTarget") value[child.key] = createFieldValue(child)
      if (child.kind === "resourceTarget") value.url = ""
    }
    return value
  }
  return field.kind === "select" ? field.options?.[0] ?? "" : ""
}

export function FieldEditor({ field, path, record, onChange, activityTitles, activityListId, onAppend }: {
  onAppend?: () => void
  field: EditorField
  path: string
  record: RecordValue
  onChange: (next: RecordValue) => void
  activityTitles?: ReadonlyMap<string, string>
  activityListId?: string
}) {
  const value = field.kind === "resourceTarget" ? record : record[field.key]
  const [textMode, setTextMode] = useState(() => isRecord(value) ? "localized" : "plain")
  const name = field.kind === "resourceTarget"
    ? `${path ? `${path}.` : ""}url / links`
    : `${path ? `${path}.` : ""}${field.key}`
  const change = (next: unknown) => {
    const updated = { ...record }
    if (next === undefined || (next === "" && !field.required)) delete updated[field.key]
    else updated[field.key] = next
    onChange(updated)
  }
  const label = <span>{name} <em className={field.required ? "required" : "optional"}>{field.required ? "required" : "optional"}</em></span>

  if (field.kind === "resourceTarget") {
    const many = Array.isArray(record.links)
    const target = many ? record.links : record.url
    return <div className="resource-complex-field">
      <div className="resource-field-heading"><strong>{label}</strong>
        <span className="resource-mode-buttons">
          <button type="button" className={!many ? "selected" : ""} onClick={() => {
            const next = { ...record }
            delete next.links
            next.url = Array.isArray(target) ? (typeof target[0] === "string" ? target[0] : isRecord(target[0]) ? target[0].url ?? "" : "") : target ?? ""
            onChange(next)
          }}>url</button>
          <button type="button" className={many ? "selected" : ""} onClick={() => {
            const next = { ...record }
            delete next.url
            next.links = Array.isArray(target) ? target : target ? [target] : []
            onChange(next)
          }}>links[]</button>
        </span>
      </div>
      {many ? <FieldEditor field={{ key: "links", kind: "array", required: true, item: { key: "links[]", kind: "resourceLink" } }} path={path} record={record} onChange={onChange} />
        : <label className="form-field"><span>{path ? `${path}.` : ""}url <em className="required">required</em></span><input data-url-field={path + ".url"} type="url" value={typeof record.url === "string" ? record.url : ""} onChange={event => onChange({ ...record, url: event.target.value })} /></label>}
    </div>
  }

  if (field.kind === "array") {
    const items = Array.isArray(value) ? value : []
    return <div className="resource-complex-field">
      <div className="resource-field-heading"><strong>{label}</strong></div>
      {items.length === 0 && <p className="empty-copy">尚无项目</p>}
      <div className="card-stack">{items.map((item, index) => <div className="item-card" key={index}>
        <div className="item-toolbar"><strong>{name}[{index}]</strong><span>
          <button type="button" disabled={index === 0} aria-label="向上移动" onClick={() => { const next = [...items]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; change(next) }}><ChevronUp /></button>
          <button type="button" disabled={index === items.length - 1} aria-label="向下移动" onClick={() => { const next = [...items]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; change(next) }}><ChevronDown /></button>
          <button type="button" className="danger-icon" aria-label="删除" onClick={() => change(items.length === 1 && !field.required ? undefined : items.filter((_, itemIndex) => index !== itemIndex))}><Trash2 /></button>
        </span></div>
        {field.item?.kind === "resourceLink" ? <ResourceLinkEditor value={item} path={`${name}[${index}]`} onChange={nextValue => change(items.map((current, itemIndex) => itemIndex === index ? nextValue : current))} />
          : field.item?.kind === "object" ? <div className="resource-fields">{field.item.fields?.map(child => <FieldEditor key={child.key} field={child} path={`${name}[${index}]`} record={isRecord(item) ? item : {}} onChange={nextValue => change(items.map((current, itemIndex) => itemIndex === index ? nextValue : current))} />)}</div>
            : field.item ? <FieldEditor
              field={{ ...field.item, key: "value" }}
              path={`${name}[${index}]`}
              record={{ value: item }}
              onChange={nextValue => change(items.map((current, itemIndex) => itemIndex === index ? nextValue.value : current))}
            /> : null}
      </div>)}</div>
      <div className="list-append-action">
        <button type="button" className="secondary-button" onClick={onAppend ?? (() => change([...items, createFieldValue(field.item!)]))}><Plus /> 添加</button>
      </div>
    </div>
  }

  if (field.kind === "object") {
    return <div className="resource-complex-field">
      <div className="resource-field-heading"><strong>{label}</strong>
        {value === undefined ? <button type="button" className="quiet-button" onClick={() => change(createFieldValue(field))}><Plus /> 添加</button>
          : !field.required && <button type="button" className="quiet-button" onClick={() => change(undefined)}><Trash2 /> 移除</button>}
      </div>
      {value !== undefined && <div className="nested-card resource-fields">{field.fields?.map(child => <FieldEditor key={child.key} field={child} path={name} record={isRecord(value) ? value : {}} onChange={change} />)}</div>}
    </div>
  }

  if (field.kind === "localized" || field.kind === "archiveText") {
    const plain = field.kind === "archiveText" && (value === undefined ? textMode === "plain" : typeof value === "string")
    const localized = isRecord(value) ? value : {}
    return <fieldset className="localized-field resource-localized-field"><legend>{label}</legend>
      {field.kind === "archiveText" && <div className="resource-mode-buttons resource-text-mode">
        <button type="button" className={plain ? "selected" : ""} onClick={() => { setTextMode("plain"); change(localizedLabel(value)) }}>single text</button>
        <button type="button" className={!plain ? "selected" : ""} onClick={() => { setTextMode("localized"); change(typeof value === "string" ? { ja: value, en: "" } : value ?? { ja: "", en: "" }) }}>ja / en</button>
      </div>}
      {plain ? <EditorTextInput multiline rows={field.multiline ? 3 : 1} className="resource-text-input" value={typeof value === "string" ? value : ""} onChange={change} />
        : <div className="localized-inputs">{(["ja", "en"] as const).map(lang => <label key={lang}><span>{name}.{lang}</span>
          <EditorTextInput multiline={field.multiline} value={typeof localized[lang] === "string" ? localized[lang] : ""} onChange={text => {
            const next = { ...localized, [lang]: text }
            change(!field.required && !next.ja && !next.en ? undefined : next)
          }} />
        </label>)}</div>}
    </fieldset>
  }

  const activityId = field.key === "activityId" && typeof value === "string" ? value : ""
  const activityTitle = activityId ? activityTitles?.get(activityId) : undefined

  return <label className="form-field">{label}
    {field.kind === "select" ? <span className="select-wrap"><select value={typeof value === "string" ? value : ""} onChange={event => change(event.target.value)}>
      {!field.required && <option value="">(omit)</option>}
      {field.options?.map(option => <option key={option} value={option}>{option}</option>)}
    </select><ChevronDown /></span>
      : field.key === "activityId" && activityTitles ? <>
        <input list={activityListId} value={activityId} placeholder={field.placeholder} onChange={event => change(event.target.value)} />
        {activityId && <small className={activityTitle ? "activity-reference-preview" : "activity-reference-preview missing"}>
          {activityTitle ? <>关联活动：<strong>{activityTitle}</strong></> : "activities.yaml 中没有匹配的活动标题"}
        </small>}
      </>
      : field.multiline ? <textarea rows={3} value={typeof value === "string" ? value : ""} onChange={event => change(event.target.value)} />
        : <input data-url-field={field.kind === "url" ? name : undefined} list={field.key === "staffId" ? "staff-ids" : undefined} type={field.kind === "url" ? "url" : "text"} placeholder={field.placeholder} value={typeof value === "string" ? value : ""} onChange={event => change(event.target.value)} />}
  </label>
}

function CastMembersEditor({ record, onChange, performers, performances = [] }: {
  record: RecordValue
  onChange: (next: RecordValue) => void
  performers: Performer[]
  performances?: ActivityReference["castPerformances"]
}) {
  const [expanded, setExpanded] = useState<number | null>(null)
  const members: unknown[] = Array.isArray(record.members) ? record.members : []
  const update = (next: unknown[]) => onChange({ ...record, members: next })
  const all = record.defaultPerformances === "all"
  const labels = new Map(performers.map(({ id, name }) => [id, `${localizedLabel(name)} · ${id}`]))
  const ids = new Map([...labels].map(([id, label]) => [label, id]))
  const knownKeys = new Set(performances.map(performance => performance.key))

  return <section className="resource-complex-field cast-members">
    <div className="resource-field-heading">
      <strong>出演人员（{members.length}）</strong>
      <button type="button" className="secondary-button" onClick={() => update([...members, { performerId: "" }])}><Plus /> 添加出演者</button>
    </div>
    <datalist id="cast-performer-ids">{[...labels].map(([id, label]) =>
      <option key={id} value={label} />
    )}</datalist>
    {members.map((item, index) => {
      const member = isRecord(item) ? item : {}
      const performerId = String(member.performerId ?? "")
      const selected = Array.isArray(member.performances) ? member.performances as string[] : undefined
      const summary = selected ? selected.length ? `${selected.length} 个指定场次` : "无关联场次" : all ? "全部场次" : "待指定场次"
      const updateMember = (next: RecordValue) => update(members.map((current, position) => position === index ? next : current))
      const assign = (keys?: string[]) => {
        const next = { ...member }
        if (keys) next.performances = keys
        else delete next.performances
        updateMember(next)
      }
      const move = (target: number) => {
        const next = [...members]
        next.splice(index, 1)
        next.splice(target, 0, item)
        update(next)
        setExpanded(target)
      }
      return <div className="cast-member" key={index}>
        <div className="cast-member-row">
          <input className="resource-text-input" list="cast-performer-ids" aria-label={`第 ${index + 1} 位出演者`}
            placeholder="搜索已登记的姓名或 ID" value={labels.get(performerId) ?? performerId}
            onChange={event => updateMember({ ...member, performerId: ids.get(event.target.value) ?? event.target.value })} />
          <button type="button" className="quiet-button" aria-expanded={expanded === index}
            aria-label={`第 ${index + 1} 位出演者的角色与场次`}
            onClick={() => setExpanded(expanded === index ? null : index)}>
            {expanded === index ? <ChevronUp /> : <ChevronDown />} {summary}
          </button>
        </div>
        {expanded === index && <div className="cast-member-details">
          <FieldEditor field={{ key: "role", kind: "archiveText" }} path="" record={member} onChange={updateMember} />
          <fieldset className="cast-performance-options">
            <legend>演出场次 · {summary}</legend>
            <div className="cast-member-actions">
              <button type="button" className="quiet-button" disabled={!selected} onClick={() => assign()}>沿用名单默认</button>
              <button type="button" className="quiet-button" disabled={selected?.length === 0} onClick={() => assign([])}>设为无关联场次</button>
            </div>
            {performances.length === 0 && <p className="empty-copy">请先保存带有场次 ID 或开演时间的日程。</p>}
            {performances.map(({ key, title }) => {
              const checked = selected ? selected.includes(key) : all
              return <label key={key}><input type="checkbox" checked={checked} onChange={event => {
                const current = selected ?? (all ? performances.map(item => item.key) : [])
                assign(event.target.checked ? [...current, key] : current.filter(value => value !== key))
              }} />{title}</label>
            })}
            {selected?.filter(key => !knownKeys.has(key)).map((key, position) =>
              <button key={position} type="button" className="quiet-button" onClick={() => assign(selected.filter(value => value !== key))}>移除未匹配场次 {String(key)}</button>
            )}
          </fieldset>
          <div className="cast-member-actions">
            <button type="button" className="quiet-button" disabled={index === 0} onClick={() => move(index - 1)}><ChevronUp /> 上移</button>
            <button type="button" className="quiet-button" disabled={index === members.length - 1} onClick={() => move(index + 1)}><ChevronDown /> 下移</button>
            <button type="button" className="quiet-button danger-icon" onClick={() => {
              update(members.filter((_, position) => position !== index))
              setExpanded(null)
            }}><Trash2 /> 移除出演者</button>
          </div>
        </div>}
      </div>
    })}
  </section>
}

function ResourceLinkEditor({ value, path, onChange }: { value: unknown; path: string; onChange: (next: unknown) => void }) {
  const objectMode = isRecord(value)
  const details = objectMode ? value : { url: typeof value === "string" ? value : "" }
  return <div className="resource-link-editor">
    <div className="resource-mode-buttons resource-text-mode">
      <button type="button" className={!objectMode ? "selected" : ""} onClick={() => onChange(String(details.url ?? ""))}>URL only</button>
      <button type="button" className={objectMode ? "selected" : ""} onClick={() => onChange(details)}>URL + details</button>
    </div>
    {objectMode ? <div className="resource-fields">{RESOURCE_LINK_FIELDS.map(field => <FieldEditor key={field.key} field={field} path={path} record={details} onChange={onChange} />)}</div>
      : <label className="form-field"><span>{path} <em className="required">required</em></span><input data-url-field={path} type="url" value={typeof value === "string" ? value : ""} onChange={event => onChange(event.target.value)} /></label>}
  </div>
}

async function fetchEntries(key: ResourceDocumentKey): Promise<ResourceResponse> {
  const response = await fetch(`/__activity-editor/data/${key}`, { cache: "no-store" })
  const result = await response.json() as ResourceResponse
  if (!response.ok) throw new Error(result.error ?? "读取失败")
  return result
}

export default function ResourceEditorApp({ documentKey, active }: { documentKey: ResourceDocumentKey; active: boolean }) {
  const schema = RESOURCE_EDITOR_DOCUMENTS[documentKey]
  const [entries, setEntries] = useState<RecordValue[]>([])
  const [savedEntries, setSavedEntries] = useState<RecordValue[]>([])
  const [revision, setRevision] = useState("")
  const [activityReferences, setActivityReferences] = useState<ActivityReference[]>([])
  const [profileReferences, setProfileReferences] = useState<(Performer | StaffProfile)[]>([])
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("")
  const contentRef = useRef<HTMLElement>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const savingRef = useRef(false)
  const [message, setMessage] = useState("")
  const [showYaml, setShowYaml] = useState(false)
  const dirty = JSON.stringify(entries) !== JSON.stringify(savedEntries)
  const selected = entries[selectedIndex]
  const activityTitles = useMemo(() => new Map(activityReferences.map(activity => [activity.id, localizedLabel(activity.title)])), [activityReferences])
  const referencesById = useMemo(() => new Map(activityReferences.map(activity => [activity.id, activity])), [activityReferences])
  const sortedReferences = useMemo(() => [...activityReferences].sort(compareEditorActivities), [activityReferences])
  const activityIds = useMemo(() => activityReferences.map(activity => activity.id), [activityReferences])
  const profileIds = useMemo(() => new Set(profileReferences.map(profile => profile.id)), [profileReferences])
  const staffNames = useMemo(() => new Map(profileReferences.map(profile => [profile.id, localizedSearchText(profile.name)])), [profileReferences])
  const hasRoster = documentKey === "activity-casts" || documentKey === "activity-staff"
  const hasActivityReference = documentKey === "activity-resources" || hasRoster
  const activityListId = `${documentKey}-activity-ids`
  const selectedActivityId = hasActivityReference ? String(selected?.activityId ?? "") : ""
  const selectedActivityTitle = activityTitles.get(selectedActivityId)
  const unknownFields = selected ? unknownFieldNames(selected, schema.fields) : []
  const issues = useMemo(() => validateResourceDocument(
    documentKey, entries, hasActivityReference ? new Set(activityIds) : undefined, referencesById,
    hasRoster ? profileIds : undefined,
  ), [documentKey, entries, hasActivityReference, hasRoster, activityIds, referencesById, profileIds])
  const selectedIssues = issues.filter(issue => issue.path === `${documentKey}[${selectedIndex}]` || issue.path.startsWith(`${documentKey}[${selectedIndex}].`))
  function locateUrl(index: number, field: string) {
    setSelectedIndex(index)
    requestAnimationFrame(() => {
      const input = contentRef.current?.querySelector<HTMLInputElement>(`[data-url-field="${field}"]`)
      input?.scrollIntoView({ block: "center" })
      input?.focus({ preventScroll: true })
    })
  }
  const isActivityResource = documentKey === "activity-resources"
  const visibleEntries = entries.map((entry, index) => ({ entry, index })).filter(({ entry }) => {
    const activity = referencesById.get(String(entry.activityId ?? ""))
    const linkLabels = Array.isArray(entry.links) ? entry.links.filter(isRecord).map(link => localizedSearchText(link.label)) : []
    const staffTerms = documentKey === "activity-staff" && Array.isArray(entry.credits)
      ? entry.credits.filter(isRecord).flatMap(credit => [
        credit.staffId, staffNames.get(String(credit.staffId)), localizedSearchText(credit.detail),
        ...(Array.isArray(credit.roles) ? credit.roles.map(localizedSearchText) : []),
      ]) : []
    return (!hasActivityReference || !category || activity?.category === category) &&
    [localizedSearchText(entry.title ?? entry.name), ...(Array.isArray(entry.aliases) ? entry.aliases : []), ...linkLabels, String(entry.id ?? ""), String(entry.activityId ?? ""), String(entry.performance ?? ""), activitySearchText(activity),
      String(entry.kind ?? ""), String(entry.platform ?? ""), String(entry.date ?? entry.publicationDate ?? ""), ...resourceLinkDates(entry), ...staffTerms, ...resourceUrls(entry).map(link => link.url)]
      .join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  })
  const activityGroups = isActivityResource ? groupActivityResourceEntries(visibleEntries, referencesById) : []

  useEffect(() => {
    let cancelled = false
    void fetchEntries(documentKey).then(payload => {
      if (cancelled) return
      setEntries(payload.entries)
      setSavedEntries(structuredClone(payload.entries))
      setRevision(payload.revision)
      setActivityReferences(payload.activityReferences ?? [])
      setProfileReferences(payload.performerReferences ?? payload.staffReferences ?? [])
      setSelectedIndex(0)
    }).catch(error => { if (!cancelled) setMessage(error instanceof Error ? error.message : "读取失败") })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [documentKey])

  useEditorAutoRefresh({
    documentKey, active, dirty, loading, saving, revision,
    fetchLatest: () => fetchEntries(documentKey),
    onRefresh: (payload) => {
      setActivityReferences(payload.activityReferences ?? [])
      setProfileReferences(payload.performerReferences ?? payload.staffReferences ?? [])
      if (payload.revision === revision) return
      setEntries(payload.entries)
      setSavedEntries(structuredClone(payload.entries))
      setRevision(payload.revision)
      setSelectedIndex(index => Math.min(index, Math.max(0, payload.entries.length - 1)))
      setMessage("磁盘内容已更新，自动载入最新版本。")
    },
  })
  useUnsavedChanges(dirty)

  const load = async () => {
    if (savingRef.current) return
    if (dirty && !window.confirm("放弃尚未保存的修改并载入磁盘版本吗？")) return
    setLoading(true)
    try {
      const payload = await fetchEntries(documentKey)
      setEntries(payload.entries)
      setSavedEntries(structuredClone(payload.entries))
      setRevision(payload.revision)
      setActivityReferences(payload.activityReferences ?? [])
      setProfileReferences(payload.performerReferences ?? payload.staffReferences ?? [])
      setSelectedIndex(index => Math.min(index, Math.max(0, payload.entries.length - 1)))
      setMessage("")
    } catch (error) { setMessage(error instanceof Error ? error.message : "读取失败") }
    finally { setLoading(false) }
  }

  const save = async () => {
    if (issues.length || loading || savingRef.current) return
    savingRef.current = true
    setSaving(true)
    try {
      const latest = await fetchEntries(documentKey)
      if (latest.revision !== revision) throw new Error("磁盘文件在编辑期间发生变化。当前输入仍在表单中；请先比较差异，确认后再重新载入，避免覆盖他人的修改。")
      const response = await fetch(`/__activity-editor/data/${documentKey}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries, revision: latest.revision }),
      })
      const payload = await response.json() as { revision?: string; error?: string }
      if (!response.ok || !payload.revision) throw new Error(payload.error ?? "保存失败")
      setRevision(payload.revision)
      setSavedEntries(structuredClone(entries))
      setMessage(`已安全写入 src/data/${schema.filename}`)
    } catch (error) { setMessage(error instanceof Error ? error.message : "保存失败") }
    finally { savingRef.current = false; setSaving(false) }
  }

  const updateSelected = (next: RecordValue) => {
    setMessage("")
    setEntries(current => current.map((entry, index) => index === selectedIndex ? next : entry))
  }
  const appendLink = () => {
    if (!selected || saving || loading) return
    const links = Array.isArray(selected.links) ? selected.links : []
    const field = schema.fields.find(item => item.key === "links")
    if (!field?.item) return
    updateSelected({ ...selected, links: [...links, createFieldValue(field.item)] })
    locateUrl(selectedIndex, `links[${links.length}].url`)
  }
  const add = (activityId?: string, performance?: string) => {
    const entry = schema.create()
    if (isActivityResource && activityId) entry.activityId = activityId
    if (performance) entry.performance = performance
    setEntries(current => [...current, entry])
    setSelectedIndex(entries.length)
    setQuery("")
    if (!activityId) setCategory("")
    contentRef.current?.scrollTo({ top: 0 })
    setMessage("")
  }
  const duplicate = () => { if (!selected) return; setEntries(current => [...current.slice(0, selectedIndex + 1), structuredClone(selected), ...current.slice(selectedIndex + 1)]); setSelectedIndex(selectedIndex + 1); setMessage("") }
  const remove = () => {
    if (!selected || !window.confirm("删除当前条目吗？保存前可重新载入撤销。")) return
    setEntries(current => current.filter((_, index) => index !== selectedIndex))
    setSelectedIndex(Math.max(0, Math.min(selectedIndex, entries.length - 2)))
    setMessage("")
  }

  const entryButton = ({ entry, index }: { entry: RecordValue; index: number }) => <button type="button" key={index}
    className={`${index === selectedIndex ? "active" : ""}${isActivityResource ? " resource-list-entry" : ""}`}
    onClick={() => setSelectedIndex(index)}>
    {isActivityResource ? <span className="resource-list-copy">
      <span className="resource-list-heading"><strong>{localizedLabel(entry.title) || "未命名资源"}</strong><b className="resource-kind-badge">{String(entry.kind || "unset")}</b></span>
      <small className="resource-list-meta">{[resourceDateLabel(entry), entry.platform].filter(Boolean).join(" · ")}</small>
    </span> : <span><strong>{localizedLabel(entry.title ?? entry.name) || activityTitles.get(String(entry.activityId)) || "未命名记录"}</strong><small>{String(entry.id ?? entry.activityId ?? entry.date ?? entry.publicationDate ?? `#${index + 1}`)}</small></span>}
    {issues.some(issue => issue.path.startsWith(`${documentKey}[${index}]`)) && <AlertCircle className="error-icon" />}
  </button>

  return <div className="editor-shell">
    <header className="editor-header"><div><p>LOCAL CONTENT TOOL</p><h1>{schema.label} YAML 编辑器</h1><span>{schema.description}</span></div>
      <div className="header-actions">
        {isActivityResource && selected && <button type="button" className="secondary-button"
          disabled={loading || saving} onClick={appendLink}><Plus /> 添加链接</button>}
        <button type="button" className="reload-button" disabled={loading || saving} onClick={() => void load()}><RefreshCw /> 载入磁盘最新版本</button>
        <button type="button" className="primary-button" disabled={loading || !dirty || saving || issues.length > 0} onClick={() => void save()}><Save /> {saving ? "保存中…" : "保存 YAML"}</button>
      </div>
    </header>
    <div className="status-bar"><span className={dirty ? "dirty" : "saved"}>{dirty ? "有未保存修改" : "内容已同步"}</span><span className={issues.length ? "errors" : "valid"}>{issues.length ? `${issues.length} 个错误` : "校验通过"}</span><strong>src/data/{schema.filename}</strong></div>
    <main className="editor-layout"><aside className="activity-sidebar">
      <div className="sidebar-tools">
        <label className="search-field"><Search /><input aria-label="搜索资源" value={query} placeholder={documentKey === "activity-staff" ? "搜索活动、人员、机构或职务" : isActivityResource ? "搜索活动、资源、日期、ID 或 URL" : "搜索标题、ID 或日期"} onChange={event => setQuery(event.target.value)} /></label>
        {hasActivityReference && (
          <span className="select-wrap"><select aria-label="活动类别" value={category} onChange={event => setCategory(event.target.value)}>
            <option value="">全部活动类别</option>
            {ACTIVITY_CATEGORY_ORDER.map(value => <option key={value}>{value}</option>)}
          </select><ChevronDown aria-hidden="true" /></span>
        )}
        {isActivityResource && <p className="sidebar-sort-note">按活动分组 · 最早场次从新到旧</p>}
      </div>
      <div className="sidebar-title"><span>{visibleEntries.length} / {entries.length} 条记录</span><button type="button" disabled={loading || saving} onClick={() => add()}><Plus /> 新建</button></div>
      <nav className="activity-list" aria-label="记录列表">
        {isActivityResource ? activityGroups.map(group => <section className="resource-activity-group" key={group.activityId} aria-label={localizedLabel(group.activity?.title) || group.activityId || "未选择活动"}>
          <div className="resource-activity-group-heading">
            <h3>{localizedLabel(group.activity?.title) || group.activityId || "未选择活动"}</h3>
            <p>{[activityDateLabel(group.activity), group.activity?.category, `${group.entries.length} 条资源`].filter(Boolean).join(" · ")}</p>
          </div>
          {[...new Set(group.entries.map(item => String(item.entry.performance ?? "")))].sort().reverse().map(key => <div key={key}>
            {key && <div className="resource-activity-group-heading">
              <h4>{group.activity?.performances?.find(item => item.key === key)?.title ?? key}</h4>
              <button type="button" className="resource-group-add" disabled={loading || saving} onClick={() => add(group.activityId, key)}><Plus /> 为本回添加资料</button>
            </div>}
            {group.entries.filter(item => String(item.entry.performance ?? "") === key).map(entryButton)}
          </div>)}
          {group.activityId && <div className="resource-group-actions">
            <button type="button" className="resource-group-add" disabled={loading || saving}
              aria-label={`为${localizedLabel(group.activity?.title) || group.activityId}添加资料`}
              onClick={() => add(group.activityId)}><Plus /> 添加资料</button>
          </div>}
        </section>) : visibleEntries.map(entryButton)}
        {!visibleEntries.length && <p className="empty-copy">没有匹配的记录，请调整搜索或筛选。</p>}
      </nav>
    </aside><section className="editor-content" ref={contentRef}>
      {loading ? <div className="center-state"><RefreshCw className="spin" /> 正在读取 YAML…</div> : selected ? <>
        <div className={`record-heading${documentKey === "activity-resources" ? " activity-resource-record-heading" : ""}`}><div>
          {documentKey === "activity-resources" ? <>
            <div className="record-eyebrow"><span>{schema.label}</span><b className="resource-kind-badge">{String(selected.kind || "unset")}</b></div>
            <h2>{selectedActivityTitle || selectedActivityId || "未选择活动"}</h2>
            <p className="record-resource-title">{localizedLabel(selected.title) || "未命名资源"}</p>
          </> : <><span>{schema.label}</span><h2>{localizedLabel(selected.title ?? selected.name) || selectedActivityTitle || "未命名记录"}</h2></>}
          <RecordId id={selected.id} fallback={selectedActivityId || `#${selectedIndex + 1}`} />
        </div>
          <div><button type="button" className="secondary-button" onClick={duplicate}><Copy /> 复制</button><button type="button" className="danger-button" onClick={remove}><Trash2 /> 删除</button></div>
        </div>
        <section className="editor-section"><div className="section-heading"><div><h2>记录字段</h2><p>字段名称对应 YAML；optional 留空时会省略。嵌套项目可添加、删除和调整顺序。</p>
          {isActivityResource && <p>title 是合集名称（如本人、官方、事务所、其他演员）；links[].label 是每条链接的具体内容概括，只有一条链接时也会显示。</p>}
        </div></div>
          {documentKey === "activity-staff" && <datalist id="staff-ids">{profileReferences.map(profile => <option key={profile.id} value={profile.id} label={localizedLabel(profile.name)} />)}</datalist>}
          {hasActivityReference && <datalist id={activityListId}>{sortedReferences.map(activity => <option value={activity.id} label={`${localizedLabel(activity.title) || activity.id} · ${activityDateLabel(activity)}`} key={activity.id} />)}</datalist>}
          <div className={documentKey === "daily-posts" ? "resource-fields daily-post-fields" : "resource-fields"} key={selectedIndex}>{schema.fields.map(field => isActivityResource && field.key === "title"
            ? <ActivityResourceTitleEditor key={`title-${selectedIndex}`} value={selected.title} onChange={title => updateSelected({ ...selected, title })}>
              <FieldEditor field={field} path="" record={selected} onChange={updateSelected} />
            </ActivityResourceTitleEditor>
            : isActivityResource && field.key === "performance" ? <label className="form-field" key={field.key}>
              <span>performance — 所属回数 <em className="optional">optional</em></span>
              <select value={String(selected.performance ?? "")} onChange={event => {
                const next = { ...selected }
                if (event.target.value) next.performance = event.target.value
                else delete next.performance
                updateSelected(next)
              }}>
                <option value="">节目整体（不关联特定回数）</option>
                {Boolean(selected.performance) && !referencesById.get(selectedActivityId)?.performances?.some(item => item.key === selected.performance) && <option value={String(selected.performance)}>未匹配：{String(selected.performance)}</option>}
                {referencesById.get(selectedActivityId)?.performances?.map(item => <option key={item.key} value={item.key}>{item.title}</option>)}
              </select>
            </label>
            : documentKey === "activity-casts" && field.key === "defaultPerformances" ? <label className="form-field" key={field.key}>
              <span>名单默认场次</span>
              <select value={String(selected.defaultPerformances ?? "")} onChange={event => {
                const next = { ...selected }
                if (event.target.value === "all") next.defaultPerformances = "all"
                else delete next.defaultPerformances
                updateSelected(next)
              }}>
                <option value="">逐人指定</option>
                <option value="all">全部场次</option>
              </select>
            </label>
            : documentKey === "activity-casts" && field.key === "members"
              ? <CastMembersEditor key={field.key} record={selected} onChange={updateSelected}
                performers={profileReferences} performances={referencesById.get(selectedActivityId)?.castPerformances} />
              : <FieldEditor key={field.key} field={field} path="" record={selected} onChange={updateSelected}
              onAppend={isActivityResource && field.key === "links" ? appendLink : undefined}
              activityTitles={activityTitles} activityListId={hasActivityReference ? activityListId : undefined} />)}</div>
        </section>
        {unknownFields.length > 0 && <section className="editor-section warning-section"><h2>尚未配置的字段</h2><p>这些字段会原样保留，但尚无专用输入框：{unknownFields.join(", ")}</p></section>}
        <section className="editor-section yaml-section"><button type="button" className="yaml-toggle" onClick={() => setShowYaml(value => !value)}><FileCode2 /> YAML 预览 {showYaml ? <ChevronUp /> : <ChevronDown />}</button>{showYaml && <pre>{stringify(selected, { lineWidth: 0, defaultStringType: "QUOTE_DOUBLE" })}</pre>}</section>
      </> : <div className="center-state">请选择或新建一条记录</div>}
    </section></main>
    {(message || selectedIssues.length > 0) && <aside className="notification-stack" aria-live="polite" aria-label="编辑器通知">
      {message && <div className="message-toast">{message}</div>}
      {selectedIssues.length > 0 && <div className="issue-panel">
        <div className="issue-panel-heading"><AlertCircle /><strong>当前条目有 {selectedIssues.length} 条校验提示</strong></div>
        <div className="issue-list">{selectedIssues.map((issue, index) => {
          const field = issue.path.replace(`${documentKey}[${selectedIndex}].`, "")
          const other = issue.duplicate
          return <div className="error" key={`${issue.path}-${index}`}><AlertCircle /><span>
            <strong>{field}</strong>{issue.message}
            {other && <div className="duplicate-actions">
              <button type="button" onClick={() => locateUrl(selectedIndex, field)}>定位此处</button>
              <button type="button" onClick={() => locateUrl(other.index, other.field)}>
                查看另一处{other.index !== selectedIndex && ` · ${localizedLabel(entries[other.index]?.title)}`}
              </button>
            </div>}
          </span></div>
        })}</div>
      </div>}
    </aside>}
  </div>
}
