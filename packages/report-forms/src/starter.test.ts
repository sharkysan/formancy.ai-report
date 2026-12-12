import { batch } from '@formancy/report-core'
import {
  FLAT_HANDOVER,
  FLAT_HANDOVER_OPTIONS,
  FLAT_HANDOVER_SUBMISSION_V1,
  FLAT_HANDOVER_V1,
  FLAT_HANDOVER_V2,
  HANDOVER_FINISH,
  HANDOVER_IMAGES,
  handoverFile,
  SITE_VISIT_STARTER,
  SITE_VISIT_STARTER_OPTIONS,
  SITE_VISIT_SUBMISSION_V2,
  SITE_VISIT_V2,
} from '@formancy/report-corpus'
import { reportHash } from '@formancy/report-spec'
import { diffSchemas, schemaHash, type FormSchema } from '@formancy/spec'
import { validateSchema } from '@formancy/spec/validate'
import { describe, expect, test } from 'vitest'
import { generate, generatedFrom, readData, readOne } from './test-support.js'

/**
 * The Studio's site visit starter is what the generator writes of the
 * corpus's site visit form, version 2 (0045), held here because the corpus
 * cannot import the bridge -- the bridge's tests import the corpus. The
 * corpus holds the draft and its data written out as data; were the two to
 * drift, the Studio would open, and its gates prove, a starter the
 * generator no longer makes, or data the bridge no longer reads.
 */
describe('the site visit starter', () => {
  // The starter's report is the generated draft, to its hash, its
  // provenance naming version 2 by the hash computed of it.
  test('is the report generateReport writes of the site visit, version 2, to its hash', () => {
    const { report } = generatedFrom(generate(SITE_VISIT_V2, SITE_VISIT_STARTER_OPTIONS))
    expect(reportHash(SITE_VISIT_STARTER.report)).toBe(reportHash(report))
    expect(SITE_VISIT_STARTER.report).toEqual(report)
    expect(SITE_VISIT_STARTER.report.provenance).toEqual({ kind: 'form', form: 'site-visit', formHash: schemaHash(SITE_VISIT_V2) })
  })

  // Its data is the corpus's version-2 visit, read into it by the bridge:
  // the labels, the digits and the boxes the Studio prints are the
  // bridge's reading, not a hand's.
  test('prints the corpus’s version-2 visit, as the bridge reads it into the draft', () => {
    expect(readData(readOne(SITE_VISIT_STARTER.report, { form: SITE_VISIT_V2, submission: SITE_VISIT_SUBMISSION_V2 }))).toEqual(SITE_VISIT_STARTER.data)
  })
})

/**
 * The flat handover starter (0073) is what the generator writes of the
 * corpus's handover form, version 1, finished by the corpus's
 * `HANDOVER_FINISH` in one report-core batch, and the version-1 handover
 * the bridge reads into it, with the pictures it hands over: all of it
 * written out in the corpus, which cannot import the bridge, and held
 * here. The two versions are held here too, to the pinned formancy, which
 * the corpus does not depend on.
 */
describe('the flat handover starter', () => {
  // A version formancy refuses is one no host collected a handover with,
  // and a second version that differs by more than the declared rename
  // and the added photo would have the review on the PDF follow, or say,
  // more than 0073 claims it shows.
  test('stands on two versions formancy accepts, the second differing by the declared rename and the added photo alone', () => {
    expect([validateSchema(FLAT_HANDOVER_V1).valid, validateSchema(FLAT_HANDOVER_V2).valid]).toEqual([true, true])
    const said = diffSchemas(FLAT_HANDOVER_V1 as unknown as FormSchema, FLAT_HANDOVER_V2 as unknown as FormSchema)
    expect(said.map((change) => `${change.kind} ${change.path}`)).toEqual([
      'field.added model.fields.defects[].photo',
      'field.renamed model.fields.defects[].space',
    ])
  })

  // The starter's report is the generated draft with the commands applied,
  // to its hash: a change to the generator, to a command or to the commands
  // the corpus holds shows here, and not first in a picture. The notes are
  // what the generator says it assumed of version 1, each at its field.
  // The draft is written in Swiss German and no command declares a
  // language, so the form's English labels print in no render of it, the
  // cost 0073 names.
  test('is the draft generateReport writes of the handover, version 1, with HANDOVER_FINISH applied in one batch, to its hash', () => {
    const generated = generate(FLAT_HANDOVER_V1, FLAT_HANDOVER_OPTIONS)
    const { report: draft } = generatedFrom(generated)
    expect(generated.ok && generated.notes.map((note) => `${note.code} ${note.path}`)).toEqual([
      'present-always /form/model/fields/0',
      'present-always /form/model/fields/2',
      'number-integer /form/model/fields/5',
      'number-decimal /form/model/fields/6/fields/0',
      'number-decimal /form/model/fields/6/fields/1',
      'signature-drawn-or-typed /form/model/fields/9',
    ])
    const finished = batch(draft, HANDOVER_FINISH)
    if (!finished.ok) throw new Error(`refused: ${finished.code} ${finished.message}`)
    expect(reportHash(FLAT_HANDOVER.report)).toBe(reportHash(finished.report))
    expect(FLAT_HANDOVER.report).toEqual(finished.report)
    expect(FLAT_HANDOVER.report.provenance).toEqual({ kind: 'form', form: 'flat-handover', formHash: schemaHash(FLAT_HANDOVER_V1) })
    expect([FLAT_HANDOVER.report.locale, FLAT_HANDOVER.report.translations]).toEqual(['de-CH', undefined])
  })

  // Its data is the corpus's version-1 handover, read into it by the
  // bridge with the corpus's lookup handing over the photos, and its
  // pictures are what that read hands over: the corpus's copy of the
  // mark's drawing, or of a photo, that the bridge no longer writes would
  // print a picture no host is handed.
  test('prints the corpus’s version-1 handover as the bridge reads it, and the pictures it hands over are the corpus’s', () => {
    const outcome = readOne(FLAT_HANDOVER.report, { form: FLAT_HANDOVER_V1, submission: FLAT_HANDOVER_SUBMISSION_V1 }, { files: handoverFile })
    expect(readData(outcome)).toEqual(FLAT_HANDOVER.data)
    if (!outcome.ok) return
    const header = outcome.data.header as Readonly<Record<string, { readonly asset: string; readonly digest: string }>>
    const handed = ['photos_1', 'photos_2', 'photos_3', 'signature_drawn'].map((field) => {
      const ref = header[field] as { readonly asset: string; readonly digest: string }
      const image = outcome.images(ref)
      return { ...ref, mediaType: image?.mediaType, bytes: image?.bytes }
    })
    expect(handed).toEqual(HANDOVER_IMAGES.map(({ asset, digest, mediaType, bytes }) => ({ asset, digest, mediaType, bytes })))
  })
})
