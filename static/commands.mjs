// Só interpolamos níveis inteiros nos comandos revisados do catálogo.
export function buildSkill(item, level) {
  if (!Number.isInteger(level) || !item?.limits || !item.command ||
      level < item.limits[0] || level > item.limits[1]) {
    throw new RangeError('Nível inválido')
  }
  return item.command + ' ' + level
}

export function initCommands(item, notify) {
  const level = document.getElementById('level')
  if (level) {
    const output = document.getElementById('result')
    const copy = document.getElementById('copyCommand')
    const update = () => {
      try {
        const command = buildSkill(item, level.valueAsNumber)
        output.textContent = command
        copy.dataset.copy = command
        copy.disabled = false
        level.setAttribute('aria-invalid', 'false')
      } catch {
        level.setAttribute('aria-invalid', 'true')
        output.textContent = 'Escolha um número inteiro de ' + item.limits.join(' a ') + '.'
        copy.disabled = true
        copy.dataset.copy = ''
      }
    }
    level.addEventListener('input', update)
    update()
  }
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', async () => {
      const value = button.dataset.copy
      if (!value) return
      try {
        await navigator.clipboard.writeText(value)
        notify('Comando copiado!')
      } catch {
        window.prompt('Selecione o comando e copie', value)
      }
    })
  }
}
