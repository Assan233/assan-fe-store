import { illustrations, type IllustrationId } from '../assets/illustrations'

/** 渲染与相邻标题搭配的装饰插画，不重复朗读标题。 */
export function Illustration({ id, className }: { id: IllustrationId; className?: string }) {
  return <img className={className} src={illustrations[id]} alt="" width={160} height={104} decoding="async" />
}
