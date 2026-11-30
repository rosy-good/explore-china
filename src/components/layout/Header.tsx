import { Link } from 'react-router-dom'

const ghostLinkClass =
  'inline-flex items-center justify-center rounded-lg px-6 py-3 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30 text-foreground hover:bg-surface-2'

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
    <header className="flex items-center justify-between px-6 py-4">
      <Link to="/" className="text-lg font-semibold tracking-wide">
        寻境中国 <span className="text-muted">· Explore China</span>
      </Link>
      <Link to={backTo} state={backState} className={ghostLinkClass}>
        {backLabel}
      </Link>
    </header>
  )
}
