import { StrictMode, useRef, useState } from "react"
import { ArrowLeft, LayoutGrid } from "lucide-react"
import { createRoot } from "react-dom/client"
import ActivityEditorApp from "./ActivityEditorApp"
import ResourceEditorApp from "./ResourceEditorApp"
import VenueEditorApp from "./VenueEditorApp"
import { RESOURCE_DOCUMENT_KEYS, RESOURCE_EDITOR_DOCUMENTS, type ResourceDocumentKey } from "./resourceEditorSchema"
import "./editor.css"

type EditorKey = "activities" | "venues" | ResourceDocumentKey
const groups: Record<EditorKey, string> = {
  activities: "活动",
  "activity-resources": "活动",
  "activity-casts": "活动",
  "activity-staff": "活动",
  performers: "人员与场馆",
  staff: "人员与场馆",
  venues: "人员与场馆",
  "daily-posts": "社交动态",
  "archived-accounts": "社交动态",
  magazines: "出版与节目",
  notes: "出版与节目",
  programs: "出版与节目",
}
const keys = Object.keys(groups) as EditorKey[]
const groupNames = [...new Set(Object.values(groups))]

function label(key: EditorKey) {
  if (key === "activities") return "Activities"
  if (key === "venues") return "Venues"
  return RESOURCE_EDITOR_DOCUMENTS[key].label
}

function EditorWorkspace() {
  const [active, setActive] = useState<EditorKey>("activities")
  const [previous, setPrevious] = useState<EditorKey>()
  const directory = useRef<HTMLDivElement>(null)

  function select(key: EditorKey) {
    directory.current?.hidePopover()
    if (key === active) return
    setPrevious(active)
    setActive(key)
  }

  function tabs(group: string) {
    return keys.filter(key => groups[key] === group).map(key =>
      <button type="button" key={key} className={key === active ? "active" : ""}
        aria-current={key === active ? "page" : undefined} onClick={() => select(key)}>{label(key)}</button>
    )
  }

  return <>
    <nav className="workspace-tabs" aria-label="YAML 文件切换">
      <button type="button" className="directory-toggle" popoverTarget="editor-directory">
        <LayoutGrid />全部栏目
      </button>
      <div ref={directory} id="editor-directory" className="editor-directory" popover="auto">
        {groupNames.map(group => <section key={group}>
          <h2>{group}</h2>
          {tabs(group)}
        </section>)}
      </div>
      <div className="group-tabs" role="group" aria-label={groups[active]}>{tabs(groups[active])}</div>
      {previous && groups[previous] !== groups[active] &&
        <button type="button" className="previous-editor" onClick={() => select(previous)}>
          <ArrowLeft />{label(previous)}
        </button>}
    </nav>
    <div className="workspace-panel" hidden={active !== "activities"}><ActivityEditorApp active={active === "activities"} /></div>
    <div className="workspace-panel" hidden={active !== "venues"}><VenueEditorApp active={active === "venues"} /></div>
    {RESOURCE_DOCUMENT_KEYS.map(key => <div className="workspace-panel" key={key} hidden={active !== key}><ResourceEditorApp documentKey={key} active={active === key} /></div>)}
  </>
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <EditorWorkspace />
  </StrictMode>
)
