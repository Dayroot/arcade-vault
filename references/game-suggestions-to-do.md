# Sugerencias de juegos

Lista mantenida por el agente `game-planner`.

## Pendientes

- [ ] **DUELO PIXEL** (`duelo-pixel`) · VERSUS · esfuerzo bajo · prioridad alta · sugerido 2027-01-01
  - Por qué encaja: estrena VERSUS, la única categoría vacía. El nombre, el texto y la portada `cover-duelo` ya existen de la maqueta inicial, y la pelota y la paleta se parecen a las de Arkanoid.
  - Controles y puntos: ratón o flechas arriba y abajo, contra la CPU. Propuesta: 5 puntos por devolución y 50 × nivel por tanto ganado; sube de nivel cada 3 tantos y termina cuando la CPU marca 5. Ganar 15 tantos da 2250 más las devoluciones, en la escala de Arkanoid (máximo 2080).
  - Riesgos: parecerse demasiado a Arkanoid, y una CPU imbatible o explotable. Mitigación: ángulo según el punto de impacto, pelota que acelera en cada golpe y CPU con velocidad limitada que mejora por nivel. El texto de la maqueta promete dos jugadores locales: hay que quitarlo.
- [ ] **SUMO DE NEÓN** (`sumo-de-neon`) · VERSUS · esfuerzo bajo · prioridad alta · sugerido 2027-01-01
  - Por qué encaja: estrena VERSUS con un duelo de empujones en tiempo real. Dos discos chocan en una plataforma circular y pierde quien cae fuera. La inercia y el impulso como única arma no existen en el catálogo, y basta con dos círculos y un choque elástico.
  - Controles y puntos: flechas o W, A, S, D para moverse y Espacio para embestir, con recarga. Propuesta: 100 × ronda por ronda ganada, sin puntos por empate ni por sobrevivir; la CPU mejora y el círculo se encoge durante cada ronda; termina al perder 3. Ganar 6 rondas da 2100, en la escala de Arkanoid (máximo 2080).
  - Riesgos: una CPU que se tire sola o que se venza siempre esquivando en el borde. Mitigación: que la CPU frene cerca del borde y solo embista con el rival a tiro; el círculo que se encoge evita rondas eternas. Necesita portada nueva.
- [ ] **ALUNIZAJE** (`alunizaje`) · ARCADE · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: posar una nave en una plataforma con gravedad, inercia y combustible limitado. Ningún juego del catálogo premia frenar y medir; la rotación y la propulsión se parecen a las de Asteroides, pero sin disparos.
  - Controles y puntos: flechas izquierda y derecha para rotar, arriba para propulsar. Propuesta: 100 × nivel por alunizaje y hasta 50 más por el combustible sobrante; cada nivel trae más gravedad, menos combustible y una plataforma más estrecha; termina al estrellar la tercera nave. Superar 5 niveles da entre 1500 y 1750, en la escala de Arkanoid (máximo 2080).
  - Riesgos: frustrar en el primer intento, y terrenos sin llegada posible. Mitigación: mostrar velocidad y ángulo en verde cuando son seguros, y generar siempre una plataforma plana con paso libre. Nombre y estética propios, sin copiar los de Lunar Lander. Necesita portada nueva.
- [ ] **FUSIÓN** (`fusion`) · PUZZLE · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: PUZZLE solo tiene Tetris. Aporta planificación por turnos en una cuadrícula de 4×4: cada movimiento desliza todas las fichas y une las iguales. No necesita CPU, niveles ni física.
  - Controles y puntos: flechas o W, A, S, D para deslizar. Propuesta: cada unión suma el número de orden de la ficha creada (4 da 2, 8 da 3, 2048 da 11), no su valor; termina cuando no queda ningún movimiento. Llegar a la ficha 1024 da unos 1500 y a la 2048 unos 3000, cerca de la escala de Arkanoid (máximo 2080).
  - Riesgos: sumar el valor de la ficha, como en el 2048 original, daría unos 20000 puntos y desequilibraría el ranking global; y una partida buena puede ser larga. Mitigación: la puntuación por orden y animaciones cortas que no bloqueen la siguiente tecla. Nombre y estética propios, sin copiar los de 2048. Necesita portada nueva.
- [ ] **ESTELAS** (`estelas`) · VERSUS · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: también estrena VERSUS. Dos motos de luz dejan un muro a su paso y gana quien encierra al rival. La cuadrícula y los giros se parecen a los de Snake.
  - Controles y puntos: flechas o W, A, S, D para girar, contra la CPU. Propuesta: 100 × ronda por ronda ganada, sin puntos por empate ni por sobrevivir; cada ronda es más rápida y termina al perder 3. Ganar 6 rondas da 2100, en la escala de Arkanoid (máximo 2080).
  - Riesgos: parecerse demasiado a Snake, y una CPU que se encierre sola. Mitigación: que la CPU elija el giro con más espacio libre. Nombre y estética propios, sin copiar los de Tron. Necesita portada nueva.
- [ ] **CERCO NEÓN** (`cerco-neon`) · SHOOTER · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: arena cerrada en la que te mueves en una dirección y disparas en otra mientras los enemigos te rodean. Asteroides rota y propulsa con inercia; aquí el reto es abrir hueco entre perseguidores.
  - Controles y puntos: W, A, S, D para moverse, ratón para apuntar y clic mantenido para disparar. Propuesta: 10 × oleada por enemigo, con 10 enemigos en la primera y 2 más en cada una; termina al perder 3 vidas. Limpiar 5 oleadas da 2300, en la escala de Arkanoid (máximo 2080).
  - Riesgos: exige teclado y ratón a la vez, y los enemigos pueden aparecer encima del jugador. Mitigación: avisar en los bordes antes de cada aparición y dar invulnerabilidad breve al perder una vida. Nombre y estética propios, sin copiar los de Robotron: 2084. Necesita portada nueva.
- [ ] **RASCACIELOS** (`rascacielos`) · ARCADE · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: un piso se desliza de lado a lado y hay que soltarlo justo encima del anterior; lo que sobresale se corta. Es puro ritmo con un solo botón, se entiende en segundos y da partidas muy cortas.
  - Controles y puntos: Espacio o clic para soltar. Propuesta: 10 × nivel por piso y el doble si encaja exacto; sube de nivel y de velocidad cada 10 pisos; termina cuando un piso cae fuera de la torre. Llegar a 40 pisos da entre 1000 y 2000, en la escala de Arkanoid (máximo 2080).
  - Riesgos: hacerse repetitivo, y partidas sin fin de un jugador muy preciso. Mitigación: alternar el lado de entrada, recuperar algo de ancho tras varios encajes exactos y subir la velocidad hasta que fallar sea inevitable. Necesita portada nueva.
- [ ] **LLUVIA DE PALABRAS** (`lluvia-de-palabras`) · SHOOTER · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: disparas escribiendo. Cada meteorito lleva una palabra y cada letra correcta es un impacto. Ningún juego del catálogo usa el teclado así, y el motor solo necesita texto, caída y una lista de palabras.
  - Controles y puntos: la primera letra fija el objetivo, el resto lo destruye y Retroceso lo suelta. Propuesta: 10 palabras de unas 5 letras por nivel y 2 × nivel por letra, que se cobran al completar la palabra; termina cuando 3 tocan el suelo. Superar 6 niveles da unos 2100.
  - Riesgos: tildes y ñ según el teclado, y dos palabras con la misma inicial. Mitigación: palabras sin tildes ni ñ, e iniciales distintas en pantalla. La mecánica se aleja del shooter clásico. Necesita portada nueva.
- [ ] **ECO** (`eco`) · PUZZLE · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: estrena la memoria como mecánica. Cuatro paneles de neón se iluminan en una secuencia que crece un paso por ronda y hay que repetirla. Las reglas se entienden al instante y las partidas son cortas.
  - Controles y puntos: flechas, una por panel, o clic. Propuesta: 10 × ronda por secuencia completa, cada vez más rápida; termina al primer fallo o al agotar el tiempo de respuesta. 10 rondas dan 550 y 20 rondas dan 2100, en la escala de Arkanoid (máximo 2080).
  - Riesgos: se puede apuntar la secuencia fuera del juego, y depender solo del color o del sonido deja fuera a parte de los jugadores. Mitigación: ritmo creciente, límite de tiempo por paso y paneles con posición y símbolo propios. No usar el nombre ni el diseño circular de Simon, marca de Hasbro. Necesita portada nueva.
- [ ] **TUBERÍAS** (`tuberias`) · PUZZLE · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: planificar contra el reloj. Colocas tramos de tubo de una cola visible para alargar el recorrido antes de que el fluido te alcance. Ningún juego actual consiste en construir.
  - Controles y puntos: ratón y clic, o flechas y Espacio, para colocar la siguiente pieza en un tablero de 10×7. Propuesta: 10 × nivel por tramo recorrido; el nivel 1 pide 10 tramos y cada uno pide 2 más, con fluido más rápido; termina si el fluido se escapa antes de llegar al mínimo. Cumplir justo el mínimo en 5 niveles da 2300, en la escala de Arkanoid (máximo 2080).
  - Riesgos: una cola con malas piezas puede parecer injusta, y hay que ajustar la velocidad. Mitigación: mostrar las próximas 5 piezas, repartirlas de una bolsa equilibrada y permitir reemplazar tramos aún secos. Nombre y estética propios, sin copiar los de Pipe Mania. Necesita portada nueva.
- [ ] **DUELO DE CAÑONES** (`duelo-de-canones`) · VERSUS · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: artillería por turnos contra la CPU, con ángulo, potencia, viento y terreno destructible. Es la mecánica más distinta de las actuales.
  - Controles y puntos: flechas para ángulo y potencia, Espacio para disparar. Propuesta: 100 × ronda por rival destruido, más un bono por usar pocos tiros; termina al perder el cañón.
  - Riesgos: ritmo lento para un arcade (pide límite de tiempo por turno), y ajustar la puntería de la CPU.
- [ ] **FLOTA OCULTA** (`flota-oculta`) · VERSUS · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: estrena VERSUS con deducción por turnos y reglas que casi todos conocen. Cada bando busca a ciegas los barcos del otro. La CPU es sencilla: dispara al azar y, al acertar, prueba las casillas vecinas.
  - Controles y puntos: ratón, o flechas y Espacio, para elegir casilla. Propuesta: dos tableros de 8×8 con barcos de 4, 3, 3 y 2 colocados al azar; 10 × ronda por acierto y 100 × ronda por hundir la flota; la CPU busca mejor en cada ronda y termina con la primera derrota. Ganar 4 rondas da 2200.
  - Riesgos: la suerte pesa mucho, y se parece a Buscaminas en lo de abrir casillas. Mitigación: CPU al azar puro en la primera ronda y turnos sin esperas. No usar el nombre Battleship, marca de Hasbro. Necesita portada nueva.
- [ ] **BUSCAMINAS** (`buscaminas`) · PUZZLE · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: PUZZLE solo tiene Tetris. Aporta deducción sin prisa y sería el primer juego que se maneja con clics.
  - Controles y puntos: clic para abrir y clic derecho o tecla F para marcar. Propuesta: tablero de 16×12 con 25 minas y 5 más por nivel; 1 × nivel por casilla segura y 100 × nivel por tablero limpio; termina al pisar la tercera mina. Limpiar 3 tableros da 1562, en la escala de Arkanoid (máximo 2080).
  - Riesgos: casillas que obligan a adivinar, y el menú del clic derecho. Mitigación: 3 vidas, primer clic siempre seguro y bloquear ese menú solo en el canvas. Necesita portada nueva.
- [ ] **INVASORES** (`invasores`) · SHOOTER · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: clásico reconocible, y SHOOTER solo tiene Asteroides. El nombre, el texto y la portada `cover-invaders` ya existen de la maqueta inicial.
  - Controles y puntos: flechas izquierda y derecha, Espacio para disparar. Propuesta: 10 a 30 por enemigo según la fila, con 3 vidas y oleadas más rápidas; termina sin vidas o si tocan el suelo.
  - Riesgos: no cubre la categoría vacía. Los sprites deben ser propios, sin copiar los de Space Invaders.
- [ ] **CÚPULA** (`cupula`) · SHOOTER · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: SHOOTER solo tiene Asteroides. Aporta apuntar con el ratón y anticipar: cada clic lanza un interceptor y su explosión derriba los misiles que toca.
  - Controles y puntos: ratón para apuntar y clic para disparar, con munición limitada por oleada. Propuesta: 10 × oleada por misil derribado, con 10 misiles en la primera y 2 más en cada una; termina al perder las 6 ciudades. Derribar todo en 5 oleadas da 2300.
  - Riesgos: no cubre la categoría vacía, solo se juega con ratón y hay que ajustar munición y velocidad. Nombre y estética propios, sin copiar los de Missile Command. Necesita portada nueva.
- [ ] **ESGRIMA** (`esgrima`) · VERSUS · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: aporta un duelo cuerpo a cuerpo de distancia y reflejos, con asaltos de segundos. Atacar, parar y retroceder se contrarrestan entre sí, así que hay que leer al rival.
  - Controles y puntos: flechas izquierda y derecha para avanzar y retroceder, Espacio para la estocada y flecha abajo para parar. Propuesta: cada rival se gana a 3 tocados; 20 × rival por tocado y 50 × rival por combate ganado, sin puntos por tocado doble; termina al perder un combate. Vencer a 6 rivales da 2310.
  - Riesgos: una CPU que lo pare todo o que caiga siempre con el mismo ataque, y animar a los tiradores. Mitigación: CPU con tiempo de reacción limitado que baja por rival, aviso visible antes de cada estocada y siluetas de líneas de neón. Necesita portada nueva.
- [ ] **TRÍADA** (`triada`) · PUZZLE · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: combinación de colores con reacciones en cadena. Intercambias dos gemas vecinas para alinear tres o más, y las que caen pueden encadenar otras. Es un género muy conocido y se juega rápido.
  - Controles y puntos: clic en dos gemas vecinas, o flechas y Espacio, en un tablero de 8×8 con 6 tipos. Propuesta: 10 por gema eliminada × eslabón de la cadena (1, 2, 3…); termina a los 90 segundos. Unas 40 jugadas de tres gemas dan 1200 más las cadenas, en la escala de Arkanoid (máximo 2080).
  - Riesgos: las cadenas por azar pueden inflar la puntuación, y el tablero puede quedarse sin jugadas. Mitigación: limitar el multiplicador a 5, rebarajar si no hay jugadas y distinguir las gemas también por forma. Nombre y gemas propios, sin copiar los de Bejeweled ni Candy Crush. Necesita portada nueva.
- [ ] **TIRO DE FERIA** (`tiro-de-feria`) · SHOOTER · esfuerzo bajo · prioridad media · sugerido 2027-01-01
  - Por qué encaja: galería de puntería pura, sin nave ni vidas. Los blancos cruzan en filas a distinta velocidad y hay que elegir cuáles valen el tiro. Partidas de 90 segundos exactos.
  - Controles y puntos: ratón para apuntar, clic para disparar y R para recargar 6 balas. Propuesta: 60 blancos por partida, 30 de 10 puntos, 20 de 30 y 10 de 60, más 50 por cada 6 aciertos seguidos; termina al agotarse el tiempo. El máximo es 2000.
  - Riesgos: el tope fijo permite empates arriba, solo se juega con ratón y puede cansar pronto. Mitigación: variar el orden y los carriles en cada partida, y romper la racha al fallar. Estética de feria propia, sin copiar los patos de Duck Hunt. Necesita portada nueva.
- [ ] **CUATRO EN LÍNEA** (`cuatro-en-linea`) · VERSUS · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: estrena VERSUS con estrategia por turnos y reglas que casi todos conocen.
  - Controles y puntos: ratón, o flechas y Espacio, para elegir columna en un tablero de 7×6. Propuesta: 100 × ronda por victoria y 50 × ronda por empate; la CPU mira más jugadas por ronda y termina con la primera derrota. Ganar 6 rondas da 2100.
  - Riesgos: repetir siempre la misma secuencia ganadora, y ajustar la dificultad de la CPU. Mitigación: alternar quién empieza y elegir al azar entre jugadas iguales. No usar el nombre Connect Four, marca registrada de Hasbro. Necesita portada nueva.
- [ ] **REVERSI** (`reversi`) · VERSUS · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: estrategia de tablero en la que se encierran fichas rivales para voltearlas, con vuelcos hasta la última jugada. Un tablero de 6×6 deja unas 16 jugadas por bando, adecuado para partidas cortas.
  - Controles y puntos: ratón, o flechas y Espacio, para elegir casilla; las jugadas válidas se iluminan. Propuesta: 100 × ronda por victoria más 5 por ficha de ventaja, y 50 × ronda por empate; la CPU mira más jugadas por ronda y termina con la primera derrota. Ganar 5 rondas con 10 fichas de ventaja da 1750.
  - Riesgos: competir con Cuatro en línea por el mismo público, y ajustar la dificultad. Mitigación: hacer solo uno de los dos al principio, alternar quién empieza y elegir al azar entre jugadas iguales. Usar el nombre genérico Reversi, no Othello, marca registrada. Necesita portada nueva.
- [ ] **ORUGA** (`oruga`) · SHOOTER · esfuerzo medio · prioridad media · sugerido 2027-01-01
  - Por qué encaja: una oruga de segmentos baja zigzagueando entre hongos. Cada impacto la parte en dos y deja un hongo que cambia su ruta, así que tus disparos moldean el campo.
  - Controles y puntos: flechas para moverse en la franja inferior y Espacio para disparar. Propuesta: 12 segmentos por oleada a 10 × oleada cada uno, más 1 por hongo destruido; termina al perder 3 vidas. Limpiar 5 oleadas da 1800 más los hongos.
  - Riesgos: se parece a Invasores, ya pendiente (cañón abajo y enemigos que descienden), por lo que no conviene hacer los dos seguidos. También hay que resolver bien la división de la oruga. Nombre y estética propios, sin copiar los de Centipede. Necesita portada nueva.
- [ ] **GLOTÓN** (`gloton`) · ARCADE · esfuerzo alto · prioridad media · sugerido 2027-01-01
  - Por qué encaja: laberinto con persecución, una mecánica muy reconocible que no existe en el catálogo. El nombre, el texto y la portada `cover-glot` ya existen de la maqueta inicial.
  - Controles y puntos: flechas o W, A, S, D para girar. Propuesta: 2 por punto, con unos 150 por laberinto, y 10, 20, 40 y 80 por los espectros atrapados con cada una de las 4 píldoras; termina sin las 3 vidas. Un laberinto perfecto da unos 900 y dos dan 1800, en la escala de Arkanoid (máximo 2080).
  - Riesgos: es el motor más largo de los cinco, por el laberinto y los cuatro perseguidores, y el más cercano a una marca ajena (Pac-Man, de Bandai Namco). Mitigación: un solo laberinto propio que se acelera por nivel, perseguidores con reglas simples, y personaje y espectros propios. Hay que revisar el texto y la portada, porque el círculo amarillo de la maqueta se parece demasiado al original.
- [ ] **RANARIA** (`ranaria`) · ARCADE · esfuerzo medio · prioridad baja · sugerido 2027-01-01
  - Por qué encaja: cruzar carriles esquivando coches y montando en troncos es una mecánica que no existe en el catálogo. El nombre, el texto y la portada `cover-rana` ya existen de la maqueta inicial.
  - Controles y puntos: flechas para saltar una casilla. Propuesta: 5 por fila nueva, 20 por nenúfar y 100 × nivel al llenar los cinco; termina sin las 3 vidas, que se pierden por atropello, agua o tiempo. Con 12 filas por cruce, 3 niveles dan 1800.
  - Riesgos: ARCADE ya es la categoría con más juegos, y hay que ajustar los carriles para que siempre haya paso. Estética propia, sin copiar los personajes ni el nombre de Frogger.
- [ ] **RUTA NEÓN** (`ruta-neon`) · ARCADE · esfuerzo medio · prioridad baja · sugerido 2027-01-01
  - Por qué encaja: sería el primer juego de conducción. Carretera vista desde arriba que avanza sola: se adelanta tráfico y se recogen bidones para no quedarse sin combustible.
  - Controles y puntos: flechas izquierda y derecha para mover el coche, arriba y abajo para acelerar y frenar. Propuesta: 10 × nivel por coche adelantado; sube de nivel cada 15; chocar resta combustible y la partida termina al agotarlo. Completar 5 niveles da 2250, en la escala de Arkanoid (máximo 2080).
  - Riesgos: tráfico que cierre todos los carriles, y sumar puntos sin arriesgar yendo despacio. Mitigación: dejar siempre un carril libre, y que el combustible baje con el tiempo y no con la velocidad. Comparte coches con Ranaria, aunque aquí se conduce. Necesita portada nueva.
- [ ] **ASCENSO** (`ascenso`) · ARCADE · esfuerzo medio · prioridad baja · sugerido 2027-01-01
  - Por qué encaja: sería el primer juego de plataformas. El personaje rebota solo y hay que guiarlo hacia arriba por plataformas fijas, móviles y frágiles; no requiere diseñar niveles a mano.
  - Controles y puntos: flechas izquierda y derecha o A y D; al salir por un lado se entra por el otro. Propuesta: 5 × nivel por plataforma nueva alcanzada en orden de altura; sube de nivel cada 20; termina al caer por debajo de la pantalla. Completar 5 niveles da 1500, en la escala de Arkanoid (máximo 2080).
  - Riesgos: saltos imposibles por el azar, y perder puntos al saltarse plataformas. Mitigación: limitar la separación al alcance real del salto y contar también las plataformas que se superan de una vez. Nombre y personaje propios, sin copiar los de Doodle Jump. Necesita portada nueva.
- [ ] **ALMACÉN** (`almacen`) · PUZZLE · esfuerzo medio · prioridad baja · sugerido 2027-01-01
  - Por qué encaja: lógica espacial pura. Empujas cajas hasta sus marcas sin poder tirar de ellas, así que el orden de los movimientos lo es todo. Sería el primer juego de niveles diseñados sin reflejos.
  - Controles y puntos: flechas o W, A, S, D para mover y Z para deshacer. Propuesta: 8 niveles de 120 segundos, con 50 × nivel por resolver cada uno y 1 por segundo sobrante; termina al agotar el tiempo de un nivel o al completar el octavo. Resolver los 8 da 1800 más el bono, que suma como mucho 960.
  - Riesgos: diseñar 8 niveles originales y con solución lleva más trabajo que el motor, y al memorizarlos baja la rejugabilidad y se juntan las puntuaciones más altas. Mitigación: comprobar cada nivel resolviéndolo y dejar que el bono de tiempo desempate. Nombre, niveles y estética propios, sin copiar los de Sokoban. Necesita portada nueva.
- [ ] **TANQUES** (`tanques`) · VERSUS · esfuerzo medio · prioridad baja · sugerido 2027-01-01
  - Por qué encaja: duelo en tiempo real visto desde arriba, en un laberinto donde cada bala rebota una vez en los muros. Disparar de rebote y cubrirse es distinto de la artillería por turnos de Duelo de cañones. El giro y el avance se parecen a los de Asteroides.
  - Controles y puntos: flechas para girar y avanzar, Espacio para disparar. Propuesta: 100 × ronda por tanque rival destruido, sin puntos si caen los dos; un laberinto distinto y una CPU más precisa por ronda; termina al perder 3 tanques. Ganar 6 rondas da 2100.
  - Riesgos: es el más costoso de los cinco, porque la CPU debe moverse por el laberinto sin atascarse, y se acerca a SHOOTER. Mitigación: pocos laberintos fijos en cuadrícula, búsqueda de camino simple y límite de tiempo por ronda. Nombre y estética propios, sin copiar Combat ni Battle City. Necesita portada nueva.
- [ ] **TUBO ESTELAR** (`tubo-estelar`) · SHOOTER · esfuerzo alto · prioridad baja · sugerido 2027-01-01
  - Por qué encaja: los enemigos suben desde el fondo de un tubo en falsa perspectiva y tú recorres el borde cambiando de carril. Sería el juego más llamativo del catálogo, con líneas de neón.
  - Controles y puntos: flechas izquierda y derecha para cambiar de carril y Espacio para disparar. Propuesta: 15 enemigos por nivel a 10 × nivel cada uno; termina al perder 3 vidas. Superar 5 niveles da 2250.
  - Riesgos: dibujar la perspectiva y que se lea qué enemigo está cerca; los controles confunden en la parte alta del tubo. Mitigación: empezar con un solo tubo circular de 16 carriles y resaltar el carril activo. Nombre y estética propios, sin copiar los de Tempest. Necesita portada nueva.

## Implementados

_Ninguno._

## Descartados

_Ninguno._
