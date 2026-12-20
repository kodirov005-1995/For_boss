import { describe, expect, it } from 'vitest';
import { hasCyrillic, latinToUzbekCyrillic } from '../uzbekTranslit';

describe('latinToUzbekCyrillic', () => {
  it('converts Uzbek workshop Latin text with apostrophes and digraphs to Cyrillic', () => {
    expect(
      latinToUzbekCyrillic(
        "Pechka 26 ga 36, obratkasi o'ng tomonda, podachasi chap tomonda, tent o'ng tarafda"
      )
    ).toBe('Печка 26 га 36, обраткаси ўнг томонда, подачаси чап томонда, тент ўнг тарафда');
  });

  it('handles sh, ch, q, h, g\' and initial e properly', () => {
    expect(latinToUzbekCyrillic("eshik g'ildirak shoshilinch qish")).toBe(
      'эшик ғилдирак шошилинч қиш'
    );
  });

  it('preserves phone numbers and URLs intact', () => {
    const out = latinToUzbekCyrillic('Akmal aka +998 90 123 45 67');
    expect(out).toBe('Акмал ака +998 90 123 45 67');
    expect(hasCyrillic(out)).toBe(true);
    expect(hasCyrillic('hello')).toBe(false);
  });
});
