import type { ReactNode } from 'react'
import type { IllustrationId } from '../assets/illustrations'
import { tools } from '../lib/catalog'
import { Illustration } from './Illustration'

type MastheadProps = {
  title: string
  titleId?: string
  label: string
  description: string
  children?: ReactNode
} & ({ toolId: string; illustration?: never } | { toolId?: never; illustration: IllustrationId })

/** Shared editorial header for tool and account workspaces. */
export function PageMasthead({ title, titleId, label, description, children, toolId, illustration }: MastheadProps) {
  const art = illustration ?? tools.find(tool => tool.id === toolId)?.illustration ?? 'orbit'
  return <header className="page-masthead">
    <div><span className="page-kicker">{label}</span><h1 id={titleId}>{title}</h1><p>{description}</p>{children}</div>
    <Illustration id={art} className="page-masthead-art" />
  </header>
}
