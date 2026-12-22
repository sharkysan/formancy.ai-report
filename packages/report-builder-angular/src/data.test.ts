/**
 * The data pane as Angular draws it (0106): what the shared scenarios cannot
 * say of it -- where the keyboard goes once a place was not chosen, and how
 * a field that no place takes says why. What a field becomes, and where, is
 * report-builder-core's (`data-fields.test.ts`).
 */
import { TestBed } from '@angular/core/testing'
import { BUILDER_SCENARIOS, createReportEditor, editorText } from '@formancy/report-builder-core'
import { screen } from '@testing-library/angular'
import { computeAccessibleDescription } from 'dom-accessibility-api'
import { afterEach, describe, expect, test } from 'vitest'
import { mountBuilder } from './test-mount'
import { sessionOver } from './test-support'
import { click } from './test-user'

afterEach(() => {
  TestBed.resetTestingModule()
})

const t = editorText('en')
const order = BUILDER_SCENARIOS.find((scenario) => scenario.report().id === 'order-data')?.report
if (order === undefined) throw new Error('no shared scenario has a report that reads data')
const mounted = () => mountBuilder(createReportEditor(sessionOver(order())))

describe('the data pane, in Angular', () => {
  // The chooser floats over the outline, which a phone shows for it: Cancel
  // that left the outline there would put the keyboard on a field out of
  // sight, and so nowhere.
  test('takes the keyboard back to the field a place was not chosen for, its pane shown', async () => {
    const { editor, settle } = await mounted()
    const field = screen.getByRole('button', { name: 'Price number' })
    click(field)
    await settle()
    expect(editor.state().panel).toBe('outline')
    click(screen.getByRole('button', { name: t('places.cancel') }))
    await settle()
    expect(editor.state().panel).toBe('data')
    expect(document.activeElement).toBe(field)
  })

  // Unavailable alone says a press does nothing; a person needs to know that
  // the table is why, and that no other place would do.
  test('describes a field no place takes by why, still in reach of the keyboard', async () => {
    await mounted()
    const photo = screen.getByRole('button', { name: 'Photo image' })
    expect(photo.getAttribute('aria-disabled')).toBe('true')
    expect(photo.hasAttribute('disabled')).toBe(false)
    expect(computeAccessibleDescription(photo)).toBe(t('data.rowImage', { name: 'Photo' }))
  })

  // Shown from the toolbar, the pane takes the keyboard, as each pane does.
  test('takes the keyboard to its first field when it is shown', async () => {
    const { settle } = await mounted()
    click(screen.getByRole('button', { name: t('pane.data') }))
    await settle()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Customer text' }))
  })
})
