import './style.css'

const hearts = Array.from({ length: 14 }, (_, index) => {
  const x = Math.round((index / 14) * 100 + Math.random() * 6)
  const size = (0.8 + Math.random() * 1.1).toFixed(2)
  const duration = (7 + Math.random() * 7).toFixed(2)
  const delay = (Math.random() * 6).toFixed(2)
  const drift = `${Math.round(Math.random() * 90 - 45)}px`
  return `<span class="heart" style="--x:${x}%;--size:${size};--dur:${duration}s;--delay:${delay}s;--drift:${drift};">❤</span>`
}).join('')

document.querySelector('#app').innerHTML = `
  <div class="hearts" aria-hidden="true">${hearts}</div>
  <main class="card">
    <h1>Hey Charline, would go on a date with me next friday?</h1>
    <div class="actions">
      <button id="yes-btn" type="button">Yes</button>
      <button id="no-btn" type="button">No</button>
    </div>
    <p id="yes-message" aria-live="polite"></p>
  </main>
`

const app = document.querySelector('#app')
const noBtn = document.querySelector('#no-btn')
const yesBtn = document.querySelector('#yes-btn')
const yesMessage = document.querySelector('#yes-message')

let lastJump = 0

const moveNoButton = (pointerX, pointerY) => {
  const appRect = app.getBoundingClientRect()
  const btnRect = noBtn.getBoundingClientRect()
  const margin = 18
  const maxX = Math.max(margin, appRect.width - btnRect.width - margin)
  const maxY = Math.max(margin, appRect.height - btnRect.height - margin)

  let x = Math.random() * (maxX - margin) + margin
  let y = Math.random() * (maxY - margin) + margin

  if (typeof pointerX === 'number' && typeof pointerY === 'number') {
    const centerX = btnRect.left - appRect.left + btnRect.width / 2
    const centerY = btnRect.top - appRect.top + btnRect.height / 2
    const dx = centerX - pointerX
    const dy = centerY - pointerY
    const norm = Math.hypot(dx, dy) || 1
    const boost = Math.max(appRect.width, appRect.height) * 0.2
    x = Math.min(maxX, Math.max(margin, centerX + (dx / norm) * boost - btnRect.width / 2))
    y = Math.min(maxY, Math.max(margin, centerY + (dy / norm) * boost - btnRect.height / 2))
  }

  noBtn.style.left = `${x}px`
  noBtn.style.top = `${y}px`
}

const runAwayIfClose = (pointerX, pointerY, xGap, yGap) => {
  const btnRect = noBtn.getBoundingClientRect()
  const distanceX = Math.abs(pointerX - (btnRect.left + btnRect.width / 2))
  const distanceY = Math.abs(pointerY - (btnRect.top + btnRect.height / 2))
  if (distanceX < xGap && distanceY < yGap) {
    moveNoButton(pointerX, pointerY)
  }
}

noBtn.addEventListener('mouseenter', () => moveNoButton())
noBtn.addEventListener('pointerdown', () => moveNoButton())
noBtn.addEventListener('touchstart', (event) => {
  const touch = event.touches[0]
  moveNoButton(touch?.clientX, touch?.clientY)
})
noBtn.addEventListener('focus', () => moveNoButton())

app.addEventListener('pointermove', (event) => runAwayIfClose(event.clientX, event.clientY, 120, 80))
app.addEventListener('touchmove', (event) => {
  const now = Date.now()
  if (now - lastJump < 120) return
  const touch = event.touches[0]
  if (!touch) return
  runAwayIfClose(touch.clientX, touch.clientY, 160, 110)
  lastJump = now
})

yesBtn.addEventListener('click', () => {
  yesMessage.textContent = 'Yay! I knew it.'
})

moveNoButton()
