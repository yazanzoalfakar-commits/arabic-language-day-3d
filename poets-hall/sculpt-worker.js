// ينحت أجزاء المجسّم في الخلفية كي لا تتجمد الصفحة
import { SHAPES } from './mutanabbi-model.js';
onmessage = e => { const o = SHAPES[e.data](); postMessage({ name: e.data, o }, Object.values(o).map(a => a.buffer)); };
postMessage({ ready: true });
