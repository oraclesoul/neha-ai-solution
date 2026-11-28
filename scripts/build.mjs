import { mkdir, cp } from 'node:fs/promises';

await mkdir('dist', { recursive: true });
for (const file of ['index.html', 'styles.css', 'app.js', 'projects.js', 'journey.js', 'assets']) {
  await cp(file, `dist/${file}`, { recursive: true });
}
console.log('Static site built in dist. No client secrets or build dependencies.');
