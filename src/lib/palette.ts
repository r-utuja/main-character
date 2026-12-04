/** Label colours. Every swatch passes 4.5:1 contrast with ink text (see palette.test.ts). */
export const PALETTE: { name: string; color: string }[] = [
  { name: 'lime', color: '#CDF56A' },
  { name: 'lilac', color: '#B8A6FF' },
  { name: 'periwinkle', color: '#9DB0FF' },
  { name: 'sky', color: '#86CBFF' },
  { name: 'aqua', color: '#6FDCE3' },
  { name: 'mint', color: '#7EE8C0' },
  { name: 'butter', color: '#FFE27A' },
  { name: 'peach', color: '#FFC9A3' },
  { name: 'tangerine', color: '#FFA36C' },
  { name: 'pink', color: '#FF8FB8' },
  { name: 'orchid', color: '#E29BF0' },
  { name: 'grey violet', color: '#8F87A0' },
  { name: 'paper', color: '#D9D3E2' },
]

const INK = '#121016'
const PAPER = '#F3EFE7'

export function isHex(color: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(color)
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio between two #RRGGBB colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** Readable text colour on a label fill: ink, or paper for dark custom colours. */
export function textOn(fill: string): string {
  if (!isHex(fill)) return INK
  return contrast(fill, INK) >= contrast(fill, PAPER) ? INK : PAPER
}

/** "#CDF56A" -> "205 245 106", for CSS variables. Falls back to the default accent. */
export function rgbChannels(hex: string): string {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex)
  return m ? m.slice(1).map((x) => parseInt(x, 16)).join(' ') : '205 245 106'
}
