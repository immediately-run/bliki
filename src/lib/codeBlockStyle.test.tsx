// @vitest-environment jsdom
// A fenced code block in an entry body is boxed and scrolls inside its box (dibber docs,
// 2026-12-03: a ```json block in a `.md` page rendered as bare monospace and its long line
// ran out of the column under the "On this page" rail).
//
// The premise is checked against the REAL safe renderer: a fence renders as a bare
// `pre > code`, with no wrapper class of Grove's, so only a `.grove-prose pre` rule can
// style it. Grove had none — `.grove-codeblock pre` matched nothing any renderer emits.
// The compiled path's markup is MDX's standard `pre > code` too. Layout itself (that the
// scroll stays inside the column) is jsdom-untestable; jsdom does resolve the cascade, so
// the declared overflow and box are read off the computed style of the rendered element.
import { describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { parseSafeMdast, renderMdast } from '@immediately-run/sdk/safeContent/index';
import { renderToStaticMarkup } from 'react-dom/server';
import { SAFE_INTRINSICS } from './safeIntrinsics';

const FENCE = [
  'Some prose.',
  '',
  '```json',
  '{ "description": "One line: a long value that runs well past the width of any reading column, which is the point" }',
  '```',
].join('\n');

/** Only the `.grove-prose pre` rules, so jsdom's CSS parser is not asked to read the whole sheet. */
async function proseCodeRules(): Promise<string> {
  // node:fs is loaded at run time: under the jsdom environment a static import resolves
  // to the browser stub (ContentTheme.test.tsx reads the stylesheet the same way).
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(join(process.cwd(), 'src', 'GroveApp.css'), 'utf8');
  const out = css.match(/\.grove-prose pre(?:>code)? \{[^}]*\}/g) ?? [];
  return out.join('\n');
}

const renderFence = async (): Promise<string> =>
  renderToStaticMarkup(renderMdast(await parseSafeMdast(FENCE), { components: SAFE_INTRINSICS as never }) as never);

describe('fenced code blocks in an entry body', () => {
  it('the safe renderer emits a bare pre > code for a fence', async () => {
    const html = await renderFence();
    expect(html).toMatch(/<pre[^>]*><code[^>]*>/);
    expect(html).not.toMatch(/grove-codeblock/);
  });

  it('a pre inside .grove-prose is a scrolling box', async () => {
    const rules = await proseCodeRules();
    expect(rules).not.toBe('');
    const style = document.createElement('style');
    style.textContent = rules;
    document.head.appendChild(style);
    const prose = document.createElement('div');
    prose.className = 'grove-prose';
    prose.innerHTML = await renderFence();
    document.body.appendChild(prose);
    const pre = prose.querySelector('pre')!;
    const cs = getComputedStyle(pre);
    expect(cs.overflowX).toBe('auto');
    expect(cs.maxWidth).toBe('100%');
    // jsdom does not expand a shorthand holding `var()`, so the box is read off the rule.
    const pre_ = rules.match(/\.grove-prose pre \{([^}]*)\}/)![1];
    expect(pre_).toMatch(/background:\s*var\(--panel\)/);
    expect(pre_).toMatch(/border:\s*1px solid var\(--line\)/);
  });
});
