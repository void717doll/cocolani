export const colours = ['', '#4bbd48', '#8b2a40', '#e86732', '#edbb40', '#27b6aa', '#4589de', '#9953cb', '#db5197', '#66422e']

export function validColour(value: unknown): value is string {
  return typeof value === 'string' && colours.includes(value)
}
