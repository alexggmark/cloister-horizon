import { readFile } from 'node:fs/promises';
import { glob } from 'node:fs/promises';
import stylelint from 'stylelint';

const STYLESHEET = /\{%-?\s*stylesheet\s*-?%\}([\s\S]*?)\{%-?\s*endstylesheet\s*-?%\}/;
let failed = false;

for await (const file of glob('{sections,blocks,snippets}/*.liquid')) {
  const source = await readFile(file, 'utf8');
  const match = STYLESHEET.exec(source);
  if (!match) continue;

  const lineOffset = source.slice(0, match.index).split('\n').length - 1;
  const { results } = await stylelint.lint({
    code: match[1],
    codeFilename: file.replace(/\.liquid$/, '.css'),
    config: { extends: ['./stylelint.config.js'], rules: { 'color-no-hex': true } },
  });

  for (const { line, column, text } of results[0].warnings) {
    failed = true;
    console.error(`${file}:${line + lineOffset}:${column}  ${text}`);
  }
}

if (failed) process.exit(1);
