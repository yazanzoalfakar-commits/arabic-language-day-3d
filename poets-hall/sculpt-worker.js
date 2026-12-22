// ينحت أجزاء المجسّمات في الخلفية كي لا تتجمد الصفحة
const MODELS = { mutanabbi: './mutanabbi-model.js', imru: './imru-model.js', nuwas: './nuwas-model.js' };
onmessage = async e => {
  const { mod, name, q } = e.data;
  try { const { SHAPES } = await import(MODELS[mod] + self.location.search), o = SHAPES[name](q); postMessage({ name, o }, Object.values(o).map(a => a.buffer)); }
  catch (err){ postMessage({ fail: String(err) }); }
};
postMessage({ ready: true });