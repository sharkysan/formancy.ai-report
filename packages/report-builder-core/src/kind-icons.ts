/**
 * One icon for each kind of thing a report holds: in the outline before a
 * row's words, and in the insert menu before the kind's name, so that a
 * person who picked one there knows its row here (0110). A row says what a
 * component prints, and "Offerte", a text, "Betrag", a table's column, and
 * "Columns", a block that holds others, read alike without it.
 *
 * As the toolbar's are (0103), each is one path of strokes in a 16 by 16
 * box, 1.5 wide with round ends, drawn for this editor: data, so no builder
 * draws its own. A kind the format gains does not compile until it has one.
 */
import type { PartKind, ReportLevelPart } from './model.js'

export const KIND_ICONS: { readonly [K in PartKind | ReportLevelPart]: string } = {
  text: 'M3.5 5V3.5h9V5M8 3.5v9M6.25 12.5h3.5',
  image: 'M2.5 3h11v10h-11zM2.5 11.25 5.75 8l5 5M9 11.25l1.75-1.75 2.75 2.75M10.5 6h.01',
  table: 'M2.5 3h11v10h-11zM2.5 6.25h11M2.5 9.5h11M6.5 6.25V13',
  // One column out of a table, with its heading.
  tableColumn: 'M5.25 2.5h5.5v11h-5.5zM5.25 5.75h5.5',
  chart: 'M2.5 2.5v11h11M5.75 11V8.5M8.75 11V4.5M11.75 11V6.5',
  columns: 'M2.5 3h4.25v10H2.5zM9.25 3h4.25v10H9.25z',
  // A frame that holds what stands in it.
  section: 'M2.5 3h11v10h-11zM5.25 6.25h5.5M5.25 9.25h3.5',
  // Two lines between brackets: held on one page.
  keepTogether: 'M4.5 2.5h-2v11h2M11.5 2.5h2v11h-2M5.75 6.5h4.5M5.75 9.5h4.5',
  line: 'M2.5 8h11',
  rectangle: 'M2.5 4.5h11v7h-11z',
  // Room between two edges.
  spacer: 'M2.5 2.5h11M2.5 13.5h11M8 5.25v5.5M6.25 7 8 5.25 9.75 7M6.25 9 8 10.75 9.75 9',
  // A page's foot, the cut, and the next page's head.
  pageBreak: 'M3.5 2.5v3h9v-3M3.5 13.5v-3h9v3M2 8h1.75M7.1 8h1.8M12.25 8H14',
  qrCode: 'M2.5 2.5h4v4h-4zM9.5 2.5h4v4h-4zM2.5 9.5h4v4h-4zM9.5 9.5h1.25v1.25M13.5 9.5v1.25M9.5 13.5h1.25M13.5 13.5h-.01',
  // The euro it transfers.
  epcQrCode: 'M12.25 4.25a4.75 4.75 0 1 0 0 7.5M2.5 6.75h6M2.5 9.25h6',
  // A stroke of a pen over the rule it is written on.
  signingPlace: 'M2.5 13.5h11M3 9.75C5 8 7 4.5 6 3S3.75 6.5 5 9s2.25-2.25 3.25-2.25S8.5 9.5 10 9.5s1.5-1 3-1',
  // The slip: its receipt, and the payment part with its code.
  paymentPart: 'M2 3.5h12v9H2zM5.5 3.5v9M8.25 6h3.25v3.25H8.25z',
  // A sheet with its corner folded.
  eInvoice: 'M3.5 2.5h6l3 3v8h-9zM9.5 2.5v3h3M6 8.5h4M6 11h4',
}

/** Add image…'s, which is no kind: a picture, and what is added to it. */
export const ADD_IMAGE_ICON = 'M13.5 8.5V13h-11V3h6M2.5 11.25 5.75 8l5 5M12 2.5v4M10 4.5h4'
