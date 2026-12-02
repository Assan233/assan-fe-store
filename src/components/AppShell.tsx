import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../app/useAuth'
import { BrandMark } from './BrandMark'
import './store.css'

export function AppShell() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    try {
      await signOut()
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="store-shell">
      <header className="store-header">
        <NavLink className="store-brand" to="/" aria-label="Assan 应用库首页">
          <BrandMark />
          <span>Assan <small>/ 应用库</small></span>
        </NavLink>
        <nav className="store-nav" aria-label="主导航">
          <NavLink to="/" end>应用总览</NavLink>
          <NavLink to="/account">账户设置</NavLink>
          {user?.role === 'admin' && <NavLink to="/users">用户管理</NavLink>}
        </nav>
        <div className="store-session">
          <span title={user?.username}>{user?.username}</span>
          <button className="store-signout" type="button" onClick={handleSignOut} aria-label="退出登录" title="退出登录">
            <LogOut size={17} aria-hidden="true" /><span>退出登录</span>
          </button>
        </div>
      </header>

      <main className="store-main"><Outlet /></main>

      <footer className="store-footer">
        <span>Assan 应用库</span>
        <span>让日常小事，简单一点。</span>
      </footer>
    </div>
  )
}
