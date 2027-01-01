# Rama sin referencia

No hay código que decida por ti, así que las reglas se acuerdan antes de escribir la spec. Lo que quede sin acordar lo improvisará el motor.

## Preguntar

Si el juego es un clásico conocido, propón sus reglas habituales con valores concretos y pide correcciones; es más rápido que preguntar desde cero. Si es una idea original, pide primero una frase que lo describa. Usa bloques de 3 o 4 preguntas con una opción recomendada:

1. **Objetivo y final:** ¿cómo se pierde? ¿Hay vidas? ¿Se puede ganar o es infinito?
2. **Controles:** teclas exactas y si usa ratón.
3. **Puntuación:** cuántos puntos da cada acción.
4. **Dificultad:** qué cambia con el tiempo o el nivel, y cuánto.
5. **Elementos:** enemigos, obstáculos y power-ups de la primera versión.
6. **Aspecto:** qué color neón lleva cada elemento. Sin sonido, salvo que lo pidan.

Mantén la primera versión pequeña: el bucle principal completo, sin menús ni modos extra. El resto va en «Fuera de alcance».

## En la spec

Añade una sección `## Reglas del juego` con números: tamaños en el canvas de 800×600, velocidades en px/s, tiempos en segundos, puntos y progresión por nivel. Así se pueden revisar antes de programar y comprobar después.

## Al implementar

1. Construye primero el movimiento y una condición de derrota, y pruébalo en el navegador. Añade después puntos, niveles y extras.
2. Deja los números de la spec como constantes al inicio del motor, para ajustarlos con facilidad.
3. Empieza el motor con `// Juego original de Arcade Vault, sin referencia (specs/NN). Canvas lógico de 800×600.`
4. Tras la verificación, pide al usuario que juegue y diga si la dificultad está bien. Los números escritos sin jugar casi nunca aciertan a la primera. Si cambian, actualiza la spec.

No copies código, sprites ni nombres comerciales de otros juegos. Usa un título propio, como `CAÍDA` o `SERPENTINA`.
