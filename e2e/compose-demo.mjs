// Converts the newest Playwright demo recording to an upload-ready MP4 in ./demo.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

function find(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? find(p) : p.endsWith('.webm') && p.includes('demo') ? [p] : [];
  });
}

const videos = find('test-results').sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
if (!videos.length) throw new Error('No demo recording found in test-results/');
mkdirSync('demo', { recursive: true });
const out = process.env.DEMO_OUT ?? 'demo/jtp1-tourism-analytics-demo.mp4';
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', videos[0], '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-movflags', '+faststart', out], { stdio: 'inherit' });
console.log(`${out} ${(statSync(out).size / 1e6).toFixed(1)} MB`);
