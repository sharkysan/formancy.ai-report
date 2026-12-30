import { STARTER_IMAGES, STARTERS } from '@formancy/report-corpus'
import { describe, expect, test } from 'vitest'
import { studioImages } from '../images/image-store.js'
import { decodeStarters, encodeStarters } from '../starters/codec.js'
import { called, colourOffers, drawnIn } from './colours.js'

/** The colours a text is offered (0145): few, readable, and the firm's own among them. */
const { starters, images } = decodeStarters(encodeStarters(STARTERS, STARTER_IMAGES))
const invoice = starters.find(({ id }) => id === 'invoice')?.report
const { resolve } = studioImages(images)

describe('the colours offered', () => {
  // A heading in the house's blue is what most people are after, and nobody knows its number.
  test('are black, a grey and the mark’s own, before a red', () => {
    if (invoice === undefined) throw new Error('no invoice')
    expect(colourOffers(invoice, resolve)).toEqual([
      { color: '#000000', ofLogo: false },
      { color: '#555555', ofLogo: false },
      { color: '#1f4e79', ofLogo: true },
      { color: '#b00020', ofLogo: false },
    ])
  })

  // One chosen from the browser's own colours was gone from the row as the next text was opened, and to be found by eye again.
  test('hold what the page is written in already after the first, which stay where they are, and never more than three', () => {
    if (invoice === undefined) throw new Error('no invoice')
    const written = {
      ...invoice,
      styles: [...invoice.styles, ...['#0b6470', '#5a43d6', '#7a4a00'].map((color, index) => ({ id: `own-${String(index)}`, color }))],
    }
    expect(colourOffers(written, resolve).map(({ color }) => color)).toEqual(['#000000', '#555555', '#1f4e79', '#b00020', '#0b6470', '#5a43d6', '#7a4a00'])
  })

  // White is in every mark on a coloured ground, and words in it are gone on paper.
  test('are none of a mark that cannot be read on white, the most used first', () => {
    expect(
      drawnIn('<svg><path fill="#FFF"/><path fill="#ffd400"/><path fill="#1f4e79"/><path fill="#1F4E79"/><path stroke="#a00"/><path fill="#000"/></svg>'),
    ).toEqual(['#1f4e79', '#aa0000'])
  })
})

describe('a colour’s name', () => {
  // A row of unnamed dots is nothing to whoever has it read out.
  test('is what somebody would call it', () => {
    expect(
      ['#000000', '#ffffff', '#555555', '#b00020', '#d2691e', '#e0c000', '#2e7d32', '#0b6470', '#1f4e79', '#5a43d6', '#c2185b', '#ff0033'].map((color) =>
        called(color).slice('colour.'.length),
      ),
    ).toEqual(['black', 'white', 'grey', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'blue', 'pink', 'red'])
  })
})
