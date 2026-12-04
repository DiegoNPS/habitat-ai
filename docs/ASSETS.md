# Procedencia de recursos

Las propiedades son ficticias. Las fotografías son interiores referenciales de Unsplash y no corresponden a direcciones o departamentos ofertados.

Licencia verificada el 3 de diciembre de 2026: https://unsplash.com/license . Permite descarga y uso comercial/no comercial; no se revenden imágenes ni se replica un banco de fotografías. No se usan recursos Unsplash+.

| Archivo | Fuente |
|---|---|
| interior-1.jpg | https://images.unsplash.com/photo-1600210492486-724fe5c67fb0 |
| interior-2.jpg | https://images.unsplash.com/photo-1600566752355-35792bedcfea |
| interior-3.jpg | https://images.unsplash.com/photo-1600607687920-4e2a09cf159d |
| interior-4.jpg | https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde |

Modelo GLB: geometría original generada para Habitat AI; no es un escaneo ni representa una vivienda real. Plano y escenas comparten definición de espacios. Su código y origen se documentan en el generador.

MapLibre es el motor; el mapa base utiliza tiles OpenStreetMap con atribución visible y sin descarga masiva, precarga ni modo offline. https://operations.osmfoundation.org/policies/tiles/ . Los departamentos están localizados de manera aproximada para la demostración.
# MapLibre worker

El worker servido desde `/vendor/maplibre/` se copia de maplibre-gl 6.20.0 durante `postinstall`, conservando su licencia BSD de tres cláusulas en ese directorio. No se descarga desde un CDN externo. Se regenera al instalar la dependencia fijada; no es código original de Habitat.

