import { AnimatePresence, motion } from 'framer-motion'
import type { ReactNode } from 'react'

interface ResponsiveDrawerProps {
  open: boolean
  onClose: () => void
  children: ReactNode
}

/**
 * 通用抽屉基础组件。
 * 阶段一仅提供右侧抽屉形态；移动端底部抽屉形态在省份面板实现阶段补齐。
 */
export function ResponsiveDrawer({ open, onClose, children }: ResponsiveDrawerProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-surface p-6 md:w-[420px]"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'tween', duration: 0.25, ease: 'easeOut' }}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm text-muted">面板</span>
              <button onClick={onClose} className="text-muted transition-colors hover:text-foreground">
                关闭
              </button>
            </div>
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
