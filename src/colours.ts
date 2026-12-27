export const colours = ['', '#4bbd48', '#8b2a40', '#e86732', '#edbb40', '#27b6aa', '#4589de', '#9953cb', '#db5197', '#66422e']

export function validColour(value: unknown): value is string {
  return typeof value === 'string' && colours.includes(value)
}

export function validFace(look: unknown, face: unknown): face is string {
  return typeof look === 'string' && /^[12][MF]$/.test(look) &&
    typeof face === 'string' && /^[0-7][123]\d[123]\d[123]\d$/.test(face) &&
    !(look === '1F' && face[3] === '3')
}
