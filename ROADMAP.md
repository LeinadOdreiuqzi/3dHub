# Roadmap — 3DHub

> **3DHub** es una aplicación web instalable (**PWA**) y *local-first* para centralizar el descubrimiento de modelos 3D, organizar proyectos e ideas de impresión, llevar una bitácora técnica de resultados y previsualizar archivos locales `.stl` / `.3mf`.

---

## 1. Visión y principios del producto

- **Propósito:** Eliminar la fragmentación entre portales de modelos (Printables, MakerWorld, Thingiverse, Cults3D, Thangs, etc.), enlaces sueltos, archivos locales y configuraciones de impresión olvidadas.
- **Perfil inicial:** Uso personal / hobby, optimizado para rapidez diaria en escritorio y móvil.
- **Principios de diseño:**
  1. **Menor fricción que los favoritos del navegador:** Crear o capturar una idea debe tomar segundos (pegar URL + `Ctrl+V` de imagen).
  2. **Local-first y sin costo de infraestructura:** Tus proyectos, imágenes y archivos viven localmente en tu dispositivo (`IndexedDB`), con respaldos exportables en cualquier momento.
  3. **Pensado para proyectos reales (multi-pieza):** Un proyecto puede reunir múltiples enlaces de distintas páginas, varios archivos `.stl`/`.3mf` y una lista de hardware extra (tornillos, imanes, insertos).
  4. **Robusto frente a cambios de terceros:** Sin *scraping* frágil ni *iframes* bloqueados; búsqueda federada, parseo inteligente de URLs y captura local.

---

## 2. Flujo de trabajo y arquitectura técnica

```mermaid
flowchart LR
    A["Descubrir (Buscador Multi-Portal)"] --> B["Capturar (URL + Portada Ctrl+V)"]
    B --> C["Organizar (Kanban / Galeria / BOM)"]
    C --> D["Previsualizar (Archivos STL / 3MF)"]
    D --> E["Imprimir y Registrar (Bitacora)"]
    E --> F["Respaldar (Exportar JSON / ZIP)"]
```

### Stack propuesto

| Capa | Tecnología | Motivo |
| :--- | :--- | :--- |
| **UI / App** | `React` + `TypeScript` + `Vite` | Desarrollo rápido, tipado seguro y excelente ecosistema. |
| **Estilos** | `Tailwind CSS` | Interfaz limpia, responsiva y tema oscuro técnico (con modo claro opcional). |
| **PWA / Offline** | `vite-plugin-pwa` | Instalable en PC y móvil; utilizable sin conexión para gestionar tu biblioteca. |
| **Base de datos local** | `IndexedDB` (`Dexie.js`) | Soporta miles de registros, imágenes y archivos binarios `.stl`/`.3mf` sin el límite de 5 MB de `localStorage`. |
| **Visor 3D (Fase 2)** | `Three.js` (`STLLoader` + descompresión `.3mf`) | Renderizado 3D en cliente sin subir modelos a servidores externos. |

### Entidades principales de datos

Diseñadas desde el día 1 para que la Fase 2 y la Fase 3 se acoplen sin migraciones destructivas:

- `Project`: id, título, descripción, estado, prioridad, portada (Blob/URL), etiquetas, materiales, impresora objetivo, fecha de creación/actualización.
- `ProjectLink`: id, `projectId`, URL, plataforma detectada automáticamente, título/nota del enlace.
- `ChecklistItem`: id, `projectId`, texto, tipo (`pieza_3d` | `hardware` | `tarea`), cantidad, completado.
- `PrintLogEntry`: id, `projectId`, fecha, resultado (`exito` | `fallo` | `parcial`), filamento/material, boquilla, altura de capa, relleno, soportes, tiempo estimado/real, notas técnicas.
- `ModelFile` *(Fase 2)*: id, `projectId`, nombre, formato (`stl` | `3mf`), tamaño, `Blob`, dimensiones calculadas (`X × Y × Z mm`).
- `Shortcut`: id, nombre, URL base, URL de búsqueda (con `{query}`), categoría (`repositorio` | `herramienta` | `referencia`), icono/color, activo en buscador unificado, orden.

---

## 3. Hoja de ruta por fases

### Fase 0 — Fundamentos y arquitectura base
**Objetivo:** Dejar lista la estructura del proyecto, el sistema visual y la capa de almacenamiento local.

- [x] Inicializar repositorio con `Vite` + `React` + `TypeScript` + `Tailwind CSS`.
- [x] Configurar `vite-plugin-pwa` (manifiesto, iconos base, caché offline).
- [x] Definir esquema de base de datos en `Dexie.js` (tablas para proyectos, enlaces, checklist, bitácora, atajos y futura tabla de archivos 3D).
- [x] Cargar datos iniciales (*seed*) de portales 3D populares y utilidades de taller.
- [x] Construir layout principal responsivo (barra lateral / navegación móvil, buscador rápido superior y cambio de tema oscuro/claro).

**Entregable:** App arrancando localmente, instalable como PWA y persistiendo datos en `IndexedDB`.

---

### Fase 1 — MVP Core: Hub de Atajos + Gestor Visual de Proyectos
**Objetivo:** Versión 100% utilizable a diario para buscar modelos, guardar ideas, organizarlas por estado y documentar impresiones.

#### Hito 1.1 — Hub de Búsqueda y Atajos Inteligentes
- [x] **Buscador multi-portal:** escribir una consulta una vez y lanzarla en los portales seleccionados (Printables, MakerWorld, Thangs, Thingiverse, Cults3D, Yeggi, MyMiniFactory).
- [x] **Selector rápido de portales** (presets como *"Todos"*, *"Gratis"*, *"Favoritos"* o selección individual).
- [x] **Panel de atajos personalizables:** agregar, editar, reordenar y categorizar sitios web de modelos, calculadoras, guías de calibración o canales de referencia.

#### Hito 1.2 — Tablero Kanban y Vista Galería
- [x] **Vista Kanban** con columnas de flujo:
  `Idea` → `Por preparar` → `En cola` → `Imprimiendo` → `Terminado` *(+ `Pausado / Archivado`)*.
- [x] Cambio de estado mediante *drag & drop* en escritorio y selector rápido en móvil.
- [x] **Vista Galería:** tarjetas visuales con portada, etiquetas, material, prioridad y contador de enlaces/tareas.
- [x] **Búsqueda local y filtros combinables:** por texto, estado, material (`PLA`, `PETG`, `TPU`, `ABS/ASA`, `Resina`), prioridad, etiquetas y plataforma de origen.

#### Hito 1.3 — Ficha de Proyecto, Multi-Enlaces y Checklist (BOM)
- [x] **Creación rápida de proyecto:** pegar URL con detección automática de plataforma (icono/color) y título sugerido desde el enlace.
- [x] **Soporte multi-enlace:** asociar varios links de distintas páginas dentro de un mismo proyecto.
- [x] **Portada rápida:** pegar imagen directamente con `Ctrl+V`, arrastrar/subir archivo local o pegar URL de imagen.
- [x] **Checklist de piezas y hardware extra (BOM):** separar piezas a imprimir (ej. *"Base ×2"*) de insumos externos (ej. *"4 tornillos M3×12"*, *"imanes 6×3 mm"*).

#### Hito 1.4 — Bitácora de Impresión y Respaldo
- [x] **Bitácora técnica (Print Log):** registrar cada impresión con resultado (`Éxito` / `Falló`), material/color, boquilla, altura de capa, relleno, soportes, tiempo y notas de aprendizaje.
- [x] **Exportar / Importar respaldo en `.json`:** descarga completa de la biblioteca y atajos, con importación segura (reemplazar o fusionar).

**Criterio de cierre de Fase 1 (MVP):**
- Se puede buscar en múltiples webs desde un solo lugar, crear un proyecto con imagen y links en menos de 15 segundos, moverlo por el tablero, registrar resultados de impresión y exportar/restaurar un backup sin pérdida de datos.

---

### Fase 2 — Gestión de Archivos Locales y Visor 3D Integrado
**Objetivo:** Incorporar archivos `.stl` y `.3mf` directamente en cada proyecto con inspección visual 3D sin abrir el slicer.

#### Hito 2.1 — Biblioteca local de archivos `.stl` / `.3mf`
- [x] Subir archivos mediante *drag & drop* en la ficha del proyecto y almacenarlos en `IndexedDB`.
- [x] Mostrar listado de archivos adjuntos con formato, peso, descarga directa y eliminación.
- [x] Indicador de espacio local utilizado en el navegador y opción de respaldo completo en `.zip` (metadatos + imágenes + modelos).

#### Hito 2.2 — Visor 3D interactivo (`Three.js`)
- [x] Renderizado de archivos `.stl` (binario y ASCII) y `.3mf` en un visor embebido.
- [x] Controles de cámara orbital (rotar, zoom, centrar/resetear vista).
- [x] Opciones visuales: modo sólido, *wireframe*, cuadrícula de referencia de cama de impresión y cambio de color del modelo.
- [x] Cálculo automático de **dimensiones de la pieza** (`X × Y × Z mm`) y volumen aproximado.

#### Hito 2.3 — Integración Visor ↔ Proyecto
- [x] **Captura automática de portada:** botón para tomar una instantánea del modelo 3D y asignarla como miniatura del proyecto.
- [ ] *(Mejora progresiva en Chrome/Edge escritorio)* Soporte opcional de `File System Access API` para vincular una carpeta local de modelos sin duplicar archivos en el navegador.

**Criterio de cierre de Fase 2:**
- Arrastras un `.stl` o `.3mf` a un proyecto, lo inspeccionas en 3D con sus medidas en milímetros, generas su portada en 1 clic y puedes descargarlo cuando vayas a laminarlo.

---

### Fase 3 — Herramientas de Taller *(Post-MVP)*
**Objetivo:** Sumar utilidades prácticas que convierten 3DHub en el panel central del taller.

- [x] **Calculadora rápida de costos:** gramos de material, precio por kg, horas de impresión, costo eléctrico estimado y margen opcional.
- [x] **Inventario ligero de filamentos / resinas:** registro de bobinas (material, marca, color, peso inicial/restante) vinculable a la bitácora para descontar consumo.
- [x] **Perfiles de impresoras:** guardar tus impresoras (volumen de cama, boquilla instalada) para verificar visualmente si un modelo entra en la cama en el visor 3D.
- [x] **Resumen y estadísticas personales:** tasa de impresiones exitosas, proyectos completados por mes y materiales más usados.

---

### Fase 4 — Ecosistema y Captura Sin Fricción *(Futuro)*
**Objetivo:** Reducir a 1 clic el paso desde cualquier web de impresión 3D hacia tu biblioteca.

- [x] **Extensión ligera para Chrome / Edge (Web Clipper 3D):** botón en el navegador que captura título, URL, autor e imagen directamente desde la pestaña abierta (evitando bloqueos CORS/anti-bot) y los envía a 3DHub.
- [ ] **Sincronización opcional entre dispositivos:** integración con una carpeta en la nube (Google Drive / archivo sincronizado) o un backend ligero auto-hospedable si en el futuro necesitas acceso multi-dispositivo en tiempo real.

---

## 4. Riesgos técnicos y mitigaciones

| Riesgo | Impacto | Mitigación planificada |
| :--- | :--- | :--- |
| **Bloqueos CORS / anti-bot** en Printables, MakerWorld o Cults3D al intentar leer metadatos desde el navegador. | No poder auto-completar miniatura/título vía `fetch`. | Parseo inteligente de URL + pegado de portada con `Ctrl+V` en Fase 1; captura automática desde `.stl`/`.3mf` en Fase 2; extensión de navegador en Fase 4. |
| **Pérdida de datos** si el usuario borra caché/datos del sitio en el navegador. | Pérdida de biblioteca local. | Recordatorio suave de respaldo + exportación rápida `.json` (Fase 1) y `.zip` (Fase 2), más solicitud de `navigator.storage.persist()`. |
| **Archivos `.stl` muy pesados** (>50–100 MB) afectando memoria o fluidez en móvil. | Cuota de almacenamiento o lentitud al renderizar. | Límite/aviso de tamaño por archivo, carga *lazy* del visor 3D solo al abrirlo y liberación explícita de geometrías/texturas en `Three.js`. |
| **Sobrecarga de funciones en el MVP** retrasando el uso real. | App compleja antes de validar el hábito diario. | Entregar y probar primero la Fase 1 enfocada; sumar visor 3D y herramientas en iteraciones independientes. |

---

## 5. Próximos pasos inmediatos

1. Validar si algún estado del tablero, portal por defecto o prioridad entre **Fase 1** y **Fase 2** debe ajustarse.
2. Iniciar **Fase 0** en este repositorio (`3dHub`) creando la base `Vite + React + TypeScript + Tailwind + Dexie + PWA`.
3. Construir e iterar los hitos de la **Fase 1 (MVP Core)** hasta tener la primera versión lista para usar.
