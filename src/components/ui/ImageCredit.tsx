import { assetCredit } from '@/lib/catalog'
export function ImageCredit({ id }: { id: string }) {
  const credit = assetCredit(id)
  return credit ? <details className="image-credit photo-credit"><summary>摄影：{credit.creator} · {credit.license}</summary>
    <p>作品：<a href={credit.sourceUrl ?? undefined} target="_blank" rel="noreferrer">{credit.title || credit.sourceName}</a> · {credit.sourceName}</p>
    <p>许可：<a href={credit.licenseUrl ?? undefined} target="_blank" rel="noreferrer">{credit.license}</a></p>
    <p>{credit.modifications} {credit.objectFit === 'contain' ? '页面完整等比展示，不裁切。' : '页面按容器比例展示时裁切。'}</p>
  </details> : <p className="image-credit">实拍素材与来源待补齐</p>
}
