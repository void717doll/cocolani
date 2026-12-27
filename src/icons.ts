function svg(art: string) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64" stroke="#492c27" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none">${art}</svg>`
}

export const icons: Record<string, string> = {
  bag: svg(`
    <path fill="#e59943" d="M22 16C19 0 45 0 42 16h-6q0-12-8 0Z"/>
    <rect x="5" y="30" width="54" height="23" rx="6" fill="#bf6634"/>
    <path fill="#ee9640" d="M12 29Q12 12 32 12t20 17l1 20q0 10-10 10H21q-10 0-10-10Z"/>
    <path fill="#ffbd54" d="M10 26Q9 12 32 12t22 14l-2 6q-20 9-40 0Z"/>
    <path stroke="#fff1a1" d="M17 23q2-5 11-6"/>
    <rect x="19" y="39" width="26" height="15" rx="5" fill="#37c2b2"/>
    <rect x="26" y="29" width="12" height="13" rx="3" fill="#ffe96a"/>
    <path d="M32 34v2"/>
  `),
  map: svg(`
    <path fill="#fff0ad" d="M4 14 23 6l18 7 16-6 4 42-19 8-19-7-20 7Z"/>
    <path fill="#f4c770" stroke-width="2" stroke="#bb7d3f" d="m23 9 17 6 1 39-19-6Z"/>
    <path fill="#55cbaf" stroke="none" d="M7 18 20 12v9q-2 6-8 4l-5 6Zm50 28-11 5q-1-11 10-15Z"/>
    <path stroke-dasharray="3 6" d="M12 44C9 32 19 29 28 36s15 0 17-6"/>
    <path stroke="#d23d35" stroke-width="5" d="m40 20 11 9m-1-11-9 12"/>
  `),
  home: svg(`
    <path fill="#dc8740" d="M11 31h42v26H11Z"/>
    <path stroke="#a8552a" stroke-width="2" d="M17 35v18m30-18v18M22 35v18m20-18v18"/>
    <path fill="#2dbbaa" d="M25 57V43a7 7 0 0 1 14 0v14Z"/>
    <path d="M35 48v1"/>
    <path fill="#ffbd39" d="M3 32Q12 15 32 6q20 9 29 26l-13-2 1 4-12-4-5 4-7-4-13 4 2-5Z"/>
    <path stroke="#ffe893" d="m17 22 12-10m-1 12 4-9"/>
    <path fill="#74cf59" d="M33 9Q42 0 53 8q-7 8-20 1Z"/>
  `),
  coin: svg(`
    <circle cx="32" cy="34" r="26" fill="#df7b26"/>
    <circle cx="32" cy="30" r="26" fill="#ffdb3d"/>
    <circle cx="32" cy="30" r="19" fill="#ffb428" stroke="#ca6926"/>
    <path fill="#fff68b" stroke-width="2.5" stroke="#b5651b" d="m32 15 4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1Z"/>
    <path stroke="#fffac5" d="M12 22q4-10 15-13m19 38 4-4"/>
  `),
  shell: svg(`
    <path fill="#f27569" d="M20 42q-12 21 12 13 24 8 12-13Z"/>
    <path fill="#ffab8f" d="M28 54 6 34Q0 22 12 20q0-10 12-9 8-10 16 0 12-1 12 9 12 2 6 14L36 54Z"/>
    <path stroke="#cd514f" stroke-width="3" d="m14 25 11 19m-1-27 6 27m10-27-6 27m16-19L39 44"/>
    <path stroke="#fff5cf" d="M31 14v11m-14-6 2-2m26 1 2 2"/>
    <circle cx="32" cy="50" r="7" fill="#fff8de"/>
  `),
  shop: svg(`
    <path fill="#ffd276" d="M9 24h46v32H9Z"/>
    <path fill="#2daea7" d="M16 34h13v22H16Zm20 0h13v13H36Z"/>
    <path fill="#f95f46" d="M4 22 13 8h38l9 14q0 13-14 6-7 7-14 0-7 7-14 0Q4 35 4 22Z"/>
    <path fill="#fff2c2" stroke-width="2.5" d="m18 22 5-13h9v13q0 14-14 6Zm28 0L41 9h9l10 13q0 13-14 6Z"/>
    <path d="M5 22h54M6 56h52"/>
  `),
}
