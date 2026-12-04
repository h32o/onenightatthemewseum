// Doit rester le premier import : la langue s'installe avant tout dessin.
import './i18n/install'
import './style.css'
import { createMuseumScene } from './Scenes/Museum'
import { createMusic } from './audio/music'

const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = '<canvas id="renderCanvas" style="width:100%;height:100%;touch-action:none;outline:none;"></canvas>'

const canvas = document.querySelector<HTMLCanvasElement>('#renderCanvas')!
createMusic()
createMuseumScene(canvas)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  if (window.isSecureContext) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    })
  } else {
    console.warn('Cache hors-ligne indisponible hors HTTPS ou localhost.')
  }
}
