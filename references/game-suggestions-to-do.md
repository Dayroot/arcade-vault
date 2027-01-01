# Sugerencias de juegos

Lista mantenida por el agente `game-planner`.

## Pendientes

- [ ] **DUELO PIXEL** (`duelo-pixel`) · VERSUS · esfuerzo bajo · prioridad alta · sugerido 2027-01-01
  - Por qué encaja: estrena VERSUS, la única categoría vacía. El nombre, el texto y la portada `cover-duelo` ya existen de la maqueta inicial, y la pelota y la paleta se parecen a las de Arkanoid.
  - Controles y puntos: ratón o flechas arriba y abajo, contra la CPU. Propuesta: 5 puntos por devolución y 50 × nivel por tanto ganado; sube de nivel cada 3 tantos y termina cuando la CPU marca 5. Ganar 15 tantos da 2250 más las devoluciones, en la escala de Arkanoid (máximo 2080).
  - Riesgos: parecerse demasiado a Arkanoid, y una CPU imbatible o explotable. Mitigación: ángulo según el punto de impacto, pelota que acelera en cada golpe y CPU con velocidad limitada que mejora por nivel. El texto de la maqueta promete dos jugadores locales: hay que quitarlo.
- [ ] **BUSCAMINAS** (`buscaminas`) · PUZZLE · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: PUZZLE solo tiene Tetris. Aporta deducción sin prisa y sería el primer juego que se maneja con clics.
  - Controles y puntos: clic para abrir y clic derecho o tecla F para marcar. Propuesta: tablero de 16×12 con 25 minas y 5 más por nivel; 1 × nivel por casilla segura y 100 × nivel por tablero limpio; termina al pisar la tercera mina. Limpiar 3 tableros da 1562, en la escala de Arkanoid (máximo 2080).
  - Riesgos: casillas que obligan a adivinar, y el menú del clic derecho. Mitigación: 3 vidas, primer clic siempre seguro y bloquear ese menú solo en el canvas. Necesita portada nueva.
- [ ] **DUELO DE CAÑONES** (`duelo-de-canones`) · VERSUS · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: artillería por turnos contra la CPU, con ángulo, potencia, viento y terreno destructible. Es la mecánica más distinta de las actuales.
  - Controles y puntos: flechas para ángulo y potencia, Espacio para disparar. Propuesta: 100 × ronda por rival destruido, más un bono por usar pocos tiros; termina al perder el cañón.
  - Riesgos: ritmo lento para un arcade (pide límite de tiempo por turno), y ajustar la puntería de la CPU.
- [ ] **INVASORES** (`invasores`) · SHOOTER · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: clásico reconocible, y SHOOTER solo tiene Asteroides. El nombre, el texto y la portada `cover-invaders` ya existen de la maqueta inicial.
  - Controles y puntos: flechas izquierda y derecha, Espacio para disparar. Propuesta: 10 a 30 por enemigo según la fila, con 3 vidas y oleadas más rápidas; termina sin vidas o si tocan el suelo.
  - Riesgos: no cubre la categoría vacía. Los sprites deben ser propios, sin copiar los de Space Invaders.
- [ ] **RANARIA** (`ranaria`) · ARCADE · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: cruzar carriles esquivando coches y montando en troncos es una mecánica que no existe en el catálogo. El nombre, el texto y la portada `cover-rana` ya existen de la maqueta inicial.
  - Controles y puntos: flechas para saltar una casilla. Propuesta: 5 por fila nueva, 20 por nenúfar y 100 × nivel al llenar los cinco; termina sin las 3 vidas, que se pierden por atropello, agua o tiempo. Con 12 filas por cruce, 3 niveles dan 1800.
  - Riesgos: ARCADE ya es la categoría con más juegos, y hay que ajustar los carriles para que siempre haya paso. Estética propia, sin copiar los personajes ni el nombre de Frogger.

## Implementados

_Ninguno._

## Descartados

_Ninguno._
