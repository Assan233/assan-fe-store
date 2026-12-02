import { readFileSync } from 'node:fs'
import { afterEach, expect, it, vi } from 'vitest'

const script = readFileSync('public/music-login.js', 'utf8')

afterEach(() => {
  window.dispatchEvent(new Event('pagehide'))
  document.body.innerHTML = ''
  vi.useRealTimers()
})

it('等待歌曲恢复后打开播控页一次，手动关闭后不再自动打开', async () => {
  vi.useFakeTimers()
  document.body.innerHTML = '<button class="music-player-cover-action" disabled></button>'
  const entry = document.querySelector('button')!
  const open = vi.fn()
  entry.addEventListener('click', open)
  window.eval(script)
  expect(open).not.toHaveBeenCalled()
  entry.disabled = false
  await Promise.resolve()
  expect(open).toHaveBeenCalledTimes(1)
  document.body.append(document.createElement('div'))
  await Promise.resolve()
  expect(open).toHaveBeenCalledTimes(1)
})

it('已经处于播控页时不再次触发入口', async () => {
  vi.useFakeTimers()
  document.body.innerHTML = '<div data-now-playing-shell="true"></div><button class="music-player-cover-action"></button>'
  const open = vi.fn()
  document.querySelector('button')!.addEventListener('click', open)
  window.eval(script)
  document.querySelector('[data-now-playing-shell]')!.remove()
  await Promise.resolve()
  expect(open).not.toHaveBeenCalled()
})
