// SPDX-License-Identifier: Apache-2.0
// One unit of space between strokes. Each letter starts at the origin and is two units high.
export const MORSE = Object.fromEntries('A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--..'.split(' ').map((s) => [s[0], s.slice(1)]));

const alphabet = {};
for (const [letter, code] of Object.entries(MORSE)) {
  let x = 0, path = '';
  for (const stroke of code) {
    const w = stroke === '.' ? 1 : 3;
    path += `M${x} 0h${w}v2h-${w}z`;
    x += w + 1;
  }
  alphabet[letter] = { width: x - 1, path };
}

export const bars = (letter) => alphabet[letter];
