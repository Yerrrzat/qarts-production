# 3D-модели героев

Герой делается из его рисунка `site/orle/a/<герой>.webp` открытой нейросетью TRELLIS (лицензия MIT), потом сжимается с 4–5 МБ до 0,4 МБ.
Имена: `c_` — 7–10 лет, `t_` — 11–14, `y_` — 15–18.

```bash
cd tools/heroes3d && mkdir -p glb png
pip install gradio_client pillow && npm i --no-save @gltf-transform/core @gltf-transform/extensions sharp
python generate.py                                   # glb/<герой>.glb; бесплатно примерно одна модель в сутки
node pack.cjs glb/y_tay.glb ../../site/orle/m/y_tay.bin
```

После этого допишите имя героя в список `HAVE` в `site/orle/js/model3d.js`. Подойдёт и GLB из другого сервиса, если в нём одна сетка с одной текстурой.
