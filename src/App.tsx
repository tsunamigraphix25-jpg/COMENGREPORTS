import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Activity, AlertTriangle, ArrowDownToLine, BarChart3, CalendarDays, Check, CheckCircle2, ChevronDown, CircleDot, ClipboardList, FileText, Filter, Layers3, MapPin, Network, Plus, RadioTower, Search, Send, ShieldCheck, Users, X } from "lucide-react";
import { Asset, nokiaTeams, huaweiTeams, provinces, Status, Project } from "./data";
import { supabase } from "./supabase";
import type { Profile } from "./AuthGate";
import "./styles.css";

type Challenge = { id: string; project: Project; assetId: string; siteName: string; province: string; category: string; description: string; action: string; raisedBy: string; week: string; };
type Log = { id: string; project: Project; assetId: string; assetName: string; status: Status; progress: number; team: string; province: string; coordinator: string; week: string; updatedAt: string; };
const today = new Date().toISOString().slice(0,10);
const monday = (date: string) => { const d = new Date(date+"T12:00:00"); const day = d.getDay() || 7; d.setDate(d.getDate()-day+1); return d.toISOString().slice(0,10); };
const weekLabel = (date: string) => { const start = new Date(monday(date)+"T12:00:00"); const end = new Date(start); end.setDate(end.getDate()+6); return start.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})+" – "+end.toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"}); };
const statusFor = (s: string): Status => s === "Completed" || s === "WIP" || s === "On Hold" ? s : "Not Started";
const count = (assets: Asset[], status: Status) => assets.filter(a=>a.status===status).length;

export default function App({ profile }: { profile: Profile }) {
  const [assets,setAssets] = useState<Asset[]>([]);
  const [registeredAssets,setRegisteredAssets] = useState<Asset[]>([]);
  const [logs,setLogs] = useState<Log[]>([]);
  const [challenges,setChallenges] = useState<Challenge[]>([]);
  const [loadingData,setLoadingData] = useState(true);
  const [saving,setSaving] = useState(false);
  const [page,setPage] = useState("Overview");
  const [project,setProject] = useState<"All"|"Huawei"|"Nokia">("All");
  const [week,setWeek] = useState(today);
  const [query,setQuery] = useState("");
  const [filterProject,setFilterProject] = useState<"All"|"Huawei"|"Nokia">("All");
  const [assetId,setAssetId] = useState("");
  const [formProject,setFormProject] = useState<Project>(profile.project);
  const [status,setStatus] = useState<Status>("WIP");
  const [progress,setProgress] = useState("50");
  const [team,setTeam] = useState("");
  const coordinator = profile.full_name;
  const [challengeText,setChallengeText] = useState("");
  const [category,setCategory] = useState("Access / permits");
  const [action,setAction] = useState("");
  const [notice,setNotice] = useState("");
  const [challengeProject,setChallengeProject] = useState<Project>(profile.project);
  const [challengeAsset,setChallengeAsset] = useState("");
  const challengeBy = profile.full_name;

  const loadCloudData = async () => {
    setLoadingData(true);
    const [assetResult, updateResult, challengeResult, profileResult] = await Promise.all([
      supabase.from("assets").select("*").order("project").order("name"),
      supabase.from("weekly_updates").select("*").order("reporting_week").order("created_at"),
      supabase.from("challenges").select("*").order("created_at"),
      supabase.from("profiles").select("id, full_name")
    ]);
    const loadError = assetResult.error || updateResult.error || challengeResult.error || profileResult.error;
    if (loadError) {
      setNotice("Cloud data could not be loaded: " + loadError.message);
      setLoadingData(false);
      return;
    }
    const assetRows = assetResult.data || [];
    const profileNames = new Map((profileResult.data || []).map((p: any) => [p.id, p.full_name]));
    const assetMap = new Map(assetRows.map((a: any) => [a.id, a]));
    const mappedLogs: Log[] = (updateResult.data || []).map((u: any) => {
      const a: any = assetMap.get(u.asset_id);
      return {
        id: u.id, project: u.project, assetId: u.asset_id, assetName: a?.name || u.asset_id,
        status: statusFor(u.status), progress: Number(u.progress), team: u.team || "",
        province: a?.province || "", coordinator: profileNames.get(u.coordinator_id) || "Coordinator",
        week: u.reporting_week, updatedAt: u.created_at
      };
    });
    const latestByAsset = new Map<string, Log>();
    for (const item of mappedLogs) latestByAsset.set(item.assetId, item);
    const baseAssets: Asset[] = assetRows.map((a: any) => ({
      id: a.id, project: a.project, name: a.name, province: a.province || "",
      location: a.location || "", status: statusFor(a.status),
      progress: Number(a.progress), team: a.team || "", detail: a.detail || ""
    }));
    const mappedAssets: Asset[] = baseAssets.map((a) => {
      const latest = latestByAsset.get(a.id);
      return latest ? { ...a, status: latest.status, progress: latest.progress, team: latest.team } : a;
    });
    const mappedChallenges: Challenge[] = (challengeResult.data || []).map((c: any) => {
      const a: any = c.asset_id ? assetMap.get(c.asset_id) : null;
      return {
        id: c.id, project: c.project, assetId: c.asset_id || "General",
        siteName: a?.name || "General project issue", province: a?.province || "Multiple",
        category: c.category, description: c.description, action: c.action_required || "",
        raisedBy: profileNames.get(c.raised_by) || "Coordinator", week: c.reporting_week
      };
    });
    setRegisteredAssets(baseAssets);
    setAssets(mappedAssets);
    setLogs(mappedLogs);
    setChallenges(mappedChallenges);
    setLoadingData(false);
  };

  useEffect(() => { void loadCloudData(); }, []);

  const visibleAssets = useMemo(()=>assets.filter(a=>project==="All"||a.project===project),[assets,project]);
  const stats = useMemo(()=>({total:visibleAssets.length,done:count(visibleAssets,"Completed"),wip:count(visibleAssets,"WIP"),hold:count(visibleAssets,"On Hold"),remaining:visibleAssets.filter(a=>a.status==="Not Started"||a.status==="WIP"||a.status==="On Hold").length}),[visibleAssets]);
  const filtered = useMemo(()=>assets.filter(a=>(filterProject==="All"||a.project===filterProject)&&[a.id,a.name,a.province,a.location,a.team].join(" ").toLowerCase().includes(query.toLowerCase())),[assets,filterProject,query]);
  const selected = assets.find(a=>a.id===assetId);
  const reportChallenges = challenges.filter(c=>c.week===monday(week)&&(project==="All"||c.project===project));
  const reportLogs = logs.filter(l=>l.week===monday(week)&&(project==="All"||l.project===project));
  const reportAssets = useMemo(()=>registeredAssets.map(seed=>{
    const history=logs.filter(l=>l.assetId===seed.id&&l.week<=monday(week)).sort((a,b)=>a.week.localeCompare(b.week)||a.updatedAt.localeCompare(b.updatedAt));
    const latest=history[history.length-1];
    return latest?{...seed,status:latest.status,progress:latest.progress,team:latest.team}:seed;
  }),[registeredAssets,logs,week]);
  const reportVisibleAssets = reportAssets.filter(a=>project==="All"||a.project===project);
  const reportStats = {total:reportVisibleAssets.length,done:count(reportVisibleAssets,"Completed"),wip:count(reportVisibleAssets,"WIP"),hold:count(reportVisibleAssets,"On Hold"),remaining:reportVisibleAssets.filter(a=>a.status!=="Completed").length};
  const reportByProvince = provinces.map(p=>({province:p,items:reportVisibleAssets.filter(a=>a.province.split(" / ").includes(p)||a.province===p)})).filter(x=>x.items.length);
  const byProvince = useMemo(()=>provinces.map(p=>({province:p,items:visibleAssets.filter(a=>a.province.split(" / ").includes(p)||a.province===p)})).filter(x=>x.items.length),[visibleAssets]);

  const openUpdate = (id: string) => { const a=assets.find(x=>x.id===id); if(!a)return; setAssetId(id); setFormProject(a.project); setStatus(a.status); setProgress(String(a.progress)); setTeam(a.team);  setPage("Update"); };
  const saveUpdate = async () => {
    if(!selected){setNotice("Select a site or link first.");return;}
    if(selected.project !== profile.project){setNotice("Your account can only submit updates for "+profile.project+".");return;}
    const value=Math.max(0,Math.min(100,Number(progress)||0));
    const normalized=status==="Completed"?100:value;
    setSaving(true);
    const { error: updateError } = await supabase.from("weekly_updates").upsert({
      asset_id: selected.id, project: selected.project, reporting_week: monday(week),
      status, progress: normalized, team, coordinator_id: profile.id, notes: ""
    }, { onConflict: "asset_id,reporting_week" });
    if(updateError){setSaving(false);setNotice("Weekly update was not saved: "+updateError.message);return;}
    if(challengeText.trim()){
      const { error: challengeError } = await supabase.from("challenges").insert({
        project: selected.project, asset_id: selected.id, reporting_week: monday(week),
        category, description: challengeText.trim(), action_required: action.trim(),
        raised_by: profile.id
      });
      if(challengeError){setSaving(false);await loadCloudData();setNotice("Update saved, but its challenge could not be saved: "+challengeError.message);return;}
    }
    await loadCloudData();
    setSaving(false);setChallengeText("");setAction("");setNotice("Weekly update saved to the shared cloud workspace.");setPage("Overview");
  };
  const addChallenge = async () => {
    const a=assets.find(x=>x.id===challengeAsset);
    if(!challengeText.trim()){setNotice("Describe the challenge before saving.");return;}
    if(challengeProject !== profile.project){setNotice("Your account can only log challenges for "+profile.project+".");return;}
    setSaving(true);
    const { error } = await supabase.from("challenges").insert({
      project: challengeProject, asset_id: a?.id || null, reporting_week: monday(week),
      category, description: challengeText.trim(), action_required: action.trim(),
      raised_by: profile.id
    });
    if(error){setSaving(false);setNotice("Challenge was not saved: "+error.message);return;}
    await loadCloudData();
    setSaving(false);setChallengeText("");setAction("");setNotice("Challenge saved to the shared cloud workspace.");setPage("Challenges");
  };
  const nav=[["Overview",BarChart3],["Weekly Update",Plus],["Site & Link Register",Layers3],["Challenges",AlertTriangle],["Reports",FileText]] as const;
  const startReport=()=>{setPage("Reports");setTimeout(()=>window.print(),250);};

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Activity size={21}/></div><div><b>PROJECT PULSE</b><span>JOINT OPERATIONS REPORTING</span></div></div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>{nav.map(([label,Icon])=><button key={label} className={page===label||page==="Update"&&label==="Weekly Update"?"nav-item active":"nav-item"} onClick={()=>setPage(label==="Weekly Update"?"Update":label)}><Icon size={18}/><span>{label}</span>{label==="Challenges"&&challenges.length>0&&<i>{challenges.length}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={17}/><span>Shared cloud workspace<br/><small>{loadingData ? "Syncing records…" : "Supabase connected"}</small></span></div><div className="user-chip"><div className="avatar">{profile.full_name.split(" ").map(x=>x[0]).slice(0,2).join("")}</div><div><b>{profile.full_name}</b><span>{profile.project} Coordinator</span></div><ChevronDown size={15}/></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div><div className="eyebrow">PROJECT OPERATIONS / ZAMBIA</div><h1>{page==="Update"?"Weekly Update":page}</h1></div><div className="top-actions"><label className="week-picker"><CalendarDays size={16}/><input type="date" value={week} onChange={e=>setWeek(e.target.value)}/></label><button className="primary-btn" onClick={startReport}><FileText size={16}/> Generate report</button></div></header>
      {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice("")}><X size={15}/></button></div>}
      {page==="Overview"&&<div className="page-content">
        <section className="welcome-row"><div><div className="eyebrow">WEEKLY REPORTING PERIOD</div><h2>{weekLabel(week)}</h2><p>Track Huawei and Nokia delivery progress in one shared workspace.</p></div><div className="project-switch"><button className={project==="All"?"selected":""} onClick={()=>setProject("All")}>Combined</button><button className={project==="Huawei"?"selected":""} onClick={()=>setProject("Huawei")}>Huawei</button><button className={project==="Nokia"?"selected":""} onClick={()=>setProject("Nokia")}>Nokia</button></div></section>
        <section className="stat-grid">
          <Stat label="REGISTERED ASSETS" value={stats.total} note="Imported links & sites" icon={<Layers3/>}/>
          <Stat label="COMPLETED" value={stats.done} note={stats.total?Math.round(stats.done/stats.total*100)+"% of register":"No assets"} icon={<CheckCircle2/>} tone="green"/>
          <Stat label="WORK IN PROGRESS" value={stats.wip} note="Currently being worked" icon={<Activity/>} tone="blue"/>
          <Stat label="ON HOLD" value={stats.hold} note="Require follow-up" icon={<AlertTriangle/>} tone="amber"/>
          <Stat label="REMAINING" value={stats.remaining} note="Not yet completed" icon={<CircleDot/>}/>
        </section>
        <div className="content-grid"><section className="panel"><div className="panel-heading"><div><h3>Project performance</h3><p>Current status across the selected register</p></div><span className="live-dot">REGISTER</span></div>
          <div className="project-progress">{(["Huawei","Nokia"] as Project[]).filter(p=>project==="All"||p===project).map(p=>{const list=assets.filter(a=>a.project===p);const done=count(list,"Completed");const pct=list.length?Math.round(done/list.length*100):0;return <div className="project-line" key={p}><div className="project-line-title"><span className={p==="Huawei"?"huawei-icon":"nokia-icon"}>{p==="Huawei"?<RadioTower size={17}/>:<Network size={17}/>}</span><div><b>{p}</b><small>{list.length} {p==="Huawei"?"links":"sites"} registered</small></div><strong>{pct}%</strong></div><div className="progress-track"><div className={p==="Huawei"?"progress-fill huawei-fill":"progress-fill nokia-fill"} style={{width:pct+"%"}}/></div><div className="mini-stats"><span>{done} completed</span><span>{count(list,"WIP")} WIP</span><span>{count(list,"On Hold")} hold</span><span>{list.filter(a=>a.status==="Not Started").length} not started</span></div></div>})}</div>
          <div className="panel-footer"><span><MapPin size={15}/> Provincial coverage</span><b>{byProvince.length} provinces / regions</b></div>
          <div className="province-chips">{byProvince.map(p=><span key={p.province}>{p.province}<b>{p.items.length}</b></span>)}</div>
        </section>
        <section className="panel"><div className="panel-heading"><div><h3>Recent activity</h3><p>Latest recorded project updates</p></div><button className="text-btn" onClick={()=>setPage("Site & Link Register")}>View register</button></div>
          {logs.length===0?<div className="empty-state"><ClipboardList size={25}/><b>No updates submitted yet</b><span>Start by recording the first weekly site or link update.</span><button className="primary-btn" onClick={()=>setPage("Update")}>Add first update</button></div>:<div className="activity-list">{logs.slice(-5).reverse().map(l=><div className="activity-row" key={l.id}><div className="activity-dot"/><div><b>{l.assetName}</b><span>{l.project} · {l.coordinator} · {l.team}</span></div><StatusPill status={l.status}/></div>)}</div>}
        </section></div>
        <section className="panel quick-panel"><div><h3>Ready to submit this week's progress?</h3><p>Choose a registered site or link, update its status, and record any challenges.</p></div><button className="primary-btn" onClick={()=>setPage("Update")}><Plus size={17}/> Add weekly update</button></section>
      </div>}
      {(page==="Update"||page==="Weekly Update")&&<div className="page-content form-layout"><section className="panel form-panel"><div className="panel-heading"><div><h3>Record site / link progress</h3><p>One update per registered asset. Latest saved status appears in the dashboard.</p></div><span className="step-tag">01 / UPDATE</span></div>
        <div className="form-grid"><Field label="Project"><input readOnly value={profile.project}/></Field>
        <Field label="Coordinator"><input readOnly value={profile.full_name}/></Field>
        <Field label="Search & select site / link" wide><select value={assetId} onChange={e=>{setAssetId(e.target.value);const a=assets.find(x=>x.id===e.target.value);if(a){setFormProject(a.project);setTeam(a.team);setProgress(String(a.progress));setStatus(a.status);}}}><option value="">Choose from imported register…</option>{assets.filter(a=>a.project===profile.project).map(a=><option key={a.id} value={a.id}>{a.id} · {a.name}</option>)}</select></Field>
        <Field label="Province / region"><input readOnly value={selected?.province||"Auto-filled from selected asset"}/></Field>
        <Field label="District / location"><input readOnly value={selected?.location||"Auto-filled from selected asset"}/></Field>
        <Field label="Assigned team"><select value={team} onChange={e=>setTeam(e.target.value)}>{(selected?.project==="Nokia"?nokiaTeams:huaweiTeams).map(t=><option key={t}>{t}</option>)}</select></Field>
        <Field label="Current status"><select value={status} onChange={e=>{const s=e.target.value as Status;setStatus(s);if(s==="Completed")setProgress("100");}}><option>Not Started</option><option>WIP</option><option>On Hold</option><option>Completed</option></select></Field>
        <Field label="Progress (%)"><div className="progress-input"><input type="number" min="0" max="100" value={progress} onChange={e=>setProgress(e.target.value)}/><span>%</span></div></Field>
        <Field label="Reporting week"><input type="text" readOnly value={weekLabel(week)}/></Field></div>
        <div className="form-divider"/><div className="subheading"><div><h4>Challenges faced <span className="optional">OPTIONAL</span></h4><p>Attach a challenge to this site / link update.</p></div></div>
        <div className="form-grid"><Field label="Challenge category"><select value={category} onChange={e=>setCategory(e.target.value)}>{["Access / permits","Materials / logistics","Equipment","Technical","Personnel","Weather","EHS / safety","Client / stakeholder","Other"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Corrective action / support required"><input value={action} onChange={e=>setAction(e.target.value)} placeholder="Action taken or support needed"/></Field><Field label="Challenge description" wide><textarea value={challengeText} onChange={e=>setChallengeText(e.target.value)} placeholder="Describe the challenge and its impact on progress…" rows={3}/></Field></div>
        <div className="form-actions"><button className="secondary-btn" onClick={()=>setPage("Overview")}>Cancel</button><button className="primary-btn" disabled={!selected||saving||loadingData} onClick={saveUpdate}><Check size={17}/> Save weekly update</button></div>
      </section><aside className="side-note"><div className="note-icon"><ShieldCheck/></div><h3>Data validation</h3><p>Updates are attached to the original imported site or link ID. This helps avoid duplicate records and keeps the weekly history traceable.</p><ul><li>Site and link IDs stay unchanged</li><li>Province and location are auto-filled</li><li>Completed status sets progress to 100%</li><li>Latest update is reflected in the register</li></ul><div className="note-warning"><ShieldCheck size={16}/> Updates are saved to the shared Supabase workspace and are visible to authorised project users.</div></aside></div>}
      {page==="Site & Link Register"&&<div className="page-content"><section className="panel"><div className="register-toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search ID, site, province, location or team…"/></div><div className="filter-select"><Filter size={16}/><select value={filterProject} onChange={e=>setFilterProject(e.target.value as typeof filterProject)}><option>All</option><option>Huawei</option><option>Nokia</option></select></div><span className="result-count">{filtered.length} records</span></div><div className="table-wrap"><table><thead><tr><th>ASSET</th><th>PROJECT</th><th>PROVINCE</th><th>TEAM</th><th>STATUS</th><th>PROGRESS</th><th></th></tr></thead><tbody>{filtered.map(a=><tr key={a.id}><td><b>{a.name}</b><small>{a.id}</small></td><td><span className={a.project==="Huawei"?"project-label huawei-text":"project-label nokia-text"}>{a.project}</span></td><td>{a.province}</td><td>{a.team}</td><td><StatusPill status={a.status}/></td><td><div className="table-progress"><span>{a.progress}%</span><div className="progress-track"><div className="progress-fill" style={{width:a.progress+"%"}}/></div></div></td><td><button className="small-action" onClick={()=>openUpdate(a.id)}>Update</button></td></tr>)}</tbody></table></div></section></div>}
      {page==="Challenges"&&<div className="page-content"><section className="panel challenge-form"><div className="panel-heading"><div><h3>Log a project challenge</h3><p>Capture blockers, their impact and the assistance required.</p></div><span className="step-tag">ISSUE LOG</span></div><div className="form-grid"><Field label="Project"><input readOnly value={profile.project}/></Field><Field label="Raised by"><input readOnly value={profile.full_name}/></Field><Field label="Affected site / link" wide><select value={challengeAsset} onChange={e=>setChallengeAsset(e.target.value)}><option value="">General project issue</option>{assets.filter(a=>a.project===profile.project).map(a=><option key={a.id} value={a.id}>{a.id} · {a.name}</option>)}</select></Field><Field label="Category"><select value={category} onChange={e=>setCategory(e.target.value)}>{["Access / permits","Materials / logistics","Equipment","Technical","Personnel","Weather","EHS / safety","Client / stakeholder","Other"].map(c=><option key={c}>{c}</option>)}</select></Field><Field label="Corrective action / support required"><input value={action} onChange={e=>setAction(e.target.value)} placeholder="What is being done? What support is needed?"/></Field><Field label="Challenge description" wide><textarea rows={3} value={challengeText} onChange={e=>setChallengeText(e.target.value)} placeholder="Describe the challenge and its impact…"/></Field></div><div className="form-actions"><button className="primary-btn" disabled={saving||loadingData} onClick={addChallenge}><Plus size={16}/> Save challenge</button></div></section><section className="panel"><div className="panel-heading"><div><h3>Recorded challenges</h3><p>{challenges.length} issues across both projects</p></div></div>{challenges.length===0?<div className="empty-state"><AlertTriangle size={25}/><b>No challenges logged</b><span>Issues submitted by either coordinator will appear here.</span></div>:<div className="challenge-list">{[...challenges].reverse().map(c=><article className="challenge-item" key={c.id}><div className="challenge-symbol"><AlertTriangle size={18}/></div><div className="challenge-body"><div className="challenge-meta"><b>{c.project} · {c.siteName}</b><span>{c.category} · {c.province} · {c.raisedBy}</span></div><p>{c.description}</p>{c.action&&<small><strong>Action / support:</strong> {c.action}</small>}</div><span className="status-pill hold">Open</span></article>)}</div>}</section></div>}
      {page==="Reports"&&<div className="page-content report-page"><div className="report-actions no-print"><div><h2>Weekly project progress report</h2><p>Consolidated reporting preview · {weekLabel(week)}</p></div><button className="primary-btn" onClick={()=>window.print()}><ArrowDownToLine size={16}/> Print / save as PDF</button></div><section className="report-document"><div className="report-brand"><div className="brand-mark"><Activity size={20}/></div><div><b>PROJECT PULSE</b><span>JOINT PROJECT PROGRESS REPORT</span></div><span className="report-date">WEEK ENDING {new Date(week+"T12:00:00").toLocaleDateString("en-GB").toUpperCase()}</span></div><h1>Weekly Progress Report</h1><p className="report-subtitle">Huawei & Nokia Project Operations · {weekLabel(week)}</p><div className="report-summary"><ReportMetric label="Total registered" value={reportStats.total}/><ReportMetric label="Completed" value={reportStats.done}/><ReportMetric label="Work in progress" value={reportStats.wip}/><ReportMetric label="On hold" value={reportStats.hold}/><ReportMetric label="Remaining" value={reportStats.remaining}/></div>
        <h3>1. Project performance summary</h3><table className="report-table"><thead><tr><th>Project</th><th>Total</th><th>Completed</th><th>WIP</th><th>On hold</th><th>Not started</th><th>Remaining</th></tr></thead><tbody>{(["Huawei","Nokia"] as Project[]).filter(p=>project==="All"||p===project).map(p=>{const arr=reportAssets.filter(a=>a.project===p);return <tr key={p}><td>{p}</td><td>{arr.length}</td><td>{count(arr,"Completed")}</td><td>{count(arr,"WIP")}</td><td>{count(arr,"On Hold")}</td><td>{count(arr,"Not Started")}</td><td>{arr.filter(a=>a.status!=="Completed").length}</td></tr>})}</tbody></table>
        <h3>2. Provincial / regional breakdown</h3><table className="report-table"><thead><tr><th>Province / region</th><th>Total</th><th>Completed</th><th>WIP</th><th>On hold</th><th>Remaining</th></tr></thead><tbody>{reportByProvince.map(p=><tr key={p.province}><td>{p.province}</td><td>{p.items.length}</td><td>{count(p.items,"Completed")}</td><td>{count(p.items,"WIP")}</td><td>{count(p.items,"On Hold")}</td><td>{p.items.filter(a=>a.status!=="Completed").length}</td></tr>)}</tbody></table>
        <h3>3. Challenges encountered</h3>{reportChallenges.length===0?<p className="report-muted">No challenges recorded for this reporting week.</p>:<table className="report-table"><thead><tr><th>Project / site</th><th>Province</th><th>Category</th><th>Challenge</th><th>Action / support required</th></tr></thead><tbody>{reportChallenges.map(c=><tr key={c.id}><td>{c.project}<br/>{c.siteName}</td><td>{c.province}</td><td>{c.category}</td><td>{c.description}</td><td>{c.action||"Not specified"}</td></tr>)}</tbody></table>}
        <h3>4. Updates submitted this week</h3><p className="report-muted">{reportLogs.length} site / link status updates were recorded for this reporting week.</p><table className="report-table"><thead><tr><th>Asset</th><th>Project</th><th>Province</th><th>Team</th><th>Status</th><th>Progress</th><th>Coordinator</th></tr></thead><tbody>{reportLogs.map(l=><tr key={l.id}><td>{l.assetName}<br/>{l.assetId}</td><td>{l.project}</td><td>{l.province}</td><td>{l.team}</td><td>{l.status}</td><td>{l.progress}%</td><td>{l.coordinator}</td></tr>)}</tbody></table>
        <div className="report-signoff"><div><b>Prepared by</b><span>Samuel Songolo · Huawei Project Coordinator</span></div><div><b>Prepared by</b><span>Jason · Nokia Project Coordinator</span></div></div><p className="report-footnote">Figures reflect the latest saved register status. Remaining = all assets not marked Completed. This report is generated from the Project Pulse workspace.</p></section></div>}
      <footer className="app-footer">PROJECT PULSE <span>·</span> JOINT PROJECT MONITORING <span>·</span> BUILD 0.1.0</footer>
    </main>
  </div>;
}

function Stat({label,value,note,icon,tone=""}:{label:string;value:number;note:string;icon:ReactNode;tone?:string}){return <div className="stat-card"><div className={"stat-icon "+tone}>{icon}</div><div className="stat-label">{label}</div><strong>{value}</strong><span>{note}</span></div>}
function Field({label,children,wide=false}:{label:string;children:ReactNode;wide?:boolean}){return <label className={"field "+(wide?"wide":"")}><span>{label}</span>{children}</label>}
function StatusPill({status}:{status:Status}){const cls=status==="Completed"?"complete":status==="WIP"?"wip":status==="On Hold"?"hold":"not-started";return <span className={"status-pill "+cls}>{status}</span>}
function ReportMetric({label,value}:{label:string;value:number}){return <div><span>{label}</span><b>{value}</b></div>}
