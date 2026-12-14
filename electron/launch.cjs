const { spawn } = require('child_process');
const electronPath = require('electron');

const cleanEnv = {};
for (const key of Object.keys(process.env)) {
  if (key !== 'ELECTRON_RUN_AS_NODE') {
    cleanEnv[key] = process.env[key];
  }
}

const child = spawn(electronPath, ['.'], {
  stdio: 'inherit',
  env: cleanEnv,
  windowsHide: false,
});

child.on('close', (code) => {
  process.exit(code || 0);
});
