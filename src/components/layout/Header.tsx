import { Link } from 'react-router-dom'

const ghostLinkClass =
  'inline-flex items-center justify-center min-h-11 shrink-0 rounded-lg px-3 py-3 md:px-6 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 text-foreground hover:bg-surface-2'

interface HeaderProps {
  /** 返回按钮的目标路由 */
  backTo: string
  /** 返回按钮文案 */
  backLabel: string
  /** 返回时随路由传递的 state（用于恢复选中状态等） */
  backState?: unknown
}

export function Header({ backTo, backLabel, backState }: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-2 px-4 py-4 md:px-6">
      <Link to="/" className="min-w-0 text-base font-semibold md:text-lg tracking-wide">
        寻境中国 <span className="hidden text-muted sm:inline">· Explore China</span>
      </Link>
      <nav aria-label="主要导航" className="flex shrink-0 items-center gap-1"><Link to="/plans" className={ghostLinkClass}>我的计划</Link><Link to={backTo} state={backState} className={ghostLinkClass}>
        {backLabel}
      </Link></nav>
    </header>
  )
}
