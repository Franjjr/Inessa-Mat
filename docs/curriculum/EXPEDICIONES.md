# Las islas de Lumi

[Ver los recorridos con perfiles ficticios](../repasitos-islas.html) · [Temario y ajustes por asignatura](TEMARIO_REPASITOS.md)

En Inicio o en el Jardín, pulsa «Las islas de Lumi». Elige uno de los dos caminos del cuento y una de las materias activas. Se puede explorar una sola y volver otro día. Al terminar todos los lugares visibles se descubre el desenlace. Después del tercer viaje vuelve el primero y se puede probar su otra ruta.

En Familia → Ver informe → Correo del bosque se activan los talleres complementarios. Se mantienen los selectores de Asignaturas para las materias que ya los tienen. La cooperación depende del ajuste de jardín compartido de ambos perfiles.

## Ocho cambios que se pueden comprobar

1. **Revisión del contenido.** La comprobación automática toma 20 visitas por tema, con tres tarjetas por visita. Son 37.440 tarjetas de 624 temas. Busca enunciados repetidos en una misma visita, opciones duplicadas, respuestas ausentes y errores en las operaciones sencillas que puede interpretar. Recorre 90 lecturas con cuatro niveles de entrada. En las que usan textos fijos se repite el texto. Se revisó la formulación del valor posicional y se reservó la división de las lecturas mixtas de 4.º para después de la primera visita autónoma. Sigue disponible en su tema propio.
2. **Ayuda tras el error.** En temario y jardín, si la respuesta coincide con otra operación, la app indica cómo se obtiene ese número. Si se eligió otra opción del banco, muestra con qué pista encajaría. En las islas cada paso guarda si necesitó apoyo. Una segunda pista incluye un ejemplo y la tercera permite seguir con una solución guiada.
3. **Lectura.** En Mi temario → Lectura → Leer con ayuda, marcar frases permite volver a una prueba durante las preguntas. En las islas se busca la pista antes de contestar. En Inglés se puede ocultar el mensaje y escuchar las frases numeradas.
4. **Talleres.** El mercado permite formar pilas, la biblioteca ordenar relatos, el aeropuerto situar objetos, el laboratorio cambiar una condición y el museo reconstruir una línea temporal. Se puede rectificar antes de comprobar.
5. **Aventuras.** El mapa borrado, el faro y la fiesta de los pájaros tienen dos rutas cada uno. Cambian el paisaje, el desenlace y algunas preguntas. Los juegos combinan plantillas y variantes. Una visita a las islas no aprueba un tema del curso.
6. **Enseñar y crear.** Lumi propone una explicación equivocada y la niña escoge cómo corregirla. Después puede construir su propio ejemplo, dibujar, escribir o contarlo. El cuaderno conserva las opciones del taller y un recuerdo. El texto se puede descargar en el dispositivo antes de salir. La app descarta el texto y los trazos al salir y no puntúa la expresión libre.
7. **Familia.** En «Mi semana en familia» se ven las propuestas por asignatura, los exámenes de los próximos siete días y el mapa por temas. El informe compara dos periodos de 30 días de práctica. Cuenta por separado las visitas a las islas de los últimos siete días. «Proponer» conserva la elección del adulto para el temario. Cada materia incluye una actividad sin pantalla.
8. **Mundo compartido.** Cada isla gana hasta tres flores. La marca indica una visita terminada en el viaje actual. Con el jardín compartido, si los dos perfiles completan un lugar durante la misma semana desde el lunes, aparece un barco y una propuesta de cuento con los dos recuerdos. No se muestran las respuestas de la otra niña.

## Referencia y alcance

El [Real Decreto 157/2022, artículo 8 y anexo II](https://www.boe.es/buscar/act.php?id=BOE-A-2022-3296) sirve de referencia estatal por ciclos. En esta app, Ciencias e Historia se vinculan a Conocimiento del Medio. Esta es la progresión de las actividades propuestas.

| Área | 1.º y 2.º | 3.º y 4.º | 5.º y 6.º |
| --- | --- | --- | --- |
| Matemáticas | Representar cambios con fichas | Distinguir cambios y grupos iguales | Calcular coste total en dos pasos |
| Lengua | Ordenar acciones y contar un final | Justificar la intención del personaje | Cambiar el punto de vista |
| Inglés | Reconocer objetos y posiciones | Describir dónde se oculta la pista | Seguir y escribir instrucciones |
| Ciencias | Dibujar lo observado | Cambiar una sola condición | Proponer qué refutaría una hipótesis |
| Historia | Antes y después, fotos y objetos | Ordenar documentos y periodos | Fechar acontecimientos y discutir fuentes |

El cuaderno de Matemáticas de 3.º conserva la relación de las páginas 7 a 48 con ejercicios del temario. La prueba comprueba que esos enlaces siguen apuntando a temas existentes. Falta contrastar los libros no disponibles, en particular los de 4.º, y la programación del centro. Las pruebas automáticas no certifican equivalencia curricular ni pueden decidir si cada frase admite otra interpretación razonable.

## Repetir las comprobaciones

- `npm test` incluye la auditoría, pruebas de las cinco materias y simulación de 180 días lectivos en cada curso. Los tres perfiles trabajan sin ayuda, con ayuda en días alternos o siempre con ayuda. Se activan las cinco materias y se registran tres paradas al día, sin exámenes ni prioridades familiares. Los 18 recorridos llegan a todos los temas de su curso. La simulación mide oportunidades de práctica. No predice cuánto aprenderá una niña.
- `npx playwright test tests/e2e/islas.spec.ts tests/e2e/jardin.spec.ts tests/e2e/curso.spec.ts --project=android --project=ipad` revisa los recorridos con dispositivos emulados. La prueba de las islas incluye salir tras un error, volver, guardar dos creaciones y consultar el informe.
- En la prueba familiar conviene observar si puede explicar por qué descartó una frase, si al día siguiente resuelve una variante sin pista y si localiza sola dónde continuar. Un acierto aislado puede ser casual.
