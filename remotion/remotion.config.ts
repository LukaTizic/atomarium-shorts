// Settings that make Remotion work in Claude's cloud workspace (see ../REMOTION.md).
// Remotion's own browser download (remotion.media) is blocked there, so we point it at a browser
// that is already installed. Use the Chrome *headless shell*: full desktop Chrome rendered some
// frames as scrambled tiles or half-drawn (tested 18 Dec 2026). No GPU, so 3D runs on the CPU ("swangle").
import fs from 'fs';
import {Config} from '@remotion/cli/config';

const candidates = [
  process.env.REMOTION_CHROME,
  '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell',
  ...(fs.existsSync('/opt/pw-browsers')
    ? fs
        .readdirSync('/opt/pw-browsers')
        .filter((d) => d.startsWith('chromium_headless_shell-'))
        .map((d) => `/opt/pw-browsers/${d}/chrome-headless-shell-linux64/chrome-headless-shell`)
    : []),
  '/usr/bin/google-chrome', // last resort: check every frame (see REMOTION.md)
].filter((p): p is string => Boolean(p));

const browser = candidates.find((p) => fs.existsSync(p));
if (browser) Config.setBrowserExecutable(browser);

Config.setChromiumOpenGlRenderer('swangle');
Config.setConcurrency(2);
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCrf(18);
Config.setOverwriteOutput(true);
