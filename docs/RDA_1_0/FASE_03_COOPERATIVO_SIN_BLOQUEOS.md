# RDA 1.0.03 · Cooperativo sin bloqueos

Implementación `fb26dff`. Base `a997f6e` de `origin/main` con las animaciones de los 26 personajes. Rama `feature/rda-1-0-03-cooperativo-sin-bloqueos`. Se trabajó en un árbol separado.

## Resultado

Cinco cierres de seis. El criterio 27 pasa a cumplido por las pruebas de ausencias, incluida la intervención manual en Chromium. El criterio 28 y RDA-COOP-613 siguen sin verificar. La preparación verificable pasa de 14 a 15 criterios sobre 35 (42,86 %). Quedan 86 incidencias abiertas, repartidas en 1 P0, 13 P1, 41 P2, 27 P3 y 4 P4.

| Incidencia | Estado | Evidencia |
| --- | --- | --- |
| RDA-COOP-400 | Resuelta | Cambio de presencia, votaciones, protagonista, recibos y ofertas en la matriz |
| RDA-COOP-401 | Resuelta | Antes y después de 60 s, carrera entre decisión y avance, expulsión y envío tardío |
| RDA-COOP-408 | Resuelta | Al aceptar el estado se guarda la referencia del invitado. Recarga en perfil independiente y regreso a una sala de cuatro |
| RDA-COOP-409 | Resuelta para 1.0 | Aviso, pausa, regreso del anfitrión original y recuperación del reloj. Relevo posterior a 1.0 |
| RDA-SAVE-413 | Parcial | Cierre terminal y cobro único. El registro sustituido deja de estar disponible para quien no recibió ese final |
| RDA-COOP-414 | Resuelta dentro de las interfaces actuales | Valor deseado y orden, plazas, rechazos y colisiones detectadas. Sin reserva atómica |

## Reproducción

Se adaptaron los guiones históricos D/coop2 y D/coop3 a [Vitest](../../tests/rda103.test.ts) con sesiones reales, copias independientes de los mensajes, transporte en memoria y reloj simulado. Las [cinco regresiones iniciales](../evidencia/RDA_1_0_03/antes.txt) fallaron sobre la base. La prueba de almacenamiento inicial compartía un almacén de prueba. Las comprobaciones posteriores de navegador aíslan los perfiles.

La espera se calculaba por separado en la sesión, el motor y la vista. Los recibos narrativos seguían exigiendo a todos. El invitado recibía `sync` sin pasar por `afterChange`. El final se excluía del guardado remoto y la clave de cobro incluía el daño final. El anfitrión iniciaba la partida aunque faltase un «Listo».

## Política de sesión

- El anfitrión procesa las intenciones. La versión de la decisión incluye expedición, sala, fase y elección. El envío del invitado lleva un número de orden. Los cambios válidos se reenvían como estado completo. Se conservan las comprobaciones del motor. El tiempo no entra en sus tiradas.
- La presencia usa el margen existente de 8 segundos. Los avisos periódicos se comprueban cada 2 segundos. La salida no borra el héroe, no reduce el grupo y no altera la dificultad. La recuperación de sesión da un margen nuevo. El anfitrión también puede jugar solo en una sala en línea con reloj cooperativo.
- Para un invitado presente se habilita «Continuar sin esperar» a los 60 segundos de **esa decisión**. El botón requiere intervención. Un latido, reenvío o repintado conserva el plazo. La elección, el aporte y la lectura son etapas distintas. La orden anterior caduca con su etapa. «Ir ya», «Seguir sin esperar» para la mera preparación y «Pasar su turno» conservan sus usos. El despliegue mantiene 30 s cuando tiene límite y el turno cooperativo 60 s.
- «Grupo» permite expulsar con confirmación. El ID queda excluido de las esperas y del control durante esa expedición. Se conserva lo ya consolidado. El invitado expulsado no cobra el final posterior. No se expulsa por latencia.
- Si se pierde el anfitrión, el cliente deja de enviar avances, muestra la pausa y permite esperar o volver al menú. Se detecta el corte del transporte o la ausencia de tres latidos de estado de 3 segundos. Al reconectar el mismo anfitrión se reenvía el estado. Una pausa de transporte congela los plazos del anfitrión. Si se recarga su proceso, se conceden plazos nuevos sin descontar el tiempo desconectado.
- No se cambia la autoridad. La comprobación de remitente y expedición evita mezclar salas por accidente. No autentica el transporte ni sustituye RDA-COOP-410. Se comprueba el código ocupado mediante la lectura existente y los anuncios. Dos creadores simultáneos pueden tener que volver al menú. Sin reserva atómica no se garantiza exclusión previa al primer mensaje.

## Elecciones y regreso

Las votaciones mantienen votos válidos y desempate. El protagonista ausente cede la decisión al siguiente participante según el orden del encuentro. Se respeta un aporte ya confirmado. Leer un recibo no repite los efectos. Si nadie elige por un participante y la decisión pertenece exclusivamente a la sala, se cierra con abstención neutra. El motor no simula la lectura del ausente ni compra, paga vida o elige equipo por él. En un descanso omitido no se otorga curación ni mejora. En un intercambio antiguo con precio se omiten precio y compra. Los efectos colectivos aplicables y el reparto normal de combate se conservan.

Se reutilizan las colas de runas y reliquias. El botín anterior sigue disponible. Cuando otra oferta necesita el hueco de habilidades, la anterior se conserva con sus opciones y recupera prioridad fuera de combate. Las opciones que dejaron de ser legales no generan una tirada de sustitución. La pantalla de regreso muestra al héroe, la sala, saldos y decisiones pendientes. Las elecciones personales se hacen en las pantallas donde las permite el motor.

`rda_snap` conserva el solitario sin caducidad. `rda_room` dura 30 minutos y para un invitado solo contiene código, rol, propietario, expedición y fecha, sin estado jugable ni credencial. La clave permanece en el registro privado del anfitrión. Las salas nuevas tienen identidad propia. Las antiguas reciben una identidad compatible al reanudar, basada en código, semilla inicial disponible y anfitrión. Los cobros históricos que aún constan se respetan. Los guardados antiguos sin identificador único tienen menos información para distinguir reutilizaciones.

## Cierre y límite de la nube

Victoria y derrota se cobran por expedición y beneficiario. El abandono definitivo del anfitrión desde el menú cierra sin pago. Salir al menú, recargar y perder conexión no equivalen a abandonar. Un invitado puede olvidar su referencia local sin cerrar la sala ajena.

Se serializan las escrituras por código en el mismo proceso. El final queda pendiente localmente antes del envío y bloquea la reapertura de la copia antigua. Si falla el envío, se conserva la referencia privada para reintentar desde la sesión, el menú o al recargar. Una confirmación limpia solo el cierre correspondiente. Esto depende de que el navegador permita guardar. La cola local no controla una escritura remota ya enviada por otro proceso.

**Reproducción de SAVE-413 pendiente**. En la prueba de dos expediciones se finaliza A y se guarda el ID del invitado. Mientras el anfitrión comparte el final o la lectura devuelve A, se puede recuperar y cobrar una vez. Se inicia B con el mismo código. Si la única lectura devuelve B, el cliente de A la rechaza. La [migración existente](../../supabase/migrations/0001_runs_save_load.sql) usa una fila por código. No hay historial consultable por ID de expedición. Fuera de la ventana local o una vez sustituida la fila no hay garantía de entrega al ausente. No se modificaron tablas, funciones, políticas, autenticación ni credenciales.

## Validación reproducible

| Entorno | Alcance | Resultado |
| --- | --- | --- |
| Memoria · semilla 496 | EVC.001, EVC.020 y EVC.030 × elegir y continuar × 2, 3 y 4 jugadores × desconectado o inactivo | 36 casos |
| Memoria · semilla 496 | Reliquia, runa, hechizo de Catacumbas, botín, otra recompensa, tienda, descanso y mapa × 6 configuraciones | 48 casos |
| Memoria · semilla 496 | Despliegue y turno en las mismas 6 configuraciones | 6 casos |
| Memoria y persistencia simulada | Otras regresiones, incluidos dos ausentes, solo anfitrión, pérdida, desorden, duplicación, reintento de final y copia antigua | 22 casos |
| Chromium local | Perfiles separados y transporte de prueba. Espera, avance manual, reconexión, pausa y sala llena. Guarda el solitario sin reloj | 10 capturas, dos tamaños |
| Suite completa | `npm test` | 1.525 correctas, 2 omitidas preexistentes y 0 fallos |
| Compilación | `npm run build` | TypeScript y Vite correctos |

Las pruebas preparan estados concretos, incluidas ofertas sintéticas y victorias o derrotas inducidas. No son expediciones completas en redes reales. El [guion del navegador](../evidencia/RDA_1_0_03/navegador.cjs) se ejecuta con Node y Playwright desde la raíz. Usa perfiles Chromium independientes, un puente de mensajes, reloj adelantado y dos plazas adicionales simuladas para el caso del quinto. Bloquea las peticiones externas. No se usaron cuentas, datos personales ni salas reales. El despliegue público se verifica por separado de la validación del cooperativo.

| Vista | 1280 × 720 | 1920 × 1080 |
| --- | --- | --- |
| Espera | [Ver](../evidencia/RDA_1_0_03/espera-1280.jpg) | [Ver](../evidencia/RDA_1_0_03/espera-1920.jpg) |
| Control del anfitrión | [Ver](../evidencia/RDA_1_0_03/control-1280.jpg) | [Ver](../evidencia/RDA_1_0_03/control-1920.jpg) |
| Reconexión | [Ver](../evidencia/RDA_1_0_03/reconexion-1280.jpg) | [Ver](../evidencia/RDA_1_0_03/reconexion-1920.jpg) |
| Pausa | [Ver](../evidencia/RDA_1_0_03/pausa-1280.jpg) | [Ver](../evidencia/RDA_1_0_03/pausa-1920.jpg) |
| Sala llena | [Ver](../evidencia/RDA_1_0_03/llena-1280.jpg) | [Ver](../evidencia/RDA_1_0_03/llena-1920.jpg) |

La fase 1.0.04 puede comenzar cuando se solicite. La entrega posterior de finales reemplazados requiere una decisión específica de persistencia.
