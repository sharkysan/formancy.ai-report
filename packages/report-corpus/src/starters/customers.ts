/**
 * Three sample customers of each starter (0119): the one its data is of,
 * and two more a person who edits its sentences should have in mind -- one
 * whose name is long, and, where the starter reads a value that may be
 * missing, one who lacks it. Written as what differs in the header, so
 * that a starter's lines, totals and codes stay the ones its tests hold.
 * What a report is about is its customer here: a building, a product or a
 * month where it is that.
 */
import type { Starter } from './starter.js'

export interface StarterCustomer {
  /** What a person picks them by. */
  readonly name: string
  /** The header's values that are theirs, over the starter's own. */
  readonly header: Readonly<Record<string, unknown>>
}

const LONG = 'Stiftung für Wohnen und Arbeiten im Alter Bümpliz'

export const STARTER_CUSTOMERS: Readonly<Record<string, readonly StarterCustomer[]>> = {
  'service-inspection': [
    { name: 'Bäckerei Müller AG', header: {} },
    {
      name: 'Schulhaus Längenbühl',
      header: { customer: 'Schulhaus Längenbühl', site: 'Schulweg 3, 3052 Zollikofen', defectFound: false, defect: null, photo: null, hasPhoto: false },
    },
    { name: LONG, header: { customer: LONG, site: 'Brünnenstrasse 126, 3018 Bern' } },
  ],
  quotation: [
    { name: 'Bäckerei Müller AG', header: {} },
    {
      name: 'Restaurant Sonne',
      header: {
        customer: 'Restaurant Sonne',
        street: 'Dorfplatz 1',
        postcode: '3123',
        city: 'Belp',
        contact: null,
        quotedOn: '2026-12-18',
        validUntil: '2027-01-17',
      },
    },
    {
      name: LONG,
      header: {
        customer: LONG,
        street: 'Brünnenstrasse 126',
        postcode: '3018',
        city: 'Bern',
        contact: 'Frau Dr. Nadine Aeschlimann-Zurbriggen',
        validUntil: null,
      },
    },
  ],
  'grouped-equipment': [
    { name: 'Formancy Facility Services AG', header: {} },
    { name: 'Gemeinde Muster', header: { company: 'Gemeinde Muster' } },
    { name: LONG, header: { company: LONG } },
  ],
  invoice: [
    { name: 'Bäckerei Müller AG', header: {} },
    { name: 'Restaurant Sonne', header: { customer: 'Restaurant Sonne', street: 'Dorfplatz', buildingNumber: '1', postcode: '3123', city: 'Belp' } },
    { name: LONG, header: { customer: LONG, street: 'Brünnenstrasse', buildingNumber: '126', postcode: '3018', city: 'Bern' } },
  ],
  'euro-invoice': [
    { name: 'Erika Mustermann', header: {} },
    { name: 'Café Lindenblüte', header: { customer: 'Café Lindenblüte', street: 'Am Markt', buildingNumber: '3', postcode: '53111', city: 'Bonn' } },
    {
      name: 'Hausgemeinschaft Friedrich-Wilhelm-Straße 114 bis 118',
      header: {
        customer: 'Hausgemeinschaft Friedrich-Wilhelm-Straße 114 bis 118',
        street: 'Friedrich-Wilhelm-Straße',
        buildingNumber: '114',
        postcode: '51065',
        city: 'Köln',
      },
    },
  ],
  'e-invoice': [
    { name: 'Gasthaus Zur Linde GmbH', header: {} },
    { name: 'Café Lindenblüte', header: { customer: 'Café Lindenblüte', street: 'Am Markt', buildingNumber: '3', postcode: '53111', city: 'Bonn' } },
    {
      name: 'Kulturverein Alte Feuerwache Köln-Ehrenfeld e. V.',
      header: { customer: 'Kulturverein Alte Feuerwache Köln-Ehrenfeld e. V.', street: 'Melchiorstraße', buildingNumber: '3', postcode: '50670', city: 'Köln' },
    },
  ],
  'e-invoice-xrechnung': [
    { name: 'Bundesamt für Beispielwesen', header: {} },
    { name: 'Musterbehörde', header: { customer: 'Musterbehörde', street: 'Amtsplatz', buildingNumber: '1', postcode: '53111', city: 'Bonn' } },
    {
      name: 'Landesanstalt für Muster und Beispiele Rheinland',
      header: {
        customer: 'Landesanstalt für Muster und Beispiele Rheinland',
        street: 'Rheinuferstraße',
        buildingNumber: '40',
        postcode: '50668',
        city: 'Köln',
      },
    },
  ],
  'site-visit': [
    { name: 'Bahnhofplatz 1', header: {} },
    { name: 'Dorfplatz 1', header: { site: 'Dorfplatz 1, 3123 Belp', name: null, licence: null, outcome: 'Bestanden', summary: null } },
    { name: 'Schulweg 3', header: { site: 'Schulweg 3, 3052 Zollikofen', name: 'Dr. Nadine Aeschlimann-Zurbriggen', startedAt: '2026-10-21T12:20:00Z' } },
  ],
  'order-confirmation': [
    { name: 'Bäckerei Müller AG', header: {} },
    { name: 'Restaurant Sonne', header: { customer: 'Restaurant Sonne', street: 'Dorfplatz 1', postcode: '3123', city: 'Belp', customerOrder: '17' } },
    { name: LONG, header: { customer: LONG, street: 'Brünnenstrasse 126', postcode: '3018', city: 'Bern', customerOrder: 'EK-2026/11-000842' } },
  ],
  'product-data-sheet': [
    { name: 'ThermoPlan FB 30', header: {} },
    { name: 'ThermoPlan FB 60', header: { product: 'ThermoPlan FB 60', article: 'TP-FB60-1200', thickness: '60', resistance: '1.80' } },
    { name: 'ThermoPlan FB 100', header: { product: 'ThermoPlan FB 100', article: 'TP-FB100-1200', thickness: '100', resistance: '3.00' } },
  ],
  'payment-reminder': [
    { name: 'Schreinerei Keller GmbH', header: {} },
    { name: 'Restaurant Sonne', header: { customer: 'Restaurant Sonne', street: 'Dorfplatz', buildingNumber: '1', postcode: '3123', city: 'Belp' } },
    { name: LONG, header: { customer: LONG, street: 'Brünnenstrasse', buildingNumber: '126', postcode: '3018', city: 'Bern' } },
  ],
  'sales-report': [
    { name: 'November 2026', header: {} },
    { name: 'Mai 2026', header: { month: 'Mai 2026', from: '2026-05-01', to: '2026-05-31', issuedOn: '2026-06-01' } },
    { name: 'September 2026', header: { month: 'September 2026', from: '2026-09-01', to: '2026-09-30', issuedOn: '2026-10-01' } },
  ],
  'flat-handover': [
    { name: 'Jonas Brändli', header: {} },
    { name: 'Mia Frei', header: { tenantName: 'Mia Frei', address: 'Dorfplatz 1, 3123 Belp', floor: null, remarks: null, forwarding: null } },
    { name: 'Elisabeth von Wattenwyl-Zurbriggen', header: { tenantName: 'Elisabeth von Wattenwyl-Zurbriggen', floor: 'Dachgeschoss rechts' } },
  ],
}

/** The starter's data as `customer` has it. */
export function dataOf(starter: Pick<Starter, 'data'>, customer: StarterCustomer): Starter['data'] {
  return { ...starter.data, header: { ...starter.data.header, ...customer.header } }
}
