import './style.css'
import { createScene } from './scene'


const app = document.querySelector<HTMLDivElement>('#app')!
app.innerHTML = '<canvas id="renderCanvas" style="width:100%;height:100%;touch-action:none;outline:none;"></canvas>'

const canvas = document.querySelector<HTMLCanvasElement>('#renderCanvas')!
createScene(canvas)
