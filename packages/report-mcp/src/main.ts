#!/usr/bin/env node
import { open } from 'node:fs/promises'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { createReportMcpServer } from './server.js'
import { readSettings } from './settings.js'

/**
 * A token's file, refused where anybody but its owner can read it: the token
 * is that person (0150). Its mode and its text are read from one opened
 * file, so that no other takes its place in between. Windows has no such
 * mode, and a file there is its owner's to keep. What is thrown is never
 * shown: settings.ts says that the file could not be read, and not its path.
 */
async function tokenFile(path: string): Promise<string> {
  const file = await open(path, 'r')
  try {
    if (process.platform !== 'win32' && ((await file.stat()).mode & 0o077) !== 0) throw new Error('others can read it')
    return await file.readFile('utf8')
  } finally {
    await file.close()
  }
}

/**
 * The executable, `formancy-report-mcp`: what a client launches, speaking
 * the protocol down the process's pipes (0088).
 *
 * The composition root, and the only module that touches the process: it
 * reads the environment once, here, handed to settings.ts to parse, with
 * Node's reader of files, through which a token's file is read again
 * before each request, and never one that others can read. Neither setting is a supported state, not a
 * degraded one: the tools that need nothing are the useful half, and an
 * agent can write and check a whole report before anyone has deployed
 * Report's server. Both, and the tools that ask it are registered too, as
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
