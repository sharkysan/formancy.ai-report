/**
 * The colours a text is offered (0145): black and a grey first, then those
 * of the firm's own mark, since a heading in the house's blue is what most
 * people are after and nobody knows its number; then what the page is
 * written in already. Any other is a press further.
 */
import type { ImageResolver } from '@formancy/report-runtime'
import { walkComponents } from '@formancy/report-spec'
import type { ReportDefinition } from '@formancy/report-spec'
import { isPale } from '@formancy/report-builder-core'
import type { StudioMessage } from '../text/en.js'

export interface Offer {
  /** Lower-case `#rrggbb`. */
  readonly color: string
  /** Whether it is one of the mark's. */
  readonly ofLogo: boolean
}

const BLACK = '#000000'
const GREY = '#555555'
const RED = '#b00020'
/** As many of the page's own as follow the first ones: with more nobody finds one again. */
const OWN = 3

/** `#abc` written out, in lower case. */
const long = (color: string): string => (color.length === 4 ? `#${[...color.slice(1)].map((digit) => digit + digit).join('')}` : color).toLowerCase()

/** The colours an SVG draws in that can be read on white, the most used first. */
export function drawnIn(svg: string): readonly string[] {
  const times = new Map<string, number>()
  for (const [color] of svg.matchAll(/#(?:[\da-f]{6}|[\da-f]{3})\b/gi)) times.set(long(color), (times.get(long(color)) ?? 0) + 1)
  return [...times]
    .filter(([color]) => color !== BLACK && !isPale(color))
    .toSorted(([, one], [, other]) => other - one)
    .map(([color]) => color)
}

/** What `report` offers a text, `images` the files the page keeps. */
export function colourOffers(report: ReportDefinition, images: ImageResolver): readonly Offer[] {
  const logo = walkComponents(report)
    .flatMap(({ component }) => (component.kind === 'image' && component.source.kind === 'asset' ? [component.source.asset] : []))
    .flatMap((id) => report.assets.find((asset) => asset.id === id) ?? [])
    .flatMap(({ id, digest, mediaType }) => {
      const file = mediaType === 'image/svg+xml' ? images({ asset: id, digest }) : undefined
      return file === undefined ? [] : drawnIn(new TextDecoder().decode(file.bytes))
    })
    .slice(0, 2)
  const page = report.styles.flatMap(({ color }) => color ?? [])
  // The first stay where they are, whatever the page comes to be written in: a hand goes to a place, and not to a colour.
  const first = [...new Set([BLACK, GREY, ...logo, RED])]
  const own = [...new Set(page)].filter((color) => !first.includes(color)).slice(-OWN)
  return [...first, ...own].map((color) => ({ color, ofLogo: logo.includes(color) }))
}

type Hue = Extract<StudioMessage, `colour.${string}`>

/** What somebody calls `color`, for whoever does not see it. */
export function called(color: string): Hue {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16))
  const [most, least] = [Math.max(red, green, blue), Math.min(red, green, blue)]
  if (most < 40) return 'colour.black'
  if (most - least < 24) return least > 235 ? 'colour.white' : 'colour.grey'
  const part =
    most === red ? ((green - blue) / (most - least) + 6) % 6 : most === green ? (blue - red) / (most - least) + 2 : (red - green) / (most - least) + 4
  const hue = part * 60
  const HUES = [
    [18, 'colour.red'],
    [44, 'colour.orange'],
    [68, 'colour.yellow'],
    [160, 'colour.green'],
    [195, 'colour.teal'],
    [258, 'colour.blue'],
    [300, 'colour.violet'],
    [342, 'colour.pink'],
  ] as const
  return HUES.find(([to]) => hue < to)?.[1] ?? 'colour.red'
}
