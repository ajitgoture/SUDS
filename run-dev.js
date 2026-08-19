const { spawn } = require('child_process');
const path = require('path');

console.log('Starting Smart Unified Donation System (SUDS) Dev Servers...');

function runProcess(dir, command, args, prefix) {
  const child = spawn(command, args, {
    cwd: path.join(__dirname, dir),
    shell: true
  });

  child.stdout.on('data', (data) => {
    process.stdout.write(`[${prefix}] ${data}`);
  });

  child.stderr.on('data', (data) => {
    process.stderr.write(`[${prefix}-ERR] ${data}`);
  });

  child.on('close', (code) => {
    console.log(`[${prefix}] exited with code ${code}`);
    process.exit(code);
  });

  return child;
}

const serverProcess = runProcess('server', 'npm', ['run', 'dev'], 'SERVER');
const clientProcess = runProcess('client', 'npm', ['run', 'dev'], 'CLIENT');

// Handle process termination
process.on('SIGINT', () => {
  console.log('\nStopping servers...');
  serverProcess.kill();
  clientProcess.kill();
  process.exit();
});
