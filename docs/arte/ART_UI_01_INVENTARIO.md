# ART.UI.01 · Inventario de recursos gráficos

> **Nota MNT.01 (2026-12-08):** los packs externos «Stone Crypt», «Pixel Worlds» y «Forest» (`public/iso/crypt`, `public/iso/props`, `public/iso/forest`) citados en este documento histórico se han retirado del repositorio. Ver `docs/MNT_01/01_RECURSOS_EXTERNOS.md`.

Inventario de la revisión `6ce405f`. Incluye **910 imágenes raster de ejecución**, un vídeo y **18 proyectos Pixelorama**. Las medidas son dimensiones nativas del archivo, no dimensiones de un fotograma ni tamaños de pantalla. El listado permite localizar las fuentes antes de producir variantes. La inspección por familia y las capturas representativas se documentan en la [auditoría](ART_UI_01_AUDITORIA.md). Las medidas objetivo de piezas nuevas están en el [catálogo](ART_UI_01_CATALOGO.md).

## Familias y decisión preliminar

| Ruta | Recursos | Uso de la biblioteca |
| --- | ---: | --- |
| `public/bg/` | 15 JPG | Fondos de portada, salas y Refugio. Conservar originales. Revisar recorte, zoom, escalado y capas de luz. |
| `public/heroes/` | 16 JPG | Ocho ilustraciones 1920×1080 y ocho retratos. Conservar por clase y revisar crop y retícula por encuadre. |
| `public/npc/` | 31 PNG y 7 JPG | Láminas, figuras y retratos. Conservar. Revisar anclajes, transparencias, recortes y fotogramas por NPC. |
| `public/icons/` excepto runas 2.0 | 273 PNG | Iconos de objetos, mapa, estados y habilidades. Priorizar reutilización por id y comparar cada icono a tamaño final. |
| `public/icons/runes2/` | 90 PNG 128×128 | Las 90 ilustraciones aprobadas del catálogo. Conservar correspondencia por id, encuadre y silueta. |
| `public/items/` | 8 PNG 96×96 | Ilustraciones legadas por tipo de objeto. Conservar para pantallas y guardados que los usan. |
| `public/tiles/` | 2 PNG | Suelo legado y columna. Conservar para las vistas que los usan. |
| `public/iso/crypt/`, `forest/`, `ash/`, `props/` | 56, 43, 9 y 25 PNG | Terreno y accesorios. Conservar; validar escalones, anclajes, oclusión y prioridades de capa. |
| `public/iso/fx/`, `units/` | 64 y 249 PNG | VFX, sprites y animaciones. Conservar atlas, etiquetas y datos de corte existentes. Validar en cada bioma y clase antes de aprobar cobertura completa. |
| `public/ui/` | 12 PNG | UI.01 y UI.02. Máster reutilizable de recompensas, piedra, marcos, botones, ornamento y evolución. |
| `src/ui/assets/hud/` | 10 PNG | Kit del HUD. Reutilizar marcos, estados de botón y remates que encajen con la retícula maestra. |
| `public/video/` | 1 MP4 | Introducción existente. Revisar su control de salto, fundido y encuadre. |
| `docs/arte/UI.01/`, `UI.02/`, `D.03.1.A/` | 9, 3 y 6 PXO | Fuentes editables de la interfaz y del Bárbaro. Conservar fuentes y rutas de exportación. |

**Recursos que se dibujan en ejecución.** El tablero y sus superposiciones viven en `src/render/board.ts` y los módulos de FX y animación de `src/render/`. Los fondos, luces y partículas se combinan en `src/render/menubg.ts`. El mapa SVG se genera en `src/ui/panels.ts`. `src/ui/scenes.ts` dibuja accesorios y escenas procedurales. Las reglas de composición compartidas están en `src/ui/style.css`, `combatHud.css` y `runes2.css`. Los emojis se sustituyen parcialmente con el mapa de `src/ui/gameicons.ts`. La carga tipográfica de `index.html` trae Pixelify Sans e Inter de un servicio externo. `public/iso/forest/index.json` indexa el arte del Bosque. Los registros de sprites y FX definen cortes y dimensiones de fotograma donde corresponda.

## Archivo por archivo

Rutas relativas a la raíz. Se omiten las capturas históricas, las comparativas documentales y el audio. El registro incluye el vídeo y las fuentes artísticas editables.

### `public/bg/` · 15

| Archivo | Ancho × alto |
| --- | ---: |
| `altar.jpg` | 1376 × 768 |
| `archivo.jpg` | 1920 × 1072 |
| `asentamiento.jpg` | 1376 × 768 |
| `descanso.jpg` | 1376 × 768 |
| `forja.jpg` | 1376 × 768 |
| `forja_abismo.jpg` | 1376 × 768 |
| `inicio.jpg` | 1376 × 768 |
| `mercader.jpg` | 1600 × 893 |
| `puerta.jpg` | 1920 × 1072 |
| `puesto.jpg` | 1920 × 1072 |
| `sala.jpg` | 1376 × 768 |
| `salon.jpg` | 1376 × 768 |
| `santuario.jpg` | 1376 × 768 |
| `taberna.jpg` | 1920 × 1072 |
| `zona1.jpg` | 1376 × 768 |

### `public/heroes/` · 16

| Archivo | Ancho × alto |
| --- | ---: |
| `acechador.jpg` | 1920 × 1080 |
| `acechador_retrato.jpg` | 382 × 509 |
| `arquero.jpg` | 1920 × 1080 |
| `arquero_retrato.jpg` | 600 × 800 |
| `arquitecto.jpg` | 1920 × 1080 |
| `arquitecto_retrato.jpg` | 382 × 509 |
| `barbaro.jpg` | 1920 × 1080 |
| `barbaro_retrato.jpg` | 368 × 491 |
| `carcelero.jpg` | 1920 × 1080 |
| `carcelero_retrato.jpg` | 382 × 509 |
| `esferas.jpg` | 1920 × 1080 |
| `esferas_retrato.jpg` | 600 × 800 |
| `pistolero.jpg` | 1920 × 1080 |
| `pistolero_retrato.jpg` | 382 × 509 |
| `zorro.jpg` | 1920 × 1080 |
| `zorro_retrato.jpg` | 600 × 800 |

### `public/icons/acechador2/` · 9

| Archivo | Ancho × alto |
| --- | ---: |
| `corte.png` | 48 × 48 |
| `errante.png` | 48 × 48 |
| `incision.png` | 48 × 48 |
| `lluvia.png` | 48 × 48 |
| `ocaso.png` | 48 × 48 |
| `paso.png` | 48 × 48 |
| `presencia.png` | 48 × 48 |
| `reflejo.png` | 48 × 48 |
| `sentencia.png` | 48 × 48 |

### `public/icons/` · 141

| Archivo | Ancho × alto |
| --- | ---: |
| `ajustes.png` | 64 × 64 |
| `altar.png` | 64 × 64 |
| `amuleto.png` | 64 × 64 |
| `amuleto_ojo.png` | 64 × 64 |
| `anillo.png` | 64 × 64 |
| `armadura.png` | 64 × 64 |
| `baculo.png` | 64 × 64 |
| `botas.png` | 64 × 64 |
| `botas_cuero.png` | 64 × 64 |
| `brujula.png` | 64 × 64 |
| `c_fuego.png` | 16 × 16 |
| `c_humo.png` | 16 × 16 |
| `c_resu.png` | 16 × 16 |
| `c_vida.png` | 16 × 16 |
| `calavera.png` | 64 × 64 |
| `calavera_cuernos.png` | 64 × 64 |
| `casco.png` | 64 × 64 |
| `cerrar.png` | 64 × 64 |
| `cofre_libro.png` | 64 × 64 |
| `combate.png` | 64 × 64 |
| `corazon.png` | 64 × 64 |
| `corona_espinas.png` | 64 × 64 |
| `cota.png` | 64 × 64 |
| `cristal.png` | 64 × 64 |
| `curacion.png` | 64 × 64 |
| `daga.png` | 64 × 64 |
| `desconocido.png` | 64 × 64 |
| `ecos.png` | 64 × 64 |
| `escofinas.png` | 64 × 64 |
| `escritorio.png` | 64 × 64 |
| `escudo.png` | 64 × 64 |
| `escudo_demonio.png` | 64 × 64 |
| `escudo_runico.png` | 64 × 64 |
| `espada.png` | 64 × 64 |
| `espada_runica.png` | 64 × 64 |
| `espejo.png` | 64 × 64 |
| `espiral.png` | 64 × 64 |
| `estallido.png` | 64 × 64 |
| `estuche.png` | 64 × 64 |
| `farol.png` | 64 × 64 |
| `ficha.png` | 64 × 64 |
| `flecha.png` | 64 × 64 |
| `forja.png` | 64 × 64 |
| `fuego.png` | 64 × 64 |
| `gema.png` | 64 × 64 |
| `grimorio.png` | 64 × 64 |
| `grupo.png` | 64 × 64 |
| `guantes.png` | 64 × 64 |
| `hacha.png` | 64 × 64 |
| `hacha_doble.png` | 64 × 64 |
| `hud_bolsa.png` | 16 × 16 |
| `hud_senal.png` | 16 × 16 |
| `libro.png` | 64 × 64 |
| `libro_abierto.png` | 64 × 64 |
| `libros.png` | 64 × 64 |
| `linterna.png` | 64 × 64 |
| `llave.png` | 64 × 64 |
| `llave_vieja.png` | 64 × 64 |
| `logro.png` | 64 × 64 |
| `mano_espectral.png` | 64 × 64 |
| `mapa.png` | 64 × 64 |
| `mapa_rollo.png` | 64 × 64 |
| `mapa_ruta.png` | 64 × 64 |
| `maza.png` | 64 × 64 |
| `medallon.png` | 64 × 64 |
| `mochila.png` | 64 × 64 |
| `nodo_comerciante.png` | 64 × 64 |
| `nodo_descanso.png` | 64 × 64 |
| `nodo_elite.png` | 64 × 64 |
| `nodo_enemigo.png` | 64 × 64 |
| `nodo_jaula.png` | 64 × 64 |
| `nodo_jefe.png` | 64 × 64 |
| `nodo_lapida.png` | 64 × 64 |
| `nodo_portal.png` | 64 × 64 |
| `nodo_sello.png` | 64 × 64 |
| `nodo_tesoro.png` | 64 × 64 |
| `nudo.png` | 64 × 64 |
| `obelisco.png` | 64 × 64 |
| `ojo.png` | 64 × 64 |
| `orbe.png` | 64 × 64 |
| `oro.png` | 64 × 64 |
| `pergamino.png` | 64 × 64 |
| `pergamino_runa.png` | 64 × 64 |
| `peto.png` | 64 × 64 |
| `piedra_runica.png` | 64 × 64 |
| `pocion.png` | 64 × 64 |
| `pocion_vida.png` | 64 × 64 |
| `registro.png` | 64 × 64 |
| `reloj.png` | 64 × 64 |
| `rodela.png` | 64 × 64 |
| `rollo.png` | 64 × 64 |
| `rollo_sellado.png` | 64 × 64 |
| `rotura.png` | 64 × 64 |
| `ruina.png` | 64 × 64 |
| `runa_azul.png` | 64 × 64 |
| `runa_bronce.png` | 64 × 64 |
| `runa_bronce_rota.png` | 64 × 64 |
| `runa_cian.png` | 64 × 64 |
| `runa_circulo.png` | 64 × 64 |
| `runa_circulo_roto.png` | 64 × 64 |
| `runa_cristal.png` | 64 × 64 |
| `runa_cristal_rota.png` | 64 × 64 |
| `runa_estallido.png` | 64 × 64 |
| `runa_niebla.png` | 64 × 64 |
| `runa_roja.png` | 64 × 64 |
| `runa_turquesa.png` | 64 × 64 |
| `runa_vida.png` | 64 × 64 |
| `runa_vida_rota.png` | 64 × 64 |
| `runa_violeta.png` | 64 × 64 |
| `saco.png` | 64 × 64 |
| `saco_huesos.png` | 64 × 64 |
| `salir.png` | 64 × 64 |
| `sangre.png` | 64 × 64 |
| `santuario.png` | 64 × 64 |
| `sello.png` | 64 × 64 |
| `sextante.png` | 64 × 64 |
| `st_aturdido.png` | 64 × 64 |
| `st_bendicion.png` | 64 × 64 |
| `st_debilitado.png` | 64 × 64 |
| `st_hielo.png` | 64 × 64 |
| `st_maldicion.png` | 64 × 64 |
| `st_marca.png` | 64 × 64 |
| `st_piel_piedra.png` | 64 × 64 |
| `st_potenciado.png` | 64 × 64 |
| `st_protegido.png` | 64 × 64 |
| `st_quemadura.png` | 64 × 64 |
| `st_raices.png` | 64 × 64 |
| `st_regeneracion.png` | 64 × 64 |
| `st_sangrado.png` | 64 × 64 |
| `st_silencio.png` | 64 × 64 |
| `st_veneno.png` | 64 × 64 |
| `st_vulnerable.png` | 64 × 64 |
| `tablilla.png` | 64 × 64 |
| `vacio.png` | 64 × 64 |
| `vara.png` | 64 × 64 |
| `vela.png` | 64 × 64 |
| `velocidad.png` | 64 × 64 |
| `veneno.png` | 64 × 64 |
| `vida.png` | 64 × 64 |
| `vinculo.png` | 64 × 64 |
| `vitrina.png` | 64 × 64 |

### `public/icons/arquero/` · 14

| Archivo | Ancho × alto |
| --- | ---: |
| `a_abanico.png` | 48 × 48 |
| `a_campo.png` | 48 × 48 |
| `a_conmocion.png` | 48 × 48 |
| `a_halcon.png` | 48 × 48 |
| `a_ignea.png` | 48 × 48 |
| `a_letal.png` | 48 × 48 |
| `flecha.png` | 48 × 48 |
| `flecha_hielo.png` | 48 × 48 |
| `ojo_halcon.png` | 48 × 48 |
| `orden.png` | 48 × 48 |
| `perforante.png` | 48 × 48 |
| `red.png` | 48 × 48 |
| `salto_atras.png` | 48 × 48 |
| `tiro_rasante.png` | 48 × 48 |

### `public/icons/arquero2/` · 9

| Archivo | Ancho × alto |
| --- | ---: |
| `anclaje.png` | 48 × 48 |
| `arrastre.png` | 48 × 48 |
| `bifurcada.png` | 48 × 48 |
| `ejecucion.png` | 48 × 48 |
| `horizonte.png` | 48 × 48 |
| `parabolica.png` | 48 × 48 |
| `perforante.png` | 48 × 48 |
| `rebote.png` | 48 × 48 |
| `salto.png` | 48 × 48 |

### `public/icons/arquitecto2/` · 10

| Archivo | Ancho × alto |
| --- | ---: |
| `bastion.png` | 48 × 48 |
| `ciudadela.png` | 48 × 48 |
| `inscripcion.png` | 48 × 48 |
| `lanza.png` | 48 × 48 |
| `prisma.png` | 48 × 48 |
| `pulso.png` | 48 × 48 |
| `recolocar.png` | 48 × 48 |
| `sello.png` | 48 × 48 |
| `sobrecarga.png` | 48 × 48 |
| `transposicion.png` | 48 × 48 |

### `public/icons/barbaro2/` · 14

| Archivo | Ancho × alto |
| --- | ---: |
| `avatar.png` | 48 × 48 |
| `brazos.png` | 48 × 48 |
| `catastrofe.png` | 48 × 48 |
| `corazon.png` | 48 × 48 |
| `desgarrar.png` | 48 × 48 |
| `embestida.png` | 48 × 48 |
| `espinas.png` | 48 × 48 |
| `hemorragia.png` | 48 × 48 |
| `mandibula.png` | 48 × 48 |
| `piernas.png` | 48 × 48 |
| `rugido.png` | 48 × 48 |
| `sacrificio.png` | 48 × 48 |
| `salto.png` | 48 × 48 |
| `torso.png` | 48 × 48 |

### `public/icons/carcelero/` · 19

| Archivo | Ancho × alto |
| --- | ---: |
| `alma.png` | 48 × 48 |
| `atraccion.png` | 48 × 48 |
| `azote.png` | 48 × 48 |
| `caja.png` | 48 × 48 |
| `condena.png` | 48 × 48 |
| `cosecha.png` | 48 × 48 |
| `despellejar.png` | 48 × 48 |
| `explosion.png` | 48 × 48 |
| `farol.png` | 48 × 48 |
| `grilletes.png` | 48 × 48 |
| `guadana.png` | 48 × 48 |
| `huesos.png` | 48 × 48 |
| `linterna.png` | 48 × 48 |
| `sacrificio.png` | 48 × 48 |
| `sentencia.png` | 48 × 48 |
| `siega.png` | 48 × 48 |
| `tormento.png` | 48 × 48 |
| `viaje.png` | 48 × 48 |
| `vinculo.png` | 48 × 48 |

### `public/icons/carcelero2/` · 12

| Archivo | Ancho × alto |
| --- | ---: |
| `atormentada.png` | 48 × 48 |
| `cadena.png` | 48 × 48 |
| `destino.png` | 48 × 48 |
| `guadana.png` | 48 × 48 |
| `juicio.png` | 48 × 48 |
| `liberacion.png` | 48 × 48 |
| `pacto.png` | 48 × 48 |
| `prision.png` | 48 × 48 |
| `protectora.png` | 48 × 48 |
| `redencion.png` | 48 × 48 |
| `siega.png` | 48 × 48 |
| `vital.png` | 48 × 48 |

### `public/icons/pistolero2/` · 12

| Archivo | Ancho × alto |
| --- | ---: |
| `camara.png` | 48 × 48 |
| `disparo.png` | 48 × 48 |
| `fantasma.png` | 48 × 48 |
| `fusion.png` | 48 × 48 |
| `giro.png` | 48 × 48 |
| `inicial.png` | 48 × 48 |
| `paso.png` | 48 × 48 |
| `reaccion.png` | 48 × 48 |
| `recarga.png` | 48 × 48 |
| `ruptura.png` | 48 × 48 |
| `tambor.png` | 96 × 96 |
| `ultima.png` | 48 × 48 |

### `public/icons/runes2/` · 90

| Archivo | Ancho × alto |
| --- | ---: |
| `r2_a_doblepulso.png` | 128 × 128 |
| `r2_a_espacial.png` | 128 × 128 |
| `r2_a_fortaleza.png` | 128 × 128 |
| `r2_a_penetracion.png` | 128 × 128 |
| `r2_a_persistencia.png` | 128 × 128 |
| `r2_a_protectora.png` | 128 × 128 |
| `r2_a_refugio.png` | 128 × 128 |
| `r2_a_resonancia.png` | 128 × 128 |
| `r2_a_volatil.png` | 128 × 128 |
| `r2_b_aberrante.png` | 128 × 128 |
| `r2_b_adaptativa.png` | 128 × 128 |
| `r2_b_arrolladora.png` | 128 × 128 |
| `r2_b_carniceria.png` | 128 × 128 |
| `r2_b_colmillo.png` | 128 × 128 |
| `r2_b_corrupta.png` | 128 × 128 |
| `r2_b_depredador.png` | 128 × 128 |
| `r2_b_devoradora.png` | 128 × 128 |
| `r2_b_tendones.png` | 128 × 128 |
| `r2_balsamo.png` | 128 × 128 |
| `r2_brasa.png` | 128 × 128 |
| `r2_contagio.png` | 128 × 128 |
| `r2_eco.png` | 128 × 128 |
| `r2_expansion.png` | 128 × 128 |
| `r2_fragmentacion.png` | 128 × 128 |
| `r2_k2_compartida.png` | 128 × 128 |
| `r2_k2_exorcismo.png` | 128 × 128 |
| `r2_k2_extendida.png` | 128 × 128 |
| `r2_k2_extensa.png` | 128 × 128 |
| `r2_k2_gemela.png` | 128 × 128 |
| `r2_k2_procesion.png` | 128 × 128 |
| `r2_k2_pura.png` | 128 × 128 |
| `r2_k2_transmutacion.png` | 128 × 128 |
| `r2_k2_voraz.png` | 128 × 128 |
| `r2_metralla.png` | 128 × 128 |
| `r2_p_catalizador.png` | 128 × 128 |
| `r2_p_perforante.png` | 128 × 128 |
| `r2_p_propulsora.png` | 128 × 128 |
| `r2_p_pura.png` | 128 × 128 |
| `r2_p_replica.png` | 128 × 128 |
| `r2_p_reserva.png` | 128 × 128 |
| `r2_p_residual.png` | 128 × 128 |
| `r2_p_tactica.png` | 128 × 128 |
| `r2_p_trifusion.png` | 128 × 128 |
| `r2_penetracion.png` | 128 × 128 |
| `r2_perforacion.png` | 128 × 128 |
| `r2_persecucion.png` | 128 × 128 |
| `r2_persistencia.png` | 128 × 128 |
| `r2_presteza.png` | 128 × 128 |
| `r2_r2_aerodinamica.png` | 128 × 128 |
| `r2_r2_cepo.png` | 128 × 128 |
| `r2_r2_doble.png` | 128 × 128 |
| `r2_r2_fragmentacion.png` | 128 × 128 |
| `r2_r2_inercia.png` | 128 × 128 |
| `r2_r2_infinita.png` | 128 × 128 |
| `r2_r2_preciso.png` | 128 × 128 |
| `r2_r2_prohibida.png` | 128 × 128 |
| `r2_r2_vigilancia.png` | 128 × 128 |
| `r2_reflejo.png` | 128 × 128 |
| `r2_repulsion.png` | 128 × 128 |
| `r2_ruptura.png` | 128 × 128 |
| `r2_s_doble.png` | 128 × 128 |
| `r2_s_espejismo.png` | 128 × 128 |
| `r2_s_filo.png` | 128 × 128 |
| `r2_s_herida.png` | 128 × 128 |
| `r2_s_legion.png` | 128 × 128 |
| `r2_s_noche.png` | 128 × 128 |
| `r2_s_persistencia.png` | 128 × 128 |
| `r2_s_residual.png` | 128 × 128 |
| `r2_s_veloz.png` | 128 × 128 |
| `r2_sacrificio.png` | 128 × 128 |
| `r2_supernova.png` | 128 × 128 |
| `r2_t_aceleracion.png` | 128 × 128 |
| `r2_t_gemela.png` | 128 × 128 |
| `r2_t_gravedad.png` | 128 × 128 |
| `r2_t_orbita.png` | 128 × 128 |
| `r2_t_persistencia.png` | 128 × 128 |
| `r2_t_rebote.png` | 128 × 128 |
| `r2_t_refraccion.png` | 128 × 128 |
| `r2_t_singularidad.png` | 128 × 128 |
| `r2_t_supernova.png` | 128 × 128 |
| `r2_verdugo.png` | 128 × 128 |
| `r2_z2_amplificada.png` | 128 × 128 |
| `r2_z2_brasa.png` | 128 × 128 |
| `r2_z2_espectral.png` | 128 × 128 |
| `r2_z2_estela.png` | 128 × 128 |
| `r2_z2_foco.png` | 128 × 128 |
| `r2_z2_fragmento.png` | 128 × 128 |
| `r2_z2_incendio.png` | 128 × 128 |
| `r2_z2_ligero.png` | 128 × 128 |
| `r2_z2_onda.png` | 128 × 128 |

### `public/icons/tejedora2/` · 9

| Archivo | Ancho × alto |
| --- | ---: |
| `colapso.png` | 48 × 48 |
| `fragmentacion.png` | 48 × 48 |
| `impulso.png` | 48 × 48 |
| `intercambio.png` | 48 × 48 |
| `orbita.png` | 48 × 48 |
| `pulso.png` | 48 × 48 |
| `rebote.png` | 48 × 48 |
| `singularidad.png` | 48 × 48 |
| `supernova.png` | 48 × 48 |

### `public/icons/zorro/` · 15

| Archivo | Ancho × alto |
| --- | ---: |
| `colas.png` | 48 × 48 |
| `drenaje.png` | 48 × 48 |
| `encanto.png` | 48 × 48 |
| `esencia.png` | 48 × 48 |
| `espejismo.png` | 48 × 48 |
| `estallido.png` | 48 × 48 |
| `fuego.png` | 48 × 48 |
| `impulso.png` | 48 × 48 |
| `maldicion.png` | 48 × 48 |
| `orbe.png` | 48 × 48 |
| `resguardo.png` | 48 × 48 |
| `seduccion.png` | 48 × 48 |
| `velo.png` | 48 × 48 |
| `vinculo.png` | 48 × 48 |
| `vortice.png` | 48 × 48 |

### `public/icons/zorro2/` · 9

| Archivo | Ancho × alto |
| --- | ---: |
| `danza.png` | 48 × 48 |
| `eclipse.png` | 48 × 48 |
| `espejo.png` | 48 × 48 |
| `fractura.png` | 48 × 48 |
| `fuego.png` | 48 × 48 |
| `llama.png` | 48 × 48 |
| `maldicion.png` | 48 × 48 |
| `paso.png` | 48 × 48 |
| `transmutacion.png` | 48 × 48 |

### `public/iso/ash/` · 9

| Archivo | Ancho × alto |
| --- | ---: |
| `crack0.png` | 210 × 111 |
| `crack1.png` | 160 × 85 |
| `crack2.png` | 120 × 64 |
| `ground.png` | 256 × 256 |
| `prop_anvil.png` | 92 × 104 |
| `wall00.png` | 300 × 290 |
| `wall01.png` | 240 × 232 |
| `wall10.png` | 300 × 273 |
| `wall11.png` | 240 × 218 |

### `public/iso/crypt/` · 56

| Archivo | Ancho × alto |
| --- | ---: |
| `barrel.png` | 86 × 120 |
| `bone_pile.png` | 92 × 56 |
| `brazier.png` | 60 × 122 |
| `corner_tall.png` | 136 × 210 |
| `crates.png` | 78 × 112 |
| `decal_blood.png` | 144 × 72 |
| `decal_cracks.png` | 144 × 72 |
| `decal_debris.png` | 138 × 68 |
| `decal_moss.png` | 144 × 71 |
| `door_closed_x.png` | 232 × 176 |
| `door_closed_y.png` | 232 × 176 |
| `door_open_x.png` | 232 × 176 |
| `door_open_y.png` | 232 × 176 |
| `floor_broken.png` | 128 × 64 |
| `floor_cracked.png` | 128 × 64 |
| `floor_flag.png` | 128 × 64 |
| `floor_flag_broken_01.png` | 128 × 64 |
| `floor_flag_broken_02.png` | 128 × 64 |
| `floor_flag_broken_03.png` | 128 × 64 |
| `floor_flag_broken_04.png` | 128 × 64 |
| `floor_flag_broken_05.png` | 128 × 64 |
| `floor_flag_broken_06.png` | 128 × 64 |
| `floor_flag_broken_07.png` | 128 × 64 |
| `floor_flag_broken_08.png` | 128 × 64 |
| `floor_flag_broken_09.png` | 128 × 64 |
| `floor_flag_broken_10.png` | 128 × 64 |
| `floor_flag_broken_11.png` | 128 × 64 |
| `floor_flag_broken_12.png` | 128 × 64 |
| `floor_flag_broken_13.png` | 128 × 64 |
| `floor_flag_broken_14.png` | 128 × 64 |
| `floor_flag_moss_01.png` | 128 × 64 |
| `floor_flag_moss_02.png` | 128 × 64 |
| `floor_flag_moss_03.png` | 128 × 64 |
| `floor_flag_moss_04.png` | 128 × 64 |
| `floor_flag_moss_05.png` | 128 × 64 |
| `floor_flag_moss_06.png` | 128 × 64 |
| `floor_flag_moss_07.png` | 128 × 64 |
| `floor_flag_moss_08.png` | 128 × 64 |
| `floor_flag_moss_09.png` | 128 × 64 |
| `floor_flag_moss_10.png` | 128 × 64 |
| `floor_flag_moss_11.png` | 128 × 64 |
| `floor_flag_moss_12.png` | 128 × 64 |
| `floor_flag_moss_13.png` | 128 × 64 |
| `floor_flag_moss_14.png` | 128 × 64 |
| `floor_moss.png` | 128 × 64 |
| `fx_flame.png` | 224 × 48 |
| `rubble.png` | 194 × 104 |
| `sacks.png` | 128 × 113 |
| `spike_trap_up.png` | 116 × 83 |
| `stalagmites.png` | 134 × 150 |
| `table.png` | 168 × 110 |
| `wall_doorway_x.png` | 232 × 234 |
| `wall_doorway_y.png` | 232 × 234 |
| `wall_tall_x.png` | 232 × 234 |
| `wall_tall_y.png` | 232 × 234 |
| `wall_torch.png` | 94 × 175 |

### `public/iso/forest/` · 43

| Archivo | Ancho × alto |
| --- | ---: |
| `b_tree21.png` | 170 × 347 |
| `b_tree22.png` | 170 × 407 |
| `b_tree43.png` | 220 × 201 |
| `b_tree44.png` | 230 × 227 |
| `b_tree45.png` | 210 × 300 |
| `b_tree47.png` | 220 × 304 |
| `b_tree48.png` | 210 × 327 |
| `b_tree49.png` | 220 × 298 |
| `b_tree50.png` | 260 × 243 |
| `b_tree52.png` | 140 × 311 |
| `g_darkgrass12.png` | 300 × 148 |
| `g_darkgrass2.png` | 120 × 65 |
| `g_darkgrass3.png` | 110 × 55 |
| `g_darkgrass4.png` | 120 × 62 |
| `g_darkgrass6.png` | 190 × 102 |
| `g_darkgrass7.png` | 190 × 125 |
| `g_darkgrass8.png` | 220 × 109 |
| `g_densegrass2.png` | 120 × 68 |
| `g_flowerground3.png` | 70 × 30 |
| `g_groundleaves2.png` | 110 × 50 |
| `g_groundleaves4.png` | 170 × 86 |
| `g_moss2.png` | 150 × 74 |
| `g_moss3.png` | 210 × 111 |
| `g_moss4.png` | 260 × 137 |
| `g_mushroom3.png` | 70 × 30 |
| `g_mushroom4.png` | 90 × 48 |
| `ground.png` | 256 × 256 |
| `o_fern3.png` | 96 × 103 |
| `o_log1.png` | 150 × 57 |
| `o_mushroom6.png` | 64 × 78 |
| `o_rock3.png` | 92 × 68 |
| `o_rock5.png` | 100 × 62 |
| `o_rock6.png` | 124 × 105 |
| `o_stump4.png` | 92 × 70 |
| `o_stump5.png` | 104 × 61 |
| `o_stump6.png` | 120 × 83 |
| `o_tallgrass4.png` | 124 × 74 |
| `o_tree10.png` | 90 × 154 |
| `o_tree13.png` | 100 × 184 |
| `o_tree33.png` | 96 × 111 |
| `o_tree35.png` | 98 × 115 |
| `o_tree37.png` | 96 × 123 |
| `o_tree51.png` | 84 × 135 |

### `public/iso/fx/` · 64

| Archivo | Ancho × alto |
| --- | ---: |
| `acechador_double_slash.png` | 768 × 128 |
| `acechador_shadow_burst.png` | 1536 × 192 |
| `acechador_spectral_slash.png` | 768 × 128 |
| `acechador_teleport_arrive.png` | 768 × 128 |
| `acechador_teleport_depart.png` | 768 × 128 |
| `arquero_arrow_projectile.png` | 256 × 64 |
| `arquero_arrow_rain.png` | 1536 × 192 |
| `arquero_fragmentation.png` | 768 × 128 |
| `arquero_kinetic_impact.png` | 768 × 128 |
| `arquero_piercing_arrow.png` | 512 × 64 |
| `arquero_ricochet.png` | 384 × 64 |
| `arquero_trap_idle.png` | 384 × 96 |
| `arquero_trap_trigger.png` | 576 × 96 |
| `arquitecto_burst.png` | 768 × 128 |
| `arquitecto_impact.png` | 320 × 64 |
| `arquitecto_shield.png` | 384 × 96 |
| `barbaro_abyssal_impact.png` | 768 × 128 |
| `barbaro_corrupted_regeneration.png` | 768 × 128 |
| `barbaro_metamorphosis.png` | 1536 × 192 |
| `barbaro_mutated_claw.png` | 768 × 128 |
| `barbaro_mutation_arms.png` | 576 × 96 |
| `barbaro_mutation_heart.png` | 576 × 96 |
| `barbaro_mutation_legs.png` | 576 × 96 |
| `barbaro_mutation_torso.png` | 768 × 128 |
| `barbaro_shockwave.png` | 1152 × 192 |
| `carcelero_exorcism.png` | 1536 × 192 |
| `carcelero_scythe_slash.png` | 768 × 128 |
| `carcelero_soul_capture.png` | 768 × 128 |
| `carcelero_soul_release.png` | 768 × 128 |
| `carcelero_souls.png` | 256 × 192 |
| `carcelero_spectral_chain.png` | 256 × 64 |
| `carcelero_spectral_procession.png` | 1024 × 128 |
| `carcelero_spiritual_condemnation.png` | 768 × 128 |
| `pistolero_fusion_fire_ice.png` | 768 × 128 |
| `pistolero_fusion_fire_lightning.png` | 768 × 128 |
| `pistolero_fusion_ice_lightning.png` | 768 × 128 |
| `pistolero_fusion_pure.png` | 768 × 128 |
| `pistolero_muzzle.png` | 384 × 64 |
| `pistolero_projectiles.png` | 256 × 192 |
| `pistolero_reload.png` | 576 × 96 |
| `tejedora_astral_absorb.png` | 576 × 96 |
| `tejedora_astral_projectile.png` | 256 × 64 |
| `tejedora_orb_collision.png` | 768 × 128 |
| `tejedora_orb_idle.png` | 576 × 96 |
| `tejedora_orb_summon.png` | 576 × 96 |
| `tejedora_singularity.png` | 1024 × 128 |
| `tejedora_supernova.png` | 1536 × 192 |
| `vfx_abyssal_burst.png` | 768 × 128 |
| `vfx_buff.png` | 768 × 128 |
| `vfx_fire_burst.png` | 768 × 128 |
| `vfx_heal.png` | 768 × 128 |
| `vfx_heavy_impact.png` | 768 × 128 |
| `vfx_ice_burst.png` | 768 × 128 |
| `vfx_lightning_hit.png` | 768 × 128 |
| `vfx_physical_slash.png` | 768 × 128 |
| `vfx_poison_burst.png` | 768 × 128 |
| `zorro_illusion_arrive.png` | 768 × 128 |
| `zorro_illusion_depart.png` | 768 × 128 |
| `zorro_nine_paths.png` | 1536 × 192 |
| `zorro_spectral_fire.png` | 768 × 128 |
| `zorro_spirit_flame.png` | 384 × 64 |
| `zorro_spirit_fox.png` | 768 × 96 |
| `zorro_spiritual_inferno.png` | 1536 × 192 |
| `zorro_transmutation.png` | 768 × 128 |

### `public/iso/props/` · 25

| Archivo | Ancho × alto |
| --- | ---: |
| `d01_09.png` | 56 × 156 |
| `d01_11.png` | 108 × 146 |
| `d01_13.png` | 88 × 156 |
| `d01_14.png` | 92 × 134 |
| `d01_15.png` | 96 × 84 |
| `d04_01.png` | 104 × 152 |
| `d04_02.png` | 72 × 112 |
| `d04_08.png` | 68 × 94 |
| `d05_03.png` | 60 × 118 |
| `d05_04.png` | 92 × 178 |
| `d05_05.png` | 88 × 182 |
| `d05_07.png` | 76 × 196 |
| `d05_10.png` | 96 × 90 |
| `d05_13.png` | 68 × 110 |
| `d05_15.png` | 104 × 178 |
| `d06_04.png` | 84 × 124 |
| `d06_07.png` | 104 × 162 |
| `d06_08.png` | 80 × 194 |
| `d06_16.png` | 96 × 168 |
| `d07_05.png` | 96 × 132 |
| `d10_06.png` | 76 × 120 |
| `d10_07.png` | 116 × 224 |
| `d10_09.png` | 116 × 246 |
| `d10_14.png` | 112 × 228 |
| `d11_10.png` | 72 × 154 |

### `public/iso/units/` · 249

| Archivo | Ancho × alto |
| --- | ---: |
| `abominacion_attack.png` | 640 × 160 |
| `abominacion_cast.png` | 640 × 160 |
| `abominacion_death.png` | 640 × 160 |
| `abominacion_hurt.png` | 480 × 160 |
| `abominacion_idle.png` | 480 × 160 |
| `abominacion_walk.png` | 1280 × 160 |
| `acechador_death.png` | 1408 × 208 |
| `acechador_grid.png` | 1408 × 832 |
| `acechador_shadow_idle.png` | 1408 × 208 |
| `acechador_shadow_summon.png` | 2112 × 208 |
| `acechador_walk.png` | 1408 × 208 |
| `acolito_attack.png` | 1280 × 128 |
| `acolito_cast.png` | 1280 × 128 |
| `acolito_death.png` | 896 × 128 |
| `acolito_hurt.png` | 512 × 128 |
| `acolito_idle.png` | 768 × 128 |
| `acolito_walk.png` | 896 × 128 |
| `alfa_attack.png` | 960 × 160 |
| `alfa_cast.png` | 960 × 160 |
| `alfa_death.png` | 960 × 160 |
| `alfa_hurt.png` | 960 × 160 |
| `alfa_idle.png` | 960 × 160 |
| `alfa_shield.png` | 960 × 160 |
| `alfa_walk.png` | 960 × 160 |
| `arana_attack.png` | 768 × 128 |
| `arana_death.png` | 1024 × 128 |
| `arana_hurt.png` | 512 × 128 |
| `arana_idle.png` | 768 × 128 |
| `arana_walk.png` | 768 × 128 |
| `archer_arrow.png` | 40 × 5 |
| `archer_attack.png` | 448 × 64 |
| `archer_cast.png` | 256 × 64 |
| `archer_death.png` | 512 × 64 |
| `archer_hurt.png` | 128 × 64 |
| `archer_idle.png` | 256 × 64 |
| `archer_walk.png` | 512 × 64 |
| `arquitecto_death.png` | 1408 × 208 |
| `arquitecto_grid.png` | 1408 × 832 |
| `arquitecto_walk.png` | 1408 × 208 |
| `barbaro_arms_l1_front_grid.png` | 1408 × 832 |
| `barbaro_avatar_death.png` | 1408 × 208 |
| `barbaro_avatar_grid.png` | 1408 × 832 |
| `barbaro_avatar_walk.png` | 1408 × 208 |
| `barbaro_death.png` | 1408 × 208 |
| `barbaro_grid.png` | 1408 × 832 |
| `barbaro_heart_l1_front_grid.png` | 1408 × 832 |
| `barbaro_legs_l1_front_grid.png` | 1408 × 832 |
| `barbaro_walk.png` | 1408 × 208 |
| `bat_attack.png` | 576 × 72 |
| `bat_death.png` | 360 × 72 |
| `bat_hurt.png` | 288 × 72 |
| `bat_idle.png` | 288 × 72 |
| `bat_walk.png` | 576 × 72 |
| `boneArcher_attack.png` | 768 × 96 |
| `boneArcher_death.png` | 576 × 96 |
| `boneArcher_hurt.png` | 480 × 96 |
| `boneArcher_idle.png` | 576 × 96 |
| `boneArcher_walk.png` | 960 × 96 |
| `brote_death.png` | 384 × 128 |
| `brote_hurt.png` | 256 × 128 |
| `brote_idle.png` | 384 × 128 |
| `calavera_attack.png` | 672 × 96 |
| `calavera_death.png` | 672 × 96 |
| `calavera_hurt.png` | 288 × 96 |
| `calavera_idle.png` | 384 × 96 |
| `calavera_walk.png` | 768 × 96 |
| `carcelero_death.png` | 1408 × 208 |
| `carcelero_grid.png` | 1408 × 832 |
| `carcelero_walk.png` | 1408 × 208 |
| `cazador2_attack.png` | 960 × 192 |
| `cazador2_bite.png` | 960 × 192 |
| `cazador2_cast.png` | 768 × 192 |
| `cazador2_death.png` | 1536 × 192 |
| `cazador2_hurt.png` | 768 × 192 |
| `cazador2_idle.png` | 960 × 192 |
| `cazador2_transform.png` | 1152 × 192 |
| `cazador2_walk.png` | 960 × 192 |
| `cazador_attack.png` | 960 × 160 |
| `cazador_bite.png` | 960 × 160 |
| `cazador_cast.png` | 800 × 160 |
| `cazador_death.png` | 960 × 160 |
| `cazador_hurt.png` | 640 × 160 |
| `cazador_idle.png` | 800 × 160 |
| `cazador_walk.png` | 960 × 160 |
| `centipede_attack.png` | 960 × 1280 |
| `centipede_death.png` | 1280 × 1280 |
| `centipede_hurt.png` | 800 × 1280 |
| `centipede_idle.png` | 1280 × 1280 |
| `centipede_walk.png` | 960 × 1280 |
| `chaman_attack.png` | 1024 × 128 |
| `chaman_cast.png` | 1024 × 128 |
| `chaman_death.png` | 1024 × 128 |
| `chaman_hurt.png` | 640 × 128 |
| `chaman_idle.png` | 1024 × 128 |
| `chaman_walk.png` | 1024 × 128 |
| `demon_attack.png` | 1600 × 1280 |
| `demon_death.png` | 1920 × 1280 |
| `demon_hurt.png` | 640 × 1280 |
| `demon_idle.png` | 1280 × 1280 |
| `demon_walk.png` | 1600 × 1280 |
| `druida_attack.png` | 1152 × 128 |
| `druida_cast.png` | 1280 × 128 |
| `druida_death.png` | 1280 × 128 |
| `druida_hurt.png` | 512 × 128 |
| `druida_idle.png` | 768 × 128 |
| `druida_walk.png` | 896 × 128 |
| `esferas_grid.png` | 1408 × 832 |
| `espectro_attack.png` | 640 × 128 |
| `espectro_cast.png` | 512 × 128 |
| `espectro_death.png` | 512 × 128 |
| `espectro_hurt.png` | 384 × 128 |
| `espectro_idle.png` | 640 × 128 |
| `espectro_walk.png` | 640 × 128 |
| `esqueleto_attack.png` | 640 × 128 |
| `esqueleto_cast.png` | 1152 × 128 |
| `esqueleto_death.png` | 1152 × 128 |
| `esqueleto_hurt.png` | 768 × 128 |
| `esqueleto_idle.png` | 640 × 128 |
| `esqueleto_walk.png` | 1152 × 128 |
| `gargola_attack.png` | 768 × 128 |
| `gargola_cast.png` | 768 × 128 |
| `gargola_death.png` | 768 × 128 |
| `gargola_hurt.png` | 512 × 128 |
| `gargola_idle.png` | 768 × 128 |
| `gargola_walk.png` | 1152 × 128 |
| `hongo_attack.png` | 896 × 128 |
| `hongo_death.png` | 1024 × 128 |
| `hongo_hurt.png` | 512 × 128 |
| `hongo_idle.png` | 640 × 128 |
| `hongo_walk.png` | 896 × 128 |
| `knight_attack.png` | 1280 × 160 |
| `knight_death.png` | 960 × 160 |
| `knight_hurt.png` | 640 × 160 |
| `knight_idle.png` | 480 × 160 |
| `knight_walk.png` | 1280 × 160 |
| `limo_attack.png` | 672 × 96 |
| `limo_death.png` | 768 × 96 |
| `limo_hurt.png` | 288 × 96 |
| `limo_idle.png` | 384 × 96 |
| `limo_walk.png` | 672 × 96 |
| `lobo_attack.png` | 864 × 144 |
| `lobo_cast.png` | 576 × 144 |
| `lobo_death.png` | 864 × 144 |
| `lobo_hurt.png` | 288 × 144 |
| `lobo_idle.png` | 864 × 144 |
| `lobo_walk.png` | 864 × 144 |
| `madre2_attack.png` | 768 × 192 |
| `madre2_cast.png` | 768 × 192 |
| `madre2_death.png` | 768 × 192 |
| `madre2_hurt.png` | 576 × 192 |
| `madre2_idle.png` | 768 × 192 |
| `madre2_transform.png` | 960 × 192 |
| `madre2_walk.png` | 768 × 192 |
| `madre_attack.png` | 768 × 192 |
| `madre_cast.png` | 768 × 192 |
| `madre_death.png` | 960 × 192 |
| `madre_hurt.png` | 576 × 192 |
| `madre_idle.png` | 768 × 192 |
| `madre_walk.png` | 576 × 192 |
| `mummy_attack.png` | 1280 × 160 |
| `mummy_death.png` | 800 × 160 |
| `mummy_hurt.png` | 480 × 160 |
| `mummy_idle.png` | 640 × 160 |
| `mummy_walk.png` | 1440 × 160 |
| `necrofago_attack.png` | 896 × 128 |
| `necrofago_cast.png` | 1152 × 128 |
| `necrofago_death.png` | 1152 × 128 |
| `necrofago_hurt.png` | 640 × 128 |
| `necrofago_idle.png` | 1024 × 128 |
| `necrofago_walk.png` | 512 × 128 |
| `orbe_grid.png` | 1408 × 208 |
| `pantera_attack.png` | 896 × 128 |
| `pantera_cast.png` | 896 × 128 |
| `pantera_death.png` | 768 × 128 |
| `pantera_hurt.png` | 512 × 128 |
| `pantera_idle.png` | 640 × 128 |
| `pantera_walk.png` | 768 × 128 |
| `pilar_death.png` | 256 × 128 |
| `pilar_hurt.png` | 256 × 128 |
| `pilar_idle.png` | 384 × 128 |
| `pistolero_death.png` | 1408 × 208 |
| `pistolero_grid.png` | 1408 × 832 |
| `pistolero_walk.png` | 1408 × 208 |
| `planidera2_attack.png` | 1120 × 224 |
| `planidera2_cast.png` | 896 × 224 |
| `planidera2_death.png` | 896 × 224 |
| `planidera2_hurt.png` | 448 × 224 |
| `planidera2_idle.png` | 1120 × 224 |
| `planidera2_transform.png` | 1120 × 224 |
| `planidera2_walk.png` | 1120 × 224 |
| `planidera_attack.png` | 1120 × 224 |
| `planidera_cast.png` | 896 × 224 |
| `planidera_death.png` | 896 × 224 |
| `planidera_hurt.png` | 448 × 224 |
| `planidera_idle.png` | 1120 × 224 |
| `planidera_walk.png` | 1120 × 224 |
| `prior2_attack.png` | 640 × 160 |
| `prior2_death.png` | 640 × 160 |
| `prior2_hurt.png` | 480 × 160 |
| `prior2_idle.png` | 640 × 160 |
| `prior2_transform.png` | 800 × 160 |
| `prior2_walk.png` | 480 × 160 |
| `prior_attack.png` | 640 × 160 |
| `prior_death.png` | 800 × 160 |
| `prior_hurt.png` | 480 × 160 |
| `prior_idle.png` | 640 × 160 |
| `prior_walk.png` | 480 × 160 |
| `reina_attack.png` | 1600 × 160 |
| `reina_cast.png` | 1600 × 160 |
| `reina_death.png` | 1600 × 160 |
| `reina_idle.png` | 1600 × 160 |
| `reina_poison.png` | 1600 × 160 |
| `reina_walk.png` | 1600 × 160 |
| `semilla_grid.png` | 1408 × 624 |
| `sepulturero_attack.png` | 576 × 96 |
| `sepulturero_cast.png` | 576 × 96 |
| `sepulturero_death.png` | 576 × 96 |
| `sepulturero_hurt.png` | 288 × 96 |
| `sepulturero_idle.png` | 384 × 96 |
| `sepulturero_walk.png` | 672 × 96 |
| `tejedora_death.png` | 1408 × 208 |
| `tejedora_walk.png` | 1408 × 208 |
| `tree_attack.png` | 1584 × 1408 |
| `tree_death.png` | 1584 × 1408 |
| `tree_hurt.png` | 1056 × 1408 |
| `tree_idle.png` | 1584 × 1408 |
| `tree_walk.png` | 1408 × 1408 |
| `weaver_attack.png` | 1590 × 1272 |
| `weaver_death.png` | 1908 × 1272 |
| `weaver_hurt.png` | 1272 × 1272 |
| `weaver_idle.png` | 1908 × 1272 |
| `weaver_walk.png` | 1272 × 1272 |
| `zarzal_attack.png` | 640 × 160 |
| `zarzal_death.png` | 1280 × 160 |
| `zarzal_hurt.png` | 640 × 160 |
| `zarzal_idle.png` | 1280 × 160 |
| `zarzal_walk.png` | 1280 × 160 |
| `zorro_attack.png` | 384 × 128 |
| `zorro_charm.png` | 256 × 128 |
| `zorro_dash.png` | 256 × 128 |
| `zorro_death.png` | 384 × 128 |
| `zorro_essence.png` | 384 × 128 |
| `zorro_foxfire.png` | 384 × 128 |
| `zorro_hurt.png` | 384 × 128 |
| `zorro_idle.png` | 512 × 128 |
| `zorro_illusion.png` | 384 × 128 |
| `zorro_tail.png` | 384 × 128 |
| `zorro_vortex.png` | 256 × 128 |
| `zorro_walk.png` | 512 × 128 |

### `public/items/` · 8

| Archivo | Ancho × alto |
| --- | ---: |
| `amuleto.png` | 96 × 96 |
| `anillo.png` | 96 × 96 |
| `arma.png` | 96 × 96 |
| `botas.png` | 96 × 96 |
| `capa.png` | 96 × 96 |
| `casco.png` | 96 × 96 |
| `guantes.png` | 96 × 96 |
| `peto.png` | 96 × 96 |

### `public/npc/` · 38

| Archivo | Ancho × alto |
| --- | ---: |
| `custodio.png` | 388 × 1000 |
| `custodio_greet.png` | 920 × 248 |
| `custodio_idle.png` | 920 × 248 |
| `custodio_loop.png` | 5520 × 248 |
| `custodio_observe.png` | 920 × 248 |
| `custodio_retrato.jpg` | 640 × 640 |
| `custodio_work.png` | 920 × 248 |
| `darel.png` | 611 × 1000 |
| `darel_idle.png` | 880 × 246 |
| `darel_look.png` | 880 × 246 |
| `darel_retrato.jpg` | 640 × 640 |
| `darel_scope.png` | 880 × 246 |
| `darel_wave.png` | 880 × 246 |
| `irena.png` | 471 × 1000 |
| `irena_retrato.jpg` | 640 × 640 |
| `irena_talk.png` | 800 × 240 |
| `irena_wave.png` | 800 × 240 |
| `irena_wipe.png` | 800 × 240 |
| `kael.png` | 522 × 982 |
| `kael_idle.png` | 964 × 265 |
| `kael_retrato.jpg` | 640 × 640 |
| `kael_talk.png` | 964 × 265 |
| `kael_wave.png` | 964 × 265 |
| `kael_work.png` | 964 × 265 |
| `mercader.png` | 272 × 512 |
| `mercader_idle.png` | 1024 × 572 |
| `mercader_retrato.jpg` | 512 × 512 |
| `odran.png` | 499 × 984 |
| `odran_idle.png` | 644 × 190 |
| `odran_retrato.jpg` | 640 × 640 |
| `odran_talk.png` | 644 × 190 |
| `odran_wave.png` | 644 × 190 |
| `romi.png` | 465 × 1000 |
| `romi_idle.png` | 800 × 236 |
| `romi_read.png` | 800 × 236 |
| `romi_retrato.jpg` | 640 × 640 |
| `romi_wave.png` | 800 × 236 |
| `romi_write.png` | 800 × 236 |

### `public/tiles/` · 2

| Archivo | Ancho × alto |
| --- | ---: |
| `z1_floor.png` | 256 × 256 |
| `z1_pillar.png` | 64 × 112 |

### `public/ui/evoluciones/` · 3

| Archivo | Ancho × alto |
| --- | ---: |
| `r2_cazador.png` | 48 × 48 |
| `r2_geometria.png` | 48 × 48 |
| `r2_horizonte_evo.png` | 48 × 48 |

### `public/ui/recompensas-hechizos/` · 9

| Archivo | Ancho × alto |
| --- | ---: |
| `badge-alcance.png` | 12 × 12 |
| `badge-pa.png` | 12 × 12 |
| `boton-deshabilitado.png` | 21 × 13 |
| `boton-hover.png` | 21 × 13 |
| `boton-normal.png` | 21 × 13 |
| `boton-pulsado.png` | 21 × 13 |
| `marco.png` | 33 × 33 |
| `piedra.png` | 48 × 32 |
| `separador.png` | 21 × 5 |

### `src/ui/assets/hud/` · 10

| Archivo | Ancho × alto |
| --- | ---: |
| `button-disabled.png` | 20 × 20 |
| `button-hover.png` | 20 × 20 |
| `button-primary.png` | 20 × 20 |
| `button-selected.png` | 20 × 20 |
| `button.png` | 20 × 20 |
| `inset.png` | 28 × 28 |
| `ornament.png` | 44 × 44 |
| `panel.png` | 28 × 28 |
| `portrait.png` | 28 × 28 |
| `skill.png` | 28 × 28 |

### Fuentes de Pixelorama y vídeo

- `docs/arte/D.03.1.A/barbaro_arms_l1_front_grid.pxo`
- `docs/arte/D.03.1.A/barbaro_avatar_death.pxo`
- `docs/arte/D.03.1.A/barbaro_avatar_grid.pxo`
- `docs/arte/D.03.1.A/barbaro_avatar_walk.pxo`
- `docs/arte/D.03.1.A/barbaro_heart_l1_front_grid.pxo`
- `docs/arte/D.03.1.A/barbaro_legs_l1_front_grid.pxo`
- `docs/arte/UI.01/badge-alcance.pxo`
- `docs/arte/UI.01/badge-pa.pxo`
- `docs/arte/UI.01/boton-deshabilitado.pxo`
- `docs/arte/UI.01/boton-hover.pxo`
- `docs/arte/UI.01/boton-normal.pxo`
- `docs/arte/UI.01/boton-pulsado.pxo`
- `docs/arte/UI.01/marco.pxo`
- `docs/arte/UI.01/piedra.pxo`
- `docs/arte/UI.01/separador.pxo`
- `docs/arte/UI.02/r2_cazador.pxo`
- `docs/arte/UI.02/r2_geometria.pxo`
- `docs/arte/UI.02/r2_horizonte_evo.pxo`
- `public/video/intro_abismo.mp4`
