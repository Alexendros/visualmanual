const themeButtons = [...document.querySelectorAll('button[data-choice]')]
const root = document.documentElement

for (const button of themeButtons) {
  button.addEventListener('click', () => {
    const choice = button.dataset.choice
    if (choice === 'system') delete root.dataset.theme
    else root.dataset.theme = choice

    for (const candidate of themeButtons) {
      candidate.setAttribute('aria-pressed', String(candidate === button))
    }
  })
}

themeButtons[0].parentElement.hidden = false
