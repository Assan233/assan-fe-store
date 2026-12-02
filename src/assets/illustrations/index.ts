import arch from './arch.svg'
import blocks from './blocks.svg'
import bloom from './bloom.svg'
import bolt from './bolt.svg'
import brackets from './brackets.svg'
import checker from './checker.svg'
import clock from './clock.svg'
import clouds from './clouds.svg'
import compare from './compare.svg'
import constellation from './constellation.svg'
import coral from './coral.svg'
import desert from './desert.svg'
import download from './download.svg'
import film from './film.svg'
import fingerprint from './fingerprint.svg'
import key from './key.svg'
import kite from './kite.svg'
import label from './label.svg'
import leaves from './leaves.svg'
import orbit from './orbit.svg'
import paperPlane from './paper-plane.svg'
import pebbles from './pebbles.svg'
import people from './people.svg'
import rain from './rain.svg'
import ribbon from './ribbon.svg'
import scribble from './scribble.svg'
import sunrise from './sunrise.svg'
import terraces from './terraces.svg'
import vinyl from './vinyl.svg'
import waveform from './waveform.svg'

/** 可在应用卡片和页面标题中复用的装饰插画。 */
export const illustrations = {
  arch, blocks, bloom, bolt, brackets, checker, clock, clouds, compare, constellation,
  coral, desert, download, film, fingerprint, key, kite, label, leaves, orbit,
  'paper-plane': paperPlane, pebbles, people, rain, ribbon, scribble, sunrise, terraces, vinyl, waveform,
} as const

export type IllustrationId = keyof typeof illustrations
