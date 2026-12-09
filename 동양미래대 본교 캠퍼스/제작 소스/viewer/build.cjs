const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { buildSync } = require('esbuild');

const [model, output, ...flags] = process.argv.slice(2);
const web = flags.includes('--web');
const args = flags.filter(flag => flag !== '--web');
if (!model || !output || args.length % 2) {
  throw new Error('node build.cjs model.glb viewer.html [--web] [--poster image] [--comparison image] [--avatar donggrae.glb] [--collision walk-data.json]');
}
const opts = Object.fromEntries(Array.from({ length: args.length / 2 }, (_, i) => [args[2 * i], args[2 * i + 1]]));
const local = (...parts) => path.join(__dirname, ...parts);
const read = file => fs.readFileSync(file, 'utf8');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const assetsFolder = 'viewer-assets';
const destination = path.dirname(path.resolve(output));
const relativeUrl = file => path.relative(destination, path.resolve(file)).split(path.sep).map(encodeURIComponent).join('/');

function escape(value) {
  return String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function replaceFile(file, bytes) {
  // Active local tours can still have the previous model open on Windows.
  const temporary = file + '.' + crypto.randomUUID() + '.tmp';
  try {
    fs.writeFileSync(temporary, bytes, { flag: 'wx' });
    fs.renameSync(temporary, file);
  } catch (error) {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
    throw error;
  }
}

function publish(name, bytes, digest = sha(bytes)) {
  const directory = path.join(destination, assetsFolder);
  fs.mkdirSync(directory, { recursive: true });
  const target = path.join(directory, name);
  const unchanged = fs.existsSync(target) && fs.statSync(target).size === Buffer.byteLength(bytes) &&
    sha(fs.readFileSync(target)) === digest;
  if (!unchanged) {
    try {
      replaceFile(target, bytes);
    } catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) throw error;
      // A running tour or sync client may still hold the previous asset on Windows.
      const ext = path.extname(name);
      name = path.basename(name, ext) + '-' + digest.slice(0, 12) + ext;
      const alternate = path.join(directory, name);
      if (!fs.existsSync(alternate) || sha(fs.readFileSync(alternate)) !== digest) replaceFile(alternate, bytes);
    }
  }
  return './' + assetsFolder + '/' + encodeURIComponent(name) + '?v=' + digest.slice(0, 12);
}

function image(file) {
  const binary = fs.readFileSync(file);
  const ext = path.extname(file).toLowerCase();
  if (web) {
    if (path.dirname(path.resolve(file)) === destination) return './' + relativeUrl(file);
    const digest = sha(binary);
    return publish('img-' + digest.slice(0, 16) + ext, binary, digest);
  }
  const type = ext === '.png' ? 'png' : ext === '.webp' ? 'webp' : 'jpeg';
  return 'data:image/' + type + ';base64,' + binary.toString('base64');
}

function assetTag(id, type, text, attributes = '') {
  return '<script id="' + id + '" type="' + type + '"' + attributes + '>' + text + '</script>';
}

async function main() {
  const binary = fs.readFileSync(model);
  if (binary.toString('ascii', 0, 4) !== 'glTF' ||
      binary.readUInt32LE(4) !== 2 || binary.readUInt32LE(8) !== binary.length) {
    throw new Error('Expected complete binary glTF 2');
  }
  const modelHash = sha(binary);
  const collisions = opts['--collision'] ? JSON.parse(read(opts['--collision'])) : {};
  if (collisions.source_sha256 && collisions.source_sha256.toLowerCase() !== modelHash) {
    throw new Error('걷기 지형과 캠퍼스 GLB의 원본이 다릅니다. 같은 GLB로 만든 지형을 사용하세요.');
  }
  if (web && path.dirname(path.resolve(model)) !== destination) {
    throw new Error('웹용 산책 페이지와 원본 GLB는 같은 폴더에 있어야 합니다.');
  }

  const entry = opts['--avatar']
    ? "import {startMap} from './scene.js';import {createPlayer} from './player.js';startMap(createPlayer);"
    : "import {startMap} from './scene.js';startMap();";
  const js = buildSync({
    stdin: { contents: entry, resolveDir: __dirname, sourcefile: 'campus-viewer.js' },
    bundle: true, write: false, format: 'iife', target: 'es2020', minify: true, legalComments: 'inline',
  }).outputFiles[0].text;
  let html = read(local('page.html'));
  const offline='캠퍼스 산책 (오프라인 원본).html';
  if(web && fs.existsSync(path.join(destination,offline))){
    html=html.replace('</head>',"<script>if(location.protocol==='file:')location.replace("+JSON.stringify(offline)+"+location.hash)</script></head>");
  }
  const replace = (from, to) => { html = html.replace(from, () => to); };
  replace('/*CAMPUS_CSS*/', ['campus.css', 'player.css', 'chase.css'].map(file => read(local(file))).join('\n'));

  const sourcesPath = local('refs', 'sources.json');
  const sources = fs.existsSync(sourcesPath) ? JSON.parse(read(sourcesPath)) : [];
  const cards = sources.map(item => `<figure data-place="${escape(String(item.id).toLowerCase())}"><a target="_blank" rel="noreferrer" href="${escape(item.url)}"><span class="thumb"><img loading="lazy" alt="${escape(item.description)}" src="${image(local('refs', item.thumb))}"></span><h3>${escape(item.title)} ↗</h3></a><figcaption>${escape(item.description)}<span class="meta"><a target="_blank" rel="noreferrer" href="${escape(item.page)}">${escape(item.source || '동양미래대학교')} ↗</a> · ${escape(item.date || '촬영일 모름')}</span></figcaption></figure>`).join('');
  replace('<!--CAMPUS_CARDS-->', cards);
  const plaza = read(local('plaza-photos.html')).replace(/<figure>([^\n]+__THUMB_(hqdoors|door)__[^\n]*)/g,
    (_, card, key) => '<figure data-place="' + (key === 'hqdoors' ? 'hq' : 'lib') + '">' + card);
  replace('<!--PLAZA_CARDS-->', plaza);
  html = html.replace(/<img src="__THUMB_([a-z]+)__"/g,
    (_, name) => '<img loading="lazy" src="' + image(local('thumbs', name + '.jpg')) + '"');
  const poster = opts['--poster'] && image(opts['--poster']);
  replace('<!--POSTER-->', poster ? `<img id="poster" alt="동양미래대학교 캠퍼스 모형 미리보기" src="${poster}" fetchpriority="high">` : '');
  if (opts['--comparison']) {
    replace('<!--COMPARE_ACTION-->', '<button type="button" id="compare-open">항공사진 대조</button>');
    replace('<!--COMPARE_IMAGE-->', `<img id="compare-img" draggable="false" ${web ? 'data-src' : 'src'}="${image(opts['--comparison'])}" alt="항공사진과 캠퍼스 배치 대조">`);
  }

  const octets = 'application/octet-stream';
  const avatar = opts['--avatar'] && fs.readFileSync(opts['--avatar']);
  const song = opts['--avatar'] && fs.readFileSync(local('audio', 'donggrae-chase.mp3'));
  const walk = JSON.stringify(collisions).replaceAll('<', '\\u003c');
  const revision = ` data-model-sha256="${modelHash}" data-viewer-sha256="${sha(js)}"`;
  let tags, script;
  if (web) {
    const { packGlb } = require('./pack_glb.cjs');
    const packed = await packGlb(binary);
    const campus = publish('campus.glb', packed);
    const original = './' + relativeUrl(model) + '?v=' + modelHash.slice(0, 12);
    const preview = poster ? `<link rel="preload" as="image" fetchpriority="high" href="${poster}">` : '';
    replace('<!--MODEL_PRELOAD-->', preview + `<link rel="preload" as="fetch" href="${campus}" crossorigin>`);
    tags = [
      assetTag('glb-data', octets, '', ` data-src="${campus}" data-original="${original}"` + revision),
      assetTag('avatar-glb', octets, '', avatar ? ` data-src="${publish('donggrae.glb', avatar)}"` : ''),
      assetTag('walk-data', 'application/json', '', avatar ? ` data-src="${publish('walk-data.json', walk)}"` : ''),
      assetTag('chase-song', octets, '', song ? ` data-src="${publish('donggrae-chase.mp3', song)}"` : ''),
    ];
    script = `<script defer src="${publish('viewer.js', js)}"></script>`;
  } else {
    replace('<!--MODEL_PRELOAD-->', '');
    tags = [
      assetTag('glb-data', octets, binary.toString('base64'), revision),
      assetTag('avatar-glb', octets, avatar ? avatar.toString('base64') : ''),
      assetTag('walk-data', 'application/json', walk),
      assetTag('chase-song', octets, song ? song.toString('base64') : ''),
    ];
    script = '<script>' + js.replace(/<\/script/gi, '<\\/script') + '</script>';
  }

  replace('<!--CAMPUS_ASSET_TAGS-->', tags.join('\n'));
  replace('<!--CAMPUS_SCRIPT-->', script);
  const license = read(require.resolve('three').replace(/[\\/]build[\\/][^\\/]+$/, '/LICENSE'));
  replace('<!--LICENSE-->', '<!-- ' + license.replaceAll('-->', '-- >') + ' -->');
  replaceFile(output, html);
  console.log('Saved', path.resolve(output), Buffer.byteLength(html), 'bytes');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
