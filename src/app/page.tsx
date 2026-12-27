"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ArrowDown, ArrowUpRight, Bookmark, Check, ChevronDown, Clapperboard, Copy, Film, Globe2, Layers3, Menu, Mic2, Plus, Send, Sparkles, WandSparkles, X } from "lucide-react";

type Mode = "Idea engine" | "Scene builder" | "Reels templates" | "Character vault" | "World builder";
type Scene = { beat: string; time: string; shot: string; direction: string; voice: string };
type Result = { hook: string; character: string; world: string; scenes: Scene[]; prompt: string; voiceover: string };
type SavedProject = { id: string; title: string; mode: Mode; prompt: string; created_at: string };

const modes: { name: Mode; icon: typeof Sparkles; hint: string }[] = [
  { name: "Idea engine", icon: WandSparkles, hint: "Turn a spark into a shoot-ready prompt" },
  { name: "Scene builder", icon: Film, hint: "Shape a story, beat by beat" },
  { name: "Reels templates", icon: Clapperboard, hint: "Scroll-stopping vertical formats" },
  { name: "Character vault", icon: Layers3, hint: "Keep your cast consistent" },
  { name: "World builder", icon: Globe2, hint: "Design a world worth stepping into" },
];
const templates = [
  { title: "The 3-second reveal", length: "15 sec", tag: "Curiosity", copy: "Open on an impossible detail, hold the question, then reveal the surprising context." },
  { title: "A day in the life", length: "30 sec", tag: "Storytime", copy: "Build a quick emotional arc through intimate, tactile moments and a final reflection." },
  { title: "Before / after / how", length: "45 sec", tag: "Transformation", copy: "Show the striking result first, rewind to the starting point, then reveal the process." },
  { title: "One thing I learned", length: "60 sec", tag: "Personal", copy: "Lead with a hard-won lesson, illustrate it with one vivid story, end with a takeaway." },
];
const demoResult: Result = {
  hook: "What if the place you were running from… was the only place that remembered you?",
  character: "Mira, 28 · weathered olive skin, cropped dark curls, amber eyes. Faded rust-red field jacket, charcoal layers, one brass compass. Keep facial structure, wardrobe and compass consistent in every shot.",
  world: "A forgotten desert observatory at blue hour. Wind carries fine red dust; cold indigo sky meets a distant amber horizon. Low practical lantern light, deep soft shadows, restrained film grain.",
  scenes: [
    { beat: "HOOK", time: "00:00 — 00:04", shot: "Extreme wide · slow push-in", direction: "A tiny silhouette stands against an immense desert horizon. Wind lifts a ribbon of red dust across frame.", voice: "I thought I was the last person who remembered this place." },
    { beat: "BUILD", time: "00:04 — 00:11", shot: "Close-up · handheld drift", direction: "Mira opens her palm: a brass compass spins without settling. Lantern glow grazes her face.", voice: "Then the compass started pointing somewhere I couldn't see." },
    { beat: "CLIMAX", time: "00:11 — 00:20", shot: "Over-shoulder · rising crane", direction: "The observatory doors breathe open. A constellation flickers alive beneath the sand.", voice: "It was pointing home." },
    { beat: "ENDING", time: "00:20 — 00:26", shot: "Wide · locked-off", direction: "She steps toward the impossible light. Cut to black as the horizon blooms warm amber.", voice: "Some places don't let you go. They wait." },
  ],
  prompt: "Cinematic 9:16 vertical short film, 26 seconds. Blue-hour desert observatory, midnight indigo sky, fine red dust in the wind, distant amber horizon. Mira, 28, weathered olive skin, cropped dark curls, amber eyes, faded rust-red field jacket and brass compass; preserve exact facial identity and wardrobe continuity in every shot. Begin with an extreme-wide slow push-in on a lone silhouette. Transition to intimate handheld close-up of the compass spinning in warm lantern light. Rise over her shoulder as forgotten doors open and constellations glow beneath the sand. End on a still wide frame as she walks into amber light. Natural atmospheric movement, tactile 35mm grain, soft halation, high contrast without crushed shadows, realistic cinematic lensing, no captions, no extra characters.",
  voiceover: "I thought I was the last person who remembered this place. Then the compass started pointing somewhere I couldn't see. It was pointing home. Some places don't let you go. They wait.",
};

export default function Home() {
  const [mode, setMode] = useState<Mode>("Idea engine");
  const [idea, setIdea] = useState("");
  const [format, setFormat] = useState("Reel · 9:16");
  const [language, setLanguage] = useState("English");
  const [tool, setTool] = useState("Google Flow");
  const [length, setLength] = useState("30 sec");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const currentMode = useMemo(() => modes.find((item) => item.name === mode)!, [mode]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUserEmail(data.session?.user.email ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserEmail(session?.user.email ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !userEmail) { setProjects([]); return; }
    let active = true;
    supabase.from("video_projects").select("id,title,mode,prompt,created_at").order("created_at", { ascending: false }).limit(8).then(({ data }) => {
      if (active && data) setProjects(data as SavedProject[]);
    });
    return () => { active = false; };
  }, [userEmail]);

  async function generate() {
    if (!idea.trim()) return;
    setBusy(true); setSaved(false);
    try {
      const response = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idea: idea.trim(), mode, format, language, tool, length }) });
      if (!response.ok) throw new Error("Generation unavailable");
      const data = await response.json() as Result;
      setResult(data);
    } catch {
      setResult({ ...demoResult, hook: language === "Urdu" ? "کیا ہو اگر جس جگہ سے تم بھاگ رہے تھے… وہی جگہ تمہیں یاد رکھتی ہو؟" : demoResult.hook });
    } finally { setBusy(false); }
  }

  async function saveProject() {
    if (!result) return;
    if (!supabase || !userEmail) { setAuthOpen(true); return; }
    const title = idea.trim().slice(0, 70) || "Untitled video";
    const { data: sessionData } = await supabase.auth.getSession();
    const { data, error } = await supabase.from("video_projects").insert({ user_id: sessionData.session?.user.id, title, mode, prompt: result.prompt, output: result }).select("id,title,mode,prompt,created_at").single();
    if (error) { setAuthMessage("Project saving is not set up yet. Please try again later."); return; }
    if (data) setProjects((items) => [data as SavedProject, ...items]);
    setSaved(true);
  }

  async function signIn() {
    if (!supabase) { setAuthMessage("Connect Supabase environment settings to enable sign in."); return; }
    const callback = new URL("/", window.location.origin).href;
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: callback } });
    setAuthMessage(error ? error.message : "Magic link sent. Check your inbox to continue.");
  }

  async function copyPrompt() {
    if (!result) return;
    await navigator.clipboard.writeText(`${result.prompt}\n\nVOICEOVER (${language})\n${result.voiceover}`);
    setCopied(true); window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <main className="studio-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <a className="brand" href="#home" aria-label="FrameForge Studio home"><span className="brand-mark"><span /></span><span>frameforge<span className="brand-sub">STUDIO</span></span></a>
        <div className="side-label">YOUR WORKSPACE</div>
        <nav className="main-nav" aria-label="Workspace modules">
          {modes.map(({ name, icon: Icon }) => <button key={name} onClick={() => { setMode(name); setMobileNav(false); }} className={`nav-item ${mode === name ? "active" : ""}`}><Icon size={17} strokeWidth={1.8} /><span>{name}</span>{name === mode && <span className="nav-dot" />}</button>)}
        </nav>
        <div className="side-divider" />
        <div className="side-label projects-label">RECENT PROJECTS <button title="New project" onClick={() => { setIdea(""); setResult(null); }}><Plus size={15} /></button></div>
        <div className="project-list">{projects.length ? projects.slice(0, 4).map((project) => <button key={project.id} className="project-link" onClick={() => { setIdea(project.title); setResult({ ...demoResult, prompt: project.prompt }); }}><span className="project-thumb"><Film size={13} /></span><span className="project-name">{project.title}</span></button>) : <div className="empty-projects">Your next story starts here.</div>}</div>
        <div className="sidebar-bottom"><div className="plan-card"><span className="plan-icon"><Sparkles size={15} /></span><div><strong>Studio starter</strong><small>Your creative space</small></div><span className="plan-pill">FREE</span></div><button className="profile-button" onClick={() => setAuthOpen(true)}><span className="avatar">{userEmail ? userEmail[0].toUpperCase() : "F"}</span><span className="profile-copy"><strong>{userEmail ? userEmail.split("@")[0] : "Creator account"}</strong><small>{userEmail ?? "Sign in to save work"}</small></span><ChevronDown size={15} /></button></div>
      </aside>
      {mobileNav && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <section className="main-area" id="home">
        <header className="topbar"><button className="mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={19} /></button><div className="breadcrumb">Studio <span>/</span> <strong>{mode}</strong></div><div className="top-actions"><div className="status"><span /> All systems creative</div><button className="avatar top-avatar" onClick={() => setAuthOpen(true)}>{userEmail ? userEmail[0].toUpperCase() : "F"}</button></div></header>
        <div className="workspace">
          <section className="hero"><div className="hero-content"><div className="eyebrow"><span className="eyebrow-line" /> YOUR AI FILM DESK <span className="eyebrow-line" /></div><h1>Big ideas deserve<br /><em>the big screen.</em></h1><p>From a passing thought to a frame-by-frame vision.<br className="desktop-break" /> Make something worth watching.</p></div><div className="hero-stamp"><span>FF</span><small>CREATIVE<br />SUITE · 01</small></div><div className="hero-meta"><span><span className="hero-meta-dot" /> READY WHEN YOU ARE</span><span>IDEA → STORY → SCREEN</span></div></section>
          <div className="section-heading"><div><div className="overline">THE CREATIVE STARTING POINT</div><h2>What are we making today?</h2></div><span className="step-count">01 <i>/</i> 03</span></div>
          <div className="mode-cards">{modes.map(({ name, icon: Icon, hint }, index) => <button key={name} className={`mode-card ${mode === name ? "selected" : ""}`} onClick={() => setMode(name)}><span className="mode-card-top"><span className="mode-icon"><Icon size={18} /></span><span className="mode-index">0{index + 1}</span></span><strong>{name}</strong><small>{hint}</small>{mode === name && <span className="mode-active"><ArrowUpRight size={14} /></span>}</button>)}</div>
          {mode === "Reels templates" && <div className="template-row">{templates.map((item) => <button key={item.title} className="template-card" onClick={() => { setIdea(item.copy); setLength(item.length); setFormat("Reel · 9:16"); }}><span className="template-top"><span>{item.tag}</span><span>{item.length}</span></span><strong>{item.title}</strong><small>{item.copy}</small><span className="use-template">Use template <ArrowUpRight size={13} /></span></button>)}</div>}
          <div className="composer-grid"><section className="idea-panel"><div className="panel-heading"><div><span className="panel-step">01</span><div><h3>{mode === "Character vault" ? "Cast your character" : mode === "World builder" ? "Build your world" : "Start with a thought"}</h3><p>{currentMode.hint}</p></div></div><span className="optional-pill">{mode === "Character vault" || mode === "World builder" ? "VAULT" : "REQUIRED"}</span></div><label className="field-label" htmlFor="idea-input">{mode === "Character vault" ? "CHARACTER OR PERSONA" : mode === "World builder" ? "LOCATION / WORLD SEED" : "YOUR ONE-LINE IDEA"}</label><div className="idea-input-wrap"><textarea id="idea-input" value={idea} onChange={(event) => setIdea(event.target.value)} placeholder={mode === "Character vault" ? "A fearless cartographer with a map that redraws itself…" : mode === "World builder" ? "A city built inside the ribs of a sleeping giant…" : "A woman returns to the desert town she swore she'd forget…"} rows={3} /><span className="input-mark"><Sparkles size={15} /></span></div><div className="idea-foot"><span><span className="tiny-dot" /> Keep it loose. We&apos;ll find the story.</span><span>{idea.length} / 500</span></div><div className="settings-grid"><div><label className="field-label" htmlFor="format">FORMAT</label><select id="format" value={format} onChange={(e) => setFormat(e.target.value)}><option>Reel · 9:16</option><option>Short film · 16:9</option><option>Square · 1:1</option><option>Story · 9:16</option></select></div><div><label className="field-label" htmlFor="length">LENGTH</label><select id="length" value={length} onChange={(e) => setLength(e.target.value)}><option>15 sec</option><option>30 sec</option><option>45 sec</option><option>60 sec</option></select></div><div><label className="field-label" htmlFor="language">LANGUAGE</label><select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}><option>English</option><option>Urdu</option></select></div><div><label className="field-label" htmlFor="tool">VIDEO TOOL</label><select id="tool" value={tool} onChange={(e) => setTool(e.target.value)}><option>Google Flow</option><option>Kling</option><option>Runway</option><option>Veo</option><option>Any tool</option></select></div></div><button className="generate-button" onClick={generate} disabled={busy || !idea.trim()}>{busy ? <><span className="button-spinner" /> Finding the story...</> : <><Sparkles size={17} /> Forge my vision <ArrowUpRight size={16} /></>}</button><div className="generate-note"><span><Mic2 size={13} /> Hook · shots · voiceover</span><span>Made for {tool}</span></div></section>
          <aside className="preview-panel"><div className="preview-heading"><div><span className="panel-step">02</span><div><h3>Your creative brief</h3><p>{result ? "A first cut, ready for your eye." : "Your story will take shape here."}</p></div></div><span className={`preview-state ${result ? "ready" : ""}`}><span /> {result ? "READY" : "PREVIEW"}</span></div>{result ? <div className="result-preview"><div className="hook-box"><span className="result-label"><Sparkles size={12} /> THE HOOK</span><p>“{result.hook}”</p></div><div className="result-block"><span className="result-label">CHARACTER &amp; WORLD</span><p><strong>CHARACTER</strong> {result.character}</p><p><strong>WORLD</strong> {result.world}</p></div><div className="result-block timeline-block"><span className="result-label">SHOT-BY-SHOT · {format.toUpperCase()}</span>{result.scenes.map((scene) => <div className="timeline-item" key={scene.beat}><span className="timeline-marker" /><div className="timeline-content"><div className="timeline-top"><strong>{scene.beat}</strong><span>{scene.time}</span></div><p>{scene.shot}</p><small>{scene.direction}</small></div></div>)}</div><div className="result-block voice-block"><span className="result-label"><Mic2 size={12} /> VOICEOVER · {language.toUpperCase()}</span><p>“{result.voiceover}”</p></div><div className="prompt-box"><div className="prompt-head"><span className="result-label">FINAL VIDEO PROMPT</span><span>{tool}</span></div><p>{result.prompt}</p><button className="copy-button" onClick={copyPrompt}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy prompt + voiceover"}</button></div></div> : <div className="preview-empty"><div className="empty-film"><span className="film-top" /><span className="film-eye"><Sparkles size={20} /></span><span className="film-bottom" /></div><div className="empty-copy"><strong>A story is waiting.</strong><p>Drop in a thought. Your hook, characters, world, camera timeline and final prompt will land right here.</p></div><div className="preview-checklist"><span><span>01</span> Story hook</span><span><span>02</span> Character + world</span><span><span>03</span> Camera timeline</span><span><span>04</span> Copy-ready prompt</span></div><div className="empty-decoration">FF—001</div></div>}{result && <div className="result-actions"><button className={`save-button ${saved ? "saved" : ""}`} onClick={saveProject}>{saved ? <Check size={15} /> : <Bookmark size={15} />}{saved ? "Saved to projects" : "Save to projects"}</button><button className="regenerate-button" onClick={generate}><ArrowDown size={14} /> Refine this cut</button></div>}</aside></div>
          <footer className="workspace-footer"><span>FRAMEFORGE STUDIO <i>·</i> A PLACE FOR WHAT&apos;S NEXT</span><span><span className="footer-live" /> YOUR NEXT FRAME IS YOURS</span></footer>
        </div>
      </section>
      {authOpen && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setAuthOpen(false); }}><section className="auth-modal"><button className="modal-close" onClick={() => setAuthOpen(false)} aria-label="Close"><X size={18} /></button><span className="auth-symbol"><span className="brand-mark"><span /></span></span><div className="overline">YOUR CREATIVE SPACE</div><h2>Keep every story<br /><em>within reach.</em></h2><p>Sign in with a magic link to save your prompts, characters and worlds to your private studio.</p><label className="field-label" htmlFor="auth-email">EMAIL ADDRESS</label><input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /><button className="generate-button auth-submit" onClick={signIn}><Send size={15} /> Send me a magic link <ArrowUpRight size={15} /></button>{authMessage && <p className="auth-message">{authMessage}</p>}<small className="auth-privacy">Your projects are private to your account.</small></section></div>}
    </main>
  );
}
