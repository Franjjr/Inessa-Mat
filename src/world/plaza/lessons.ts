import type { Game } from './plan'

// First in each list is the introductory class, accessible after the first hint.
const third: Record<Game, string[]> = {
  refugio: ['prob-sumar', 'prob-restar'],
  huerto: ['prob-multiplicar', 'tabla-6', 'tabla-7', 'tabla-8', 'tabla-9'],
  mercado: ['pagar-cambio', 'sumar-precios'],
  reparto: ['prob-dividir', 'div-exacta', 'div-resto'],
  pizza: ['fracciones-mitad-cuarto', 'fracciones-mas-partes'],
  viaje: ['duraciones', 'reloj-5-minutos'],
  torre: ['perimetro'],
  horno: ['unidades-masa-capacidad', 'medir-problemas'],
}
const fourth: Record<Game, string[]> = {
  refugio: ['prob-sumar-restar', 'suma-resta-4d', 'repaso-numeros'],
  huerto: ['prob-multiplicar', 'tablas-repaso'],
  mercado: ['cambio-presupuesto', 'prob-dos-pasos'],
  reparto: ['prob-dividir', 'div-repaso'],
  pizza: ['fracciones-12', 'decimales'],
  viaje: ['duraciones-4'],
  torre: ['area', 'perimetro'],
  horno: ['masa-capacidad-4'],
}
export function lessons(grade: number, game: Game) {
  return (grade === 4 ? fourth : third)[game]
}
