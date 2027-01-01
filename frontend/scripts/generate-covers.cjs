const fs = require('fs')
const path = require('path')

const frontendRoot = path.resolve(__dirname, '..')
const dataFile = path.join(frontendRoot, 'src', 'data', 'mockData.js')
let data = fs.readFileSync(dataFile, 'utf8')

const booksSection = data.slice(
  data.indexOf('export const books = ['),
  data.indexOf('export const categories =')
)
const bookPattern =
  /\{\n\s+id: "([^"]+)",[\s\S]*?title: "([^"]+)",[\s\S]*?category: "([^"]+)",[\s\S]*?year: "([^"]+)",[\s\S]*?cover: \{ from: "([^"]+)", to: "([^"]+)" \}/g

const books = [...booksSection.matchAll(bookPattern)]
if (!books.length) {
  throw new Error('No books found in mockData.js')
}

const coversDirectory = path.join(frontendRoot, 'public', 'covers')
fs.mkdirSync(coversDirectory, { recursive: true })
data = data.replace(/^\s*image: "\/covers\/[^"]+\.svg",\n/gm, '')

function escapeXml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

for (const match of books) {
  const [, id, title, category, year, from, to] = match

  const words = title.split(' ')
  const lines = []
  for (let index = 0; index < words.length; index += 2) {
    lines.push(words.slice(index, index + 2).join(' '))
  }

  const fontSize = lines.length > 2 ? 30 : 38
  const titleTop = 212 - Math.floor(lines.length / 2) * 23
  const titleText = lines
    .map(
      (line, index) =>
        `<tspan x="180" dy="${index === 0 ? 0 : 46}">${escapeXml(line)}</tspan>`
    )
    .join('')

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="480" viewBox="0 0 360 480">
  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
      <stop stop-color="${from}"/>
      <stop offset="1" stop-color="${to}"/>
    </linearGradient>
  </defs>
  <rect width="360" height="480" rx="24" fill="url(#background)"/>
  <circle cx="302" cy="78" r="58" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="2"/>
  <circle cx="302" cy="78" r="42" fill="none" stroke="#fff" stroke-opacity=".10" stroke-width="2"/>
  <path d="M22 0h18v480H22z" fill="#000" opacity=".18"/>
  <rect x="42" y="42" width="276" height="396" rx="12" fill="#fff" fill-opacity=".07" stroke="#fff" stroke-opacity=".18"/>
  <text x="180" y="112" text-anchor="middle" fill="#fff" fill-opacity=".78"
    font-family="Noto Sans Bengali, Arial, sans-serif" font-size="16" font-weight="700">${escapeXml(category)}</text>
  <text x="180" y="${titleTop}" text-anchor="middle" fill="#fff"
    font-family="Noto Sans Bengali, Arial, sans-serif" font-size="${fontSize}" font-weight="700">${titleText}</text>
  <text x="180" y="390" text-anchor="middle" fill="#fff" fill-opacity=".84"
    font-family="Noto Sans Bengali, Arial, sans-serif" font-size="18">${escapeXml(year)}</text>
</svg>`

  fs.writeFileSync(path.join(coversDirectory, `${id}.svg`), svg)

  const blockPattern = new RegExp(
    `(\\{\\n    id: "${id}",[\\s\\S]*?)(    cover: \\{ from: "${from}", to: "${to}" \\},)`
  )
  const imageLine = `    image: "/covers/${id}.svg",`
  const blockMatch = data.match(blockPattern)
  if (blockMatch && !blockMatch[0].includes(imageLine)) {
    data = data.replace(blockPattern, `$1${imageLine}\n$2`)
  }
}

fs.writeFileSync(dataFile, data)
console.log(`Generated ${books.length} book cover images`)
