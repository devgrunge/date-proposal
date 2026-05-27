import './style.css'

const hearts = Array.from({ length: 14 }, (_, index) => {
  const x = Math.round((index / 14) * 100 + Math.random() * 6)
  const size = (0.8 + Math.random() * 1.1).toFixed(2)
  const duration = (7 + Math.random() * 7).toFixed(2)
  const delay = (Math.random() * 6).toFixed(2)
  const drift = `${Math.round(Math.random() * 90 - 45)}px`
  return `<span class="heart" style="--x:${x}%;--size:${size};--dur:${duration}s;--delay:${delay}s;--drift:${drift};">❤</span>`
}).join('')

const app = document.querySelector('#app')

const state = {
  date: '',
  time: '',
  meal: '',
  location: ''
}

const stepImages = {
  landing: new URL('./assets/Dog Love GIF.gif', import.meta.url).href,
  stepOne: new URL('./assets/Mr Bean Waiting GIF by MOODMAN.gif', import.meta.url).href,
  stepTwo: new URL('./assets/Street Food Eating GIF.gif', import.meta.url).href,
  stepThree: new URL('./assets/season 4 driven to tears GIF by SpongeBob SquarePants.gif', import.meta.url).href,
  stepFour: new URL('./assets/Funny Moment Trying Not To Laugh GIF.gif', import.meta.url).href
}

const renderImagePlaceholder = (src, alt) => `
  <div class="image-placeholder">
    <img src="${src}" alt="${alt}" class="step-image" />
  </div>
`

let activeNoBtn = null
let activeAnchor = null
let currentX = 0
let currentY = 0
let frameId = 0
let lastMoveAt = 0
let hasEscaped = false

const formatDateTime = (dateValue, timeValue) => {
  if (!dateValue || !timeValue) return 'your selected time'
  const [year, month, day] = dateValue.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date)
  const monthName = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(date)
  return `${weekday}, ${day} ${monthName} ${year} at ${timeValue}`
}

const buildHotmailComposeLink = (recipientEmail) => {
  const details = [
    `Date and time: ${formatDateTime(state.date, state.time)}`,
    `Meal option: ${state.meal || 'Not selected'}`,
    `Pickup location: ${state.location || 'Not provided'}`
  ]
  const to = encodeURIComponent(recipientEmail)
  const subject = encodeURIComponent('Date proposal details')
  const body = encodeURIComponent(`Hey Charline,\n\nHere are our date details:\n${details.join('\n')}\n\nSee you soon!`)
  return `https://outlook.live.com/mail/0/deeplink/compose?to=${to}&subject=${subject}&body=${body}`
}

const getBounds = () => {
  const margin = 18
  if (!activeNoBtn) return { minX: margin, minY: margin, maxX: margin, maxY: margin }
  const minX = margin
  const minY = margin
  const maxX = Math.max(minX, window.innerWidth - activeNoBtn.offsetWidth - margin)
  const maxY = Math.max(minY, window.innerHeight - activeNoBtn.offsetHeight - margin)
  return { minX, minY, maxX, maxY }
}

const clampTarget = (x, y) => {
  const { minX, minY, maxX, maxY } = getBounds()
  return { x: Math.max(minX, Math.min(maxX, x)), y: Math.max(minY, Math.min(maxY, y)) }
}

const setNoPosition = (x, y) => {
  if (!activeNoBtn) return
  const bounded = clampTarget(x, y)
  currentX = bounded.x
  currentY = bounded.y
  activeNoBtn.style.transform = `translate(${bounded.x}px, ${bounded.y}px)`
}

const getNoCenter = () => ({
  x: currentX + activeNoBtn.offsetWidth / 2,
  y: currentY + activeNoBtn.offsetHeight / 2
})

const toViewportPointer = (clientX, clientY) => {
  if (typeof clientX !== 'number' || typeof clientY !== 'number') return null
  return { x: clientX, y: clientY }
}

const animateTo = (targetX, targetY) => {
  cancelAnimationFrame(frameId)
  const startX = currentX
  const startY = currentY
  const start = performance.now()
  const duration = 320
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration)
    const eased = 1 - (1 - t) * (1 - t) * (1 - t)
    setNoPosition(startX + (targetX - startX) * eased, startY + (targetY - startY) * eased)
    if (t < 1) frameId = requestAnimationFrame(step)
  }
  frameId = requestAnimationFrame(step)
}

const placeNoBesideAnchor = () => {
  if (!activeNoBtn) return
  if (!activeAnchor) {
    const fallback = clampTarget(window.innerWidth / 2 - activeNoBtn.offsetWidth / 2, window.innerHeight - 110)
    setNoPosition(fallback.x, fallback.y)
    return
  }

  const anchorRect = activeAnchor.getBoundingClientRect()
  const rightSideX = anchorRect.right + 14
  const leftSideX = anchorRect.left - activeNoBtn.offsetWidth - 14
  const centeredY = anchorRect.top + (anchorRect.height - activeNoBtn.offsetHeight) / 2
  const rightTarget = clampTarget(rightSideX, centeredY)
  const leftTarget = clampTarget(leftSideX, centeredY)
  const rightFits = rightSideX <= getBounds().maxX
  setNoPosition(rightFits ? rightTarget.x : leftTarget.x, rightFits ? rightTarget.y : leftTarget.y)
}

const moveNoButton = (pointerX, pointerY) => {
  if (!activeNoBtn) return
  const now = Date.now()
  if (now - lastMoveAt < 140) return
  lastMoveAt = now
  hasEscaped = true
  const pointer = toViewportPointer(pointerX, pointerY)
  const noWidth = activeNoBtn.offsetWidth
  const noHeight = activeNoBtn.offsetHeight
  let target = clampTarget(Math.random() * window.innerWidth, Math.random() * window.innerHeight)
  if (pointer) {
    const center = getNoCenter()
    const dx = center.x - pointer.x
    const dy = center.y - pointer.y
    const norm = Math.hypot(dx, dy) || 1
    const boost = Math.max(window.innerWidth, window.innerHeight) * 0.23
    target = clampTarget(center.x + (dx / norm) * boost - noWidth / 2, center.y + (dy / norm) * boost - noHeight / 2)
  }
  animateTo(target.x, target.y)
}

const runAwayIfClose = (pointerX, pointerY, xGap, yGap) => {
  if (!activeNoBtn) return
  const pointer = toViewportPointer(pointerX, pointerY)
  if (!pointer) return
  const center = getNoCenter()
  const distanceX = Math.abs(pointer.x - center.x)
  const distanceY = Math.abs(pointer.y - center.y)
  if (distanceX < xGap && distanceY < yGap) moveNoButton(pointerX, pointerY)
}

const attachNoButtonBehavior = (anchorSelector) => {
  cancelAnimationFrame(frameId)
  activeNoBtn = document.querySelector('.runaway-no')
  activeAnchor = anchorSelector ? document.querySelector(anchorSelector) : null
  hasEscaped = false
  lastMoveAt = 0
  if (!activeNoBtn) return

  activeNoBtn.addEventListener('mouseenter', () => moveNoButton())
  activeNoBtn.addEventListener('pointerdown', () => moveNoButton())
  activeNoBtn.addEventListener('touchstart', (event) => moveNoButton(event.touches[0]?.clientX, event.touches[0]?.clientY))
  activeNoBtn.addEventListener('focus', () => moveNoButton())
  requestAnimationFrame(placeNoBesideAnchor)
}

const renderStepFour = () => {
  app.innerHTML = `
    <div class="hearts" aria-hidden="true">${hearts}</div>
    <main class="card step-card">
      ${renderImagePlaceholder(stepImages.stepFour, 'Final step image')}
      <h1>Yay, i knew you would accept, totally by your own free will XD</h1>
      <div class="date-time-fields">
        <input id="charline-email" type="email" placeholder="Charline's email" />
      </div>
      <div class="step-actions step-actions-center">
        <button id="send-email" class="primary-btn" type="button" disabled>Send details by email</button>
      </div>
    </main>
  `

  const emailInput = document.querySelector('#charline-email')
  const sendButton = document.querySelector('#send-email')

  emailInput.addEventListener('input', () => {
    const isValid = emailInput.validity.valid && emailInput.value.trim().length > 0
    sendButton.disabled = !isValid
  })

  sendButton.addEventListener('click', () => {
    const recipient = emailInput.value.trim()
    if (!recipient) return
    window.location.href = buildHotmailComposeLink(recipient)
  })

  activeNoBtn = null
  activeAnchor = null
}

const renderStepThree = () => {
  const selectedDateTime = formatDateTime(state.date, state.time)
  app.innerHTML = `
    <div class="hearts" aria-hidden="true">${hearts}</div>
    <main class="card step-card">
      ${renderImagePlaceholder(stepImages.stepThree, 'Location step image')}
      <h2>Ok, where can i pick you at ${selectedDateTime}?</h2>
      <div class="date-time-fields">
        <input id="location-input" type="text" placeholder="Type your location here" />
      </div>
      <div class="step-actions">
        <button id="step-three-next" class="primary-btn" type="button" disabled>Finish</button>
        <button class="runaway-no" type="button">No, i dont want it anymore...</button>
      </div>
    </main>
  `

  const locationInput = document.querySelector('#location-input')
  const nextButton = document.querySelector('#step-three-next')
  locationInput.addEventListener('input', () => {
    state.location = locationInput.value.trim()
    nextButton.disabled = state.location.length === 0
  })
  nextButton.addEventListener('click', renderStepFour)
  attachNoButtonBehavior('#step-three-next')
}

const renderStepTwo = () => {
  const meals = ['🍝 Italian food', '🍛 Indian', '🍜 Thai', '🥡 Chinese', '🥘 Portuguese', '🤷 I\'ll choose myself']
  app.innerHTML = `
    <div class="hearts" aria-hidden="true">${hearts}</div>
    <main class="card step-card">
      ${renderImagePlaceholder(stepImages.stepTwo, 'Meal step image')}
      <h2>What should we eat?</h2>
      <div class="meal-grid">
        ${meals.map((meal) => `<button class="meal-option" type="button">${meal}</button>`).join('')}
      </div>
      <div class="step-actions">
        <button id="step-two-next" class="primary-btn" type="button" disabled>Continue</button>
        <button class="runaway-no" type="button">No, maybe not anymore...</button>
      </div>
    </main>
  `

  const options = Array.from(document.querySelectorAll('.meal-option'))
  const nextButton = document.querySelector('#step-two-next')

  options.forEach((option) => {
    option.addEventListener('click', () => {
      options.forEach((item) => item.classList.remove('selected'))
      option.classList.add('selected')
      state.meal = option.textContent.trim()
      nextButton.disabled = false
    })
  })

  nextButton.addEventListener('click', renderStepThree)
  attachNoButtonBehavior('#step-two-next')
}

const renderStepOne = () => {
  app.innerHTML = `
    <div class="hearts" aria-hidden="true">${hearts}</div>
    <main class="card step-card">
      ${renderImagePlaceholder(stepImages.stepOne, 'Date and time step image')}
      <h2>In wich time can you make it?</h2>
      <div class="date-time-fields">
        <input id="date-input" type="date" />
        <input id="time-input" type="time" />
      </div>
      <div class="step-actions">
        <button id="step-one-next" class="primary-btn" type="button" disabled>Next</button>
        <button class="runaway-no" type="button">No, i changed my mind...</button>
      </div>
    </main>
  `

  const dateInput = document.querySelector('#date-input')
  const timeInput = document.querySelector('#time-input')
  const nextButton = document.querySelector('#step-one-next')

  const sync = () => {
    state.date = dateInput.value
    state.time = timeInput.value
    nextButton.disabled = !(state.date && state.time)
  }

  dateInput.addEventListener('change', sync)
  timeInput.addEventListener('change', sync)
  nextButton.addEventListener('click', renderStepTwo)
  attachNoButtonBehavior('#step-one-next')
}

const renderLanding = () => {
  app.innerHTML = `
    <div class="hearts" aria-hidden="true">${hearts}</div>
    <main class="card step-card">
      ${renderImagePlaceholder(stepImages.landing, 'Landing image')}
      <h1>Hey Charline, would go on a date with me next friday?</h1>
      <div class="actions">
        <button id="yes-btn" class="primary-btn" type="button">Yes</button>
        <button class="runaway-no" type="button">No</button>
      </div>
    </main>
  `

  document.querySelector('#yes-btn').addEventListener('click', renderStepOne)
  attachNoButtonBehavior('#yes-btn')
}

app.addEventListener('pointermove', (event) => runAwayIfClose(event.clientX, event.clientY, 130, 90))
app.addEventListener('touchmove', (event) => runAwayIfClose(event.touches[0]?.clientX, event.touches[0]?.clientY, 165, 120))
window.addEventListener('resize', () => {
  if (!activeNoBtn) return
  if (!hasEscaped) {
    placeNoBesideAnchor()
    return
  }
  setNoPosition(currentX, currentY)
})

renderLanding()
