# VoiceStudio: por qué salen errores y artefactos en la narración, y cómo reducirlos

Fecha: 2026-11-26. Basado en el código instalado de VoiceStudio 0.5.8 (motor OmniVoice, GPU RTX 3050 6 GB), en las 425 tomas generadas para STENDEC con Clon MK1 y en dos rondas de pruebas controladas con 6 frases difíciles. El audio se ha **medido** (transcripción Parakeet, acento Whisper, velocidad, huecos, earshot); no se ha escuchado.

## 1. Cómo funciona por dentro

- **Motor:** OmniVoice (k2-fsa). No genera la voz palabra a palabra: parte de un lienzo de audio de **duración fija** y lo va rellenando en varias pasadas (`num_step`), guiado por el texto y por la grabación de referencia. Con pocas pasadas quedan más «huecos» mal rellenados: sílabas comidas, vocales raras o pausas extrañas.
- **La duración la decide una regla, no la voz.** Antes de generar, `RuleDurationEstimator` cuenta los caracteres del texto (todas las letras latinas pesan igual), mide la velocidad de la referencia y calcula cuántos segundos tendrá la frase. A las frases muy cortas les aplica un estiramiento. **El modelo está obligado a llenar exactamente ese tiempo**: si la regla se equivoca, la frase sale acelerada o arrastrada.
- **La referencia lo condiciona todo:** timbre, ritmo y también lo que haya de fondo en la grabación.
- **El CLI `voicestudio speak` usa el perfil «balanced»:** 16 pasadas, cuando la calidad documentada del modelo es 32. Además aplica el efecto «broadcast»: un nivelador que sube hasta 8 dB las partes débiles, con ecualización y limitador. Lo comprobé regenerando una toma por la API con 16 pasadas y «broadcast»: salió idéntica a la de STENDEC.
- **Posprocesado:** recorta silencios por debajo de −50 dBFS y añade fundidos.

## 2. Qué falla y cuánto (STENDEC, 425 tomas)

| Problema | Cuánto | Causa principal |
|---|---|---|
| Tomas que no pasaron la verificación | 148 de 425 (35 %) | — |
| Fallos por texto (palabra comida o cambiada) | 81 | Pocas pasadas, frases cortas, deletreos |
| Fallos por acento inglés | 100 | Clips muy cortos (la medida de idioma no es fiable por debajo de ~1 s) y palabras extranjeras |
| Frases de 1–3 palabras | **80 % de tomas fallidas** | La regla de duración las estira; el modelo improvisa |
| Frases de 4–8 / 9–15 / 16+ palabras | 24 % / 20 % / 15 % | — |
| Frases aceleradas (> +2,5 desviaciones; ~6,5 síl/s frente a 5,1 de mediana) | 10 frases (13, 46, 77, 93, 134, 143, 152, 208, 233, 270) | Regla de duración |
| Frases arrastradas | 8 frases (9, 47, 60, 66, 117, 131, 144, 260), todas cortas | Estiramiento de frases cortas |
| Pausas de > 0,6 s a mitad de frase | 13 frases; varias sin coma (82, 164, 168, 173, 194) | Relleno del lienzo con poca guía |
| Deletreos: se pierde la letra «e» suelta | Casi todas las tomas de la frase 8 («S T N D C») | La «e» sola se funde con la sílaba vecina |
| «Stendec» suelto | Nunca pasó el acento con ninguna de 15 semillas | Palabra inventada y clip de 0,7 s |
| Clics, saturación, palabras cortadas en los bordes | 0 | — |

**La referencia de Clon MK1 está sucia.** Es un tramo de 15 s de un reel con música y efectos, a 24 kHz. earshot oye en ella tintineos de vajilla («Chink, clink» 0,38) y rasgos de música funk (+3,3). El clon aprende también ese fondo y ese ritmo entrecortado de «tips» («Y un año puesta. Las de dentro ya no vuelven a comer.»), que no es el de un documental. Al limpiarla con `voicestudio audio clean` desaparece el tintineo, pero sube la etiqueta «voz sintética» (0,16 → 0,48): el limpiador deja su propia huella.

## 3. Lo que demostraron las pruebas

6 frases difíciles, semillas 21 y 14, por la API local:

| Cambio probado | Resultado |
|---|---|
| 32 o 64 pasadas y sin «broadcast» | Quita la pausa extraña de la frase 82. **No** arregla el deletreo, ni «Stendec», ni la velocidad. Tarda el doble o el cuádruple. |
| Duración fijada por sílabas (5 síl/s) | «La navegación a estima» pasa de 7,1 a 5,0–5,3 síl/s y «Hasta que la montaña…» de 6,7 a 5,0 con una semilla. En la frase 82 apenas cambia. Ayuda, pero no lo resuelve siempre. |
| Deletreo con puntos suspensivos («ese... te... e... ene...») | **Salen las 7 letras** con la semilla 14. Con comas o con puntos no salía ninguna toma completa. |
| «Sténdec» con tilde | Peor: con una semilla, probabilidad de inglés de 0,41. |
| Palabra o frase muy corta sola | Sigue sin poder medirse bien el acento: la solución es no generarla sola. |

## 4. Soluciones propuestas, por orden de impacto

1. **Grabar una referencia nueva y limpia para Clon MK1** (mayor impacto en timbre y artefactos). 15–20 s de tu voz leyendo un texto narrativo tranquilo, tipo documental, en una habitación sin eco, sin música y sin efectos. Sirve el móvil a 30 cm. Así el clon deja de copiar el fondo del reel y su ritmo entrecortado. Solo puedes hacerlo tú. Mientras tanto, se puede probar la referencia limpiada con `audio clean` midiendo parecido y artefactos, sin sustituir la actual hasta comparar.
2. **Que Eco genere por la API local en lugar de `speak`**, con 32 pasadas, sin el efecto «broadcast» (nosotros normalizamos al final) y con la duración fijada cuando la regla se desvíe. Coste: el doble de tiempo de generación, unos 25 min más para un vídeo de 18 min.
3. **Nuevas comprobaciones automáticas en Eco**, además del texto y el acento:
   - velocidad de cada frase: si sale fuera de ±20 % de la mediana, se regenera con la duración fijada;
   - pausas internas de más de 0,6 s donde no hay coma, que hacen regenerar la frase;
   - acento de las frases de menos de 1,2 s medido junto con la frase anterior y la siguiente, porque sola no es fiable. Eco ya lo hizo a mano en STENDEC.
4. **Reglas para escribir el guion de voz** (Hermes y Eco):
   - nada de frases sueltas de 1–3 palabras: se unen a la vecina («Un motor. Un motor Rolls-Royce…» en una sola línea) o se generan dentro de una frase y se recortan con los tiempos por palabra;
   - deletreos con puntos suspensivos entre letras;
   - palabras extranjeras o inventadas («Stendec») siempre dentro de una frase, nunca solas y sin tildes inventadas.
5. **Desactivar la analítica de VoiceStudio.** Ahora mismo está encendida («Analytics: yes»), y va contra tu norma de no enviar telemetría. Es un ajuste de la app (`voicestudio settings set analytics false`) y lo cambio en cuanto me digas.
6. **Escucha humana dirigida.** Por muy buenas que sean las medidas, cada voz final irá con una lista corta de frases a escuchar (las de menor margen en cada prueba), como en STENDEC.

## 5. Skills

No ha hecho falta instalar nada: earshot (escucha), Parakeet y faster-whisper (texto y acento) y SpeechBrain (parecido) ya cubren el análisis. Si se quiere separar la voz del fondo del reel de forma más fina que `audio clean`, la opción sería Demucs (MIT, local). Habría que revisarlo y pedirte permiso antes de instalarlo, y solo tiene sentido si no puedes grabar una referencia nueva.

## Archivos de las pruebas

En el scratchpad de la sesión: `prueba/`, `prueba2/` (tomas y `resultados.json`), `artefactos.json` (medidas de las 278 frases) y `ref-A-limpia.wav`. Son temporales.
