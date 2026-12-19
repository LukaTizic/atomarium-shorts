// usage: node carousel.mjs <deck> <outdir> <nSlides>
// Run from remotion/: node carousel.mjs <deck> <outdir> <nSlides>  (then convert the PNGs to JPEG, quality 92)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'path';
import fs from 'fs';
const [,, deck, outdir, n] = process.argv;
const root = '/home/claude/atomarium-shorts/remotion';
const browser = fs.readdirSync('/opt/pw-browsers').filter((d) => d.startsWith('chromium_headless_shell-')).map((d) => `/opt/pw-browsers/${d}/chrome-headless-shell-linux64/chrome-headless-shell`).find((p) => fs.existsSync(p));
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts')});
fs.mkdirSync(outdir, {recursive: true});
for (let i = 0; i < Number(n); i++) {
  const inputProps = {deck, i};
  const opts = {serveUrl, browserExecutable: browser, chromiumOptions: {gl: 'swangle'}, inputProps};
  const composition = await selectComposition({...opts, id: 'Carousel'});
  await renderStill({...opts, composition, frame: 0, output: path.join(outdir, `${String(i + 1).padStart(2, '0')}.png`), imageFormat: 'png'});
  console.log('done', i + 1);
}
