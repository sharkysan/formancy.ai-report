#!/usr/bin/env node
import { open } from 'node:fs/promises'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { createReportMcpServer } from './server.js'
import { readSettings } from './settings.js'

/**
 * The token's file, refused where anyone but its owner can read it: the
 * token is the person's. Windows has no POSIX mode; a file there is the
 * operator's to keep. A refusal is thrown, so settings.ts says the file
 * could not be read and quotes neither path nor contents.
 */
async function tokenFile(path: string): Promise<string> {
  const handle = await open(path, 'r')
  try {
    const found = await handle.stat()
    if (process.platform !== 'win32' && (found.mode & 0o077) !== 0) throw new Error('readable by others')
    return await handle.readFile('utf8')
  } finally {
    await handle.close()
  }
}

/**
 * The executable, `formancy-report-mcp`: what a client launches, speaking
 * the protocol down the process's pipes (0088).
 *
 * The composition root, and the only module that touches the process: it
 * reads the environment once, here, handed to settings.ts to parse, with
 * Node's reader of files, through which a token's file is read again
 * before each request, and refused where anyone but its owner can read it.
 * Neither setting is a supported state, not a degraded one: the tools that
 * need nothing are the useful half, and an agent can write and check a
 * whole report before anyone has deployed Report's server. Both, and the tools that ask it are registered too, as
 * the person whose token the setting names. One without the other, or a
 * setting refused, and the bin does not start: a line on standard error
 * for each problem, each naming its setting and none a value, and exit 1.
 * Standard output is the protocol's alone; nothing else is written to it,
 * and nothing is logged. stdio and no port, so nothing here listens where
 * something else could reach it.
 */
const settings = readSettings(process.env, tokenFile)
if (settings.ok) {
  const server = createReportMcpServer(settings.client === undefined ? {} : { client: settings.client })
  await server.connect(new StdioServerTransport(process.stdin, process.stdout))
} else {
  process.stderr.write(`${settings.problems.join('\n')}\n`)
  process.exitCode = 1
}
