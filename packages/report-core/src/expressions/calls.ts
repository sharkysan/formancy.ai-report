/**
 * The calls a report expression may make: those of formancy's spec 6,
 * which report-core was written against (0009).
 *
 * `@formancy/expressions` registers every call a later spec version added
 * (`ADDED_CALLS`, formancy.ai 0255) for a caller that names no version, as
 * report-core named none before 0.15.0. formancy's spec 7 added four
 * (formancy.ai 0269): `hasRole`, which asks who is filling a form in, and
 * a render has nobody, so the editor would pass it and every render fail;
 * `dec` of a double, which a report refuses; and rounding by a mode or to
 * significant digits, which no rounding a report states says. Each
 * compile names this version, so each of those is refused where it is
 * written, as a call that does not exist, as before, until a change of its
 * own takes one and says what it means in a report.
 */
export const CALLS_OF_SPEC_VERSION = 6
