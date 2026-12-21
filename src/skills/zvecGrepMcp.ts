import { spawn } from 'node:child_process';
import { commandLaunch } from '../backends/launch.ts';
import { zvecGrepServerArgs } from './opencodeMcp.ts';

// OpenCode launches an executable directly. On Windows, npm provides a .cmd
// shim, which needs the same cmd.exe quoting used by sideCode's CLI probes.
const executable = process.argv[2];
if (!executable) process.exit(1);
const command = commandLaunch(process.platform, executable, zvecGrepServerArgs(), process.env.ComSpec);
const child = spawn(command.command, command.args, {
  stdio: 'inherit',
  windowsHide: true,
  windowsVerbatimArguments: command.verbatim
});
child.once('error', () => { process.exitCode = 1; });
child.once('exit', (code) => { process.exitCode = code ?? 1; });
