import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowUpRight, Search } from 'lucide-react'
import shelfArt from '../assets/tool-shelf.svg'
import { filterTools, tools, type CategoryFilter, type Tool } from '../lib/catalog'
import { useAuth } from '../app/useAuth'
import { Illustration } from '../components/Illustration'

const categories: CategoryFilter[] = ['全部', '效率', '文本', '开发', '音频', '游戏']

function ToolCard({ tool }: { tool: Tool }) {
  return (
    <article className={`catalog-card catalog-card--${tool.accent}${tool.path ? ' catalog-card--linked' : ''}`}>
      <div className="catalog-card-top">
        <div className="catalog-icon" aria-hidden="true">{tool.icon}</div>
        <span className={`catalog-status${tool.path ? ' catalog-status--ready' : ''}`}>{tool.path ? '可使用' : '筹备中'}</span>
      </div>
      <div className="catalog-card-copy">
        <span>{tool.category}</span>
        <h3>{tool.name}</h3>
        <p>{tool.description}</p>
      </div>
      <div className="catalog-card-action">
        {tool.path ? <Link className="catalog-open" to={tool.path} aria-label={`打开${tool.name}`}><ArrowUpRight size={21} aria-hidden="true" /></Link> : <span>功能预览</span>}
      </div>
      <Illustration id={tool.illustration ?? 'orbit'} className="catalog-card-art" />
    </article>
  )
}

export function HomePage() {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<CategoryFilter>('全部')
  const availableTools = useMemo(() => tools.filter((tool) => !tool.adminOnly || user?.role === 'admin'), [user?.role])
  const visibleTools = useMemo(() => filterTools(availableTools, query, category), [availableTools, query, category])

  return (
    <>
      <section className="store-hero" aria-labelledby="welcome-title">
        <div className="store-hero-copy">
          <p className="store-kicker">个人工作空间 <span>— <em>Personal Toolkit</em></span></p>
          <h1 id="welcome-title">好用的小工具，<br /><span>都在这里。</span></h1>
          <p className="store-intro">日常遇到的小问题，打开应用库，<br />总有一个轻巧的办法。</p>
          <a className="store-primary" href="#all-tools">浏览全部应用 <ArrowDown size={17} aria-hidden="true" /></a>
        </div>
        <img className="store-hero-art" src={shelfArt} width="420" height="286" alt="" />
      </section>

      <section className="store-catalog" id="all-tools" aria-labelledby="catalog-title">
        <div className="catalog-heading">
          <div><div className="store-kicker">YOUR TOOLBOX</div><h2 id="catalog-title">应用总览 <span>{availableTools.length.toString().padStart(2, '0')}</span></h2></div>
          <label className="catalog-search"><Search size={18} aria-hidden="true" /><span className="sr-only">搜索应用</span><input type="search" value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder="搜索一个工具…" /></label>
        </div>

        <div className="store-catalog-controls">
          <div className="catalog-tabs" role="group" aria-label="按分类筛选">
            {categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <span className="catalog-count" aria-live="polite">{visibleTools.length} 个应用</span>
        </div>

        {visibleTools.length > 0 ? (
          <div className="catalog-grid">{visibleTools.map((tool) => <ToolCard key={tool.id} tool={tool} />)}</div>
        ) : (
          <div className="catalog-empty"><Search size={21} aria-hidden="true" /><strong>没有找到匹配的应用</strong><p>试试其他关键词，或切换一个分类。</p><button type="button" onClick={() => { setQuery(''); setCategory('全部') }}>清除筛选</button></div>
        )}

        <p className="store-catalog-footnote"><span aria-hidden="true">✳</span> 更多小工具正在慢慢整理中</p>
      </section>
    </>
  )
}
