import { AudioLines, CirclePlay } from "lucide-react"
function Header() {
  return (
    <header className="flex items-center justify-between h-20 border-b border-white/10">
      <a href="/" className="flex gap-2 items-center">
        <span className=" border rounded-xl p-2 bg-purple-800 size-10 items-center justify-center text-white shadow-lg shadow-purple-500/25">
          <AudioLines size={21} strokeWidth={2.2} />
        </span>
        <span className="text-xl font-semibold tracking-tight"> Skai Flow </span>
      </a>
      <span className="items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-neutral-300 sm:inline-flex">
        <CirclePlay size={14} className="text-purple-400" />
        YOUTUBE WATCH PARTY
      </span>

    </header>
  )
}

export default Header;