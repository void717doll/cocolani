export function avatar(): string {
  const limbs = `
    <path fill="#ec995f" d="M40 127h15v20q-9 6-22 2-2-6 6-8z"/>
    <path fill="#a75231" d="M31 147q10 3 24-2l1 8q-12 6-27 1-2-4 2-7Z"/>
    <path fill="#ffd354" d="M33 146q5-8 19-2l-4 6q-5-5-15-4Z"/>
    <path fill="#f6a767" d="M30 96q-8 7-10 17c-2 13 13 15 16 5l-1-5 8-9Z"/>
    <path fill="none" stroke="#b45f40" stroke-width="2" d="M30 113q-4 5 1 6"/>
    <path fill="#14aa9a" d="M48 82Q34 81 24 98l15 10 10-13"/>
    <path stroke="#ffe37a" stroke-width="3" d="m29 96 11 7"/>
  `
  const eye = `
    <path fill="none" d="M31 50q6-6 14-3"/>
    <ellipse cx="41" cy="64" rx="8" ry="11" fill="#fff7e5" stroke-width="2"/>
    <ellipse cx="43" cy="64" rx="6.5" ry="10" fill="#34222a" stroke="none"/>
    <circle cx="41" cy="60" r="3" fill="white" stroke="none"/>
    <ellipse cx="31" cy="76" rx="7" ry="3.5" fill="#ef7653" stroke="none"/>
  `
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="160" viewBox="0 0 120 160"
    stroke="#392127" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
    ${limbs}
    <g transform="translate(120 0) scale(-1 1)">${limbs}</g>
    <path fill="#364566" d="M37 113h46l4 20-22 3-5-8-5 8-22-3Z"/>
    <path fill="#1fc9b3" d="M42 85h36l6 34q-24 7-48 0Z"/>
    <path fill="#06857e" stroke="none" d="M43 87h34l5 30-10 2-2-16q-11 4-26-3Z"/>
    <path fill="#fff5c3" stroke="none" d="m40 113 8-4-1 4 7-1-4 5-10 1Zm21-4 7-3-1 4 6-1-4 6-6 1Z"/>
    <path fill="#4a2b2a" d="M21 51Q12 72 7 77l12 1-3 9q14 2 25-6h39q12 7 24 4l-4-7 12-2q-9-11-12-27Z"/>
    <path fill="#ec905a" d="M25 60C6 45 2 77 25 76m70-16c19-15 23 17 0 16"/>
    <path fill="#ffb477" d="M20 53Q18 17 60 17t40 36c0 25-7 40-40 40S20 78 20 53Z"/>
    <path fill="#e88b56" stroke="none" d="M22 59q8-2 12-13l-1 6q20-4 34-18 11 14 31 21V30L60 19 22 37ZM28 79q29 17 63 1-9 12-31 11T28 79Z"/>
    ${eye}
    <g transform="translate(120 0) scale(-1 1)">${eye}</g>
    <path fill="#733432" stroke-width="2.5" d="M51 76q9 3 18 0-2 8-9 8t-9-8Z"/>
    <path fill="#ff9190" stroke="none" d="M55 81q5-3 10 0-5 4-10 0Z"/>
    <path fill="#412a2d" d="M21 65Q9 51 13 38l-8 4q2-15 21-21l-9-5q13-7 30-4L40 4q19 0 29 9 11-9 22-8l-7 9q23 3 29 21l-10-2q8 12-4 31L94 46Q73 40 68 27 57 42 35 45l6-11q-6 10-15 14Z"/>
    <path fill="#764739" stroke="none" d="M16 33q10-10 29-11l-6 5q-14 1-23 6Zm30-12 8-1-4 5-7 1Zm33-2q17 0 22 9l-11-3 2 4Z"/>
  </svg>`
}
