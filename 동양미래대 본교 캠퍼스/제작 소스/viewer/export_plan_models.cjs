// Export the same meshes, material maps and placements built by the walking viewer.
// Run: node export_plan_models.cjs <working directory> [Chrome or Chromium executable]
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { createHash, randomUUID } = require('node:crypto');
const esbuild = require('esbuild');

async function main() {
  if (!process.argv[2]) throw new Error('Pass the output directory for the floor models');
  const output = path.resolve(process.argv[2]);
  const executable = process.argv[3] || process.env.CHROME_PATH ||
    path.join(process.env.ProgramFiles || '', 'Google', 'Chrome', 'Application', 'chrome.exe');
  const bundle = await esbuild.build({
    absWorkingDir: __dirname, entryPoints: ['export_plan_scene.js'], bundle: true,
    platform: 'browser', format: 'iife', write: false, metafile:true,
  });
  fs.mkdirSync(output, { recursive: true });
  const inputs = Object.keys(bundle.metafile.inputs).filter(file=>!file.startsWith('node_modules/'));
  const hashes = Object.fromEntries(inputs.map(file=>[file,createHash('sha256')
    .update(fs.readFileSync(path.resolve(__dirname,file))).digest('hex')]));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'campus-floor-export-'));
  const token = '/' + randomUUID();
  const script = bundle.outputFiles[0].contents;
  let done, fail, browser, deadline;
  const finished = new Promise((resolve, reject) => { done = resolve; fail = reject; });
  const server = http.createServer(async (req, res) => {
    if (req.method === 'GET' && req.url === token) {
      res.setHeader('Content-Type','text/html; charset=utf-8');
      return res.end('<!DOCTYPE html><meta charset=utf-8><script src="' + token + '/export.js"></script>');
    }
    if (req.method === 'GET' && req.url === token + '/export.js') {
      res.setHeader('Content-Type','application/javascript'); return res.end(script);
    }
    const file = req.url.slice(token.length + 1);
    if (req.method !== 'POST' || !req.url.startsWith(token + '/') ||
        !['plans.glb','plans.json','complete','error'].includes(file)) {
      res.writeHead(404); return res.end();
    }
    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const bytes = Buffer.concat(chunks);
      if (file === 'error') fail(new Error(bytes.toString('utf8')));
      else if (file === 'complete') done();
      else fs.writeFileSync(path.join(output, file), bytes);
      res.end('OK');
    } catch (error) { res.writeHead(500); res.end(); fail(error); }
  });
  try {
    await new Promise((resolve,reject) => {server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
    browser = spawn(executable, ['--headless=new','--disable-gpu','--disable-extensions',
      '--disable-background-timer-throttling','--no-first-run','--no-default-browser-check',
      '--user-data-dir=' + profile, 'http://127.0.0.1:' + server.address().port + token],
    {stdio:'ignore', windowsHide:true});
    browser.on('error',fail);
    browser.once('exit',(code) => fail(new Error('Browser exited before exporting floors (' + code + ')')));
    deadline = setTimeout(() => fail(new Error('Floor export timed out')), 180000);
    await finished;
    fs.writeFileSync(path.join(output,'floor-sources.json'),JSON.stringify(hashes,null,2));
  } finally {
    clearTimeout(deadline);
    if (browser && browser.exitCode === null) {
      const closed = new Promise(resolve => browser.once('close',resolve));
      browser.kill(); await closed;
    }
    server.closeAllConnections();
    server.close();
    try { fs.rmSync(profile, {recursive:true,force:true,maxRetries:4,retryDelay:150}); } catch (error) {
      if (!['EBUSY','ENOTEMPTY','EPERM'].includes(error.code)) throw error;
    }
  }
}
main().catch(error => {console.error(error);process.exitCode=1;});
