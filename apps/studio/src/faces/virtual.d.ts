/** The digest of each font file, as a report's asset names it (`plugin.ts`). */
declare module 'virtual:formancy-report-face-digests' {
  const digests: Readonly<Record<import('./files.js').FaceFile, string>>
  export default digests
}

/** One font file's bytes, in base64. */
declare module 'virtual:formancy-report-face/*' {
  const base64: string
  export default base64
}
