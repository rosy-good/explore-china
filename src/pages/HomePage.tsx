import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { PageShell } from '@/components/layout/PageShell'
import { Button } from '@/components/ui/Button'
import { FallbackImage } from '@/components/ui/FallbackImage'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
}

export default function HomePage() {
  return (
    <PageShell className="relative overflow-hidden">
      {/* 全屏沉浸式风景背景 */}
      <div className="absolute inset-0" aria-hidden>
        {/* 背景图：当前为 AI 生成示意占位（来源：Trae GenerateImage），授权待核实，正式发布前需替换为已授权实拍（PRD 10.2） */}
        <FallbackImage
          src="/images/hero/hero-main.jpg"
          alt="中国自然风光"
          className="h-full w-full"
        />
        {/* 深色渐变遮罩：保证文字清晰 */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/25 to-background" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(10,15,30,0.55)_100%)]" />
      </div>

      {/* 主内容 */}
      <div className="relative z-10 flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <motion.span
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.6, delay: 0.1 }}
          className="text-xs font-medium uppercase tracking-[0.45em] text-foreground/70 md:text-sm"
        >
          Explore China
        </motion.span>

        <motion.h1
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.7, delay: 0.25 }}
          className="mt-5 text-5xl font-semibold tracking-[0.08em] md:text-7xl"
        >
          寻境中国
        </motion.h1>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mt-7 h-px w-12 bg-foreground/30"
        />

        <motion.p
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.7, delay: 0.5 }}
          className="mt-7 max-w-md text-base leading-relaxed text-foreground/85 md:text-lg"
        >
          从山海到城郭，发现中国每一处值得奔赴的风景。
        </motion.p>

        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.6, delay: 0.65 }}
          className="mt-12"
        >
          <Link to="/explore">
            <Button className="px-10 py-4 text-base">开始探索</Button>
          </Link>
          <Link to="/plans" className="mt-5 block min-h-11 p-3 text-sm text-foreground/80">继续我的旅行计划</Link>
        </motion.div>
      </div>

      {/* AI 生成示意图标识（低调） */}
      <div className="absolute bottom-5 right-5 z-10 text-[10px] tracking-wider text-foreground/35">
        AI生成示意图 · 非真实实拍
      </div>
    </PageShell>
  )
}
