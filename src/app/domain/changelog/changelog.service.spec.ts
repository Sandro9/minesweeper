import { parseChangelogMarkdown, parseInlineCode } from './changelog.service';

describe('Changelog markdown parser', () => {
  it('parses versions with and without dates and maps item types', () => {
    const md = [
      '## 1.2.0 (2026-12-21)',
      '',
      '### Added',
      '- Endless Mode (`/endless`) support',
      '',
      '### Changed',
      '- Updated UI layout',
      '',
      '## 1.0.1',
      '',
      '### Fixed',
      '- Fixed invalid board generation',
    ].join('\n');

    const entries = parseChangelogMarkdown(md);
    expect(entries.length).toBe(2);
    expect(entries[0].version).toBe('1.2.0');
    expect(entries[0].date).toBe('2026-12-21');
    expect(entries[0].items.length).toBe(2);
    expect(entries[0].items[0].type).toBe('added');
    expect(entries[0].items[1].type).toBe('changed');
    expect(entries[1].version).toBe('1.0.1');
    expect(entries[1].date).toBeNull();
    expect(entries[1].items[0].type).toBe('fixed');
  });

  it('splits inline code segments without altering text', () => {
    expect(parseInlineCode('Press `R` or `N` now')).toEqual([
      { text: 'Press ', isCode: false },
      { text: 'R', isCode: true },
      { text: ' or ', isCode: false },
      { text: 'N', isCode: true },
      { text: ' now', isCode: false },
    ]);
  });
});
