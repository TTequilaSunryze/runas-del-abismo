# VS.02.4 · Sistema Rúnico 2.0

La selección inicial y las recompensas usan la misma pantalla. Cambiar de carta o habilidad solo cambia la previsualización. El anfitrión valida la oferta, la habilidad, la ranura y la sustitución al confirmar. La identificación de la oferta permite descartar una confirmación repetida aunque haya otra recompensa en cola. Los guardados anteriores conservan sus ofertas.

## Reglas del catálogo

- Se conservan las rarezas común, rara y legendaria y las categorías universal, especializada y exclusiva. El campo interno `family` del catálogo representa afinidades como Materia, Vida o Tiempo. La pantalla distingue la afinidad de la categoría.
- Las ofertas iniciales solo admiten runas comunes compatibles. El combate normal usa pesos base de rareza 50/30/20. Las fuentes especiales conservan sus propios pesos, los requisitos mínimos de rareza cuando hay candidatas y las bonificaciones por zona. El 50/30/20 de categorías existente es independiente.
- La oferta puede contener menos de tres runas si el catálogo aplicable se agota. Las recompensas existentes compensan con oro cuando no hay candidatas. Las ofertas guardadas conservan sus IDs.
- La garantía del primer combate y la mejora del segundo ya estaban implementadas. Las evoluciones y el traspaso de runas compatibles al sustituir habilidades conservan sus reglas.
- Cada ID tiene un PNG independiente de 24 × 24 en `public/icons/runes2/`. Los grabados comparten una geometría por tipo de efecto y usan facetas propias de cada rareza.
