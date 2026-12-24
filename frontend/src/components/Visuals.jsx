import { Check, Mic, Search } from 'lucide-react'

const Bar = ({ w, className = 'bg-line' }) => <div className={`h-2 rounded-full ${className}`} style={{ width: w }} />
const Tick = () => <span className="grid size-5 shrink-0 place-items-center rounded-full bg-brand text-white"><Check size={13} strokeWidth={3} /></span>

const ResumeVisual = () => (
  <div className="relative space-y-2.5 overflow-hidden">
    <Bar w="45%" className="h-3! bg-ink" /><Bar w="65%" />
    <div className="h-1" /><Bar w="30%" className="bg-brand" /><Bar w="95%" /><Bar w="85%" /><Bar w="90%" />
    <div className="h-1" /><Bar w="26%" className="bg-brand" /><Bar w="92%" /><Bar w="70%" />
    <div className="scan absolute inset-x-0 h-0.5 bg-sky shadow-[0_0_18px_6px_rgb(74_180_255/0.6)]" />
  </div>
)
const ProfileVisual = () => (
  <div>
    <div className="flex items-center gap-3"><span className="hex h-13 w-11 bg-linear-to-br from-brand to-sky" /><div className="flex-1 space-y-2"><Bar w="60%" className="h-3! bg-ink" /><Bar w="90%" /></div></div>
    <p className="mt-4 flex items-center gap-2 text-sm text-body"><Search size={15} />Keywords added</p>
    <div className="mt-2 flex flex-wrap gap-1.5">
      {['Python', 'SQL', 'Data analysis', 'Power BI'].map((k, i) => <span key={k} className="pop rounded-md bg-brand px-2 py-1 text-sm font-medium text-white" style={{ animationDelay: `${i * 0.35}s` }}>{k}</span>)}
    </div>
  </div>
)
const BoardVisual = () => (
  <ul className="space-y-2.5 text-sm font-medium">
    {['Data analyst', 'Java developer', 'QA engineer'].map((r, i) => (
      <li key={r} className="flex items-center justify-between gap-4 rounded-lg bg-mist px-3 py-2.5">{r}
        <span className="pop flex items-center gap-1.5 text-brand" style={{ animationDelay: `${i * 0.6}s` }}><Tick />Submitted</span></li>
    ))}
  </ul>
)
const InterviewVisual = () => (
  <div>
    <p className="font-medium">“Tell me about yourself.”</p>
    <div className="mt-4 flex h-14 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-white"><Mic size={18} /></span>
      <div className="flex h-full flex-1 items-center justify-between">
        {Array.from({ length: 22 }, (_, i) => <span key={i} className="bar w-1 rounded-full bg-brand" style={{ height: `${30 + ((i * 37) % 65)}%`, animationDelay: `${-((i * 0.17) % 0.9)}s` }} />)}
      </div></div>
  </div>
)
const PathVisual = () => (
  <ol className="relative space-y-3 text-sm font-medium before:absolute before:bottom-2 before:left-[9px] before:top-2 before:w-0.5 before:bg-line">
    {['Where you are now', 'Skills to build', 'Roles to target', 'Your next job'].map((s, i) => <li key={s} className="pop relative flex items-center gap-3" style={{ animationDelay: `${i * 0.45}s` }}><Tick />{s}</li>)}
  </ol>
)
const TalkVisual = () => (
  <div className="space-y-2 text-sm font-medium">
    <p className="pop w-fit rounded-2xl rounded-bl-sm bg-mist px-3.5 py-2.5">Can you walk me through your idea?</p>
    <p className="pop ml-auto w-fit rounded-2xl rounded-br-sm bg-brand px-3.5 py-2.5 text-white" style={{ animationDelay: '0.7s' }}>Sure. Here is the problem first.</p>
    <p className="pop w-fit rounded-2xl rounded-bl-sm bg-mist px-3.5 py-2.5" style={{ animationDelay: '1.4s' }}>That's clear, thank you.</p>
  </div>
)
// Chosen by the service's icon, so services added in the admin panel can have one too.
const VISUALS = { 'file-text': ResumeVisual, 'user-check': ProfileVisual, send: BoardVisual, messages: InterviewVisual, compass: PathVisual, users: TalkVisual }

export default function ServiceVisual({ icon, on = true }) {
  const Visual = VISUALS[icon]
  if (!Visual) return null
  return <div aria-hidden="true" data-on={on} className="loop w-68 max-w-full rounded-2xl bg-white p-5 text-ink shadow-2xl shadow-black/40"><Visual /></div>
}
