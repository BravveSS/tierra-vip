# Planos coloreados de lotes

Cada plano (`assets/img/lotes/<proyecto>.webp`) tiene al lado un PNG "de etiquetas"
(`<proyecto>-lotes.png`): cada píxel guarda en el canal rojo el número de orden del
lote en `assets/lotes.js` (1 = primer lote de la lista). `lotes.js` lo usa para pintar
encima del plano el estado de cada lote (verde disponible, rojo vendido, azul lofts).

**Para marcar un lote como vendido o cambiar un precio no hace falta tocar nada de
aquí**: basta con editar `assets/lotes.js` y subir su `?v=`.

Solo si cambia la imagen del plano hay que regenerar el PNG (y subir `?v=` en `mapa:`):

```bash
python3 -m http.server 8899 &          # desde la raíz del repo
cd tools/planos
node gen.js nabani.json                # detecta los lotes por sus líneas (Nabani, Aldea Tao)
node gen.js aldea-tao.json
node poly.js azimut.json               # Azimut: polígonos trazados a mano
cp *-lbl.png → ../../assets/img/lotes/<proyecto>-lotes.png
```

`gen.js` necesita un punto (`seeds`) dentro de cada lote, en el mismo orden que la lista
de `lotes.js`. Revisa siempre `<proyecto>-dbg.png`: cada lote debe salir de un color.
`crop.js` amplía una zona con regla de coordenadas para ubicar puntos.

Nota Aldea Tao: el plano numera el último lote como "33" (no hay 32); corresponde al
lote 32 de la lista.
