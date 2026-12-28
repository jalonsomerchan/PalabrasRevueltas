# Palabras Revueltas

Juego local en español hecho con React, TypeScript y Vite. Probado con Node 24. Instala con `npm ci` y arranca con `npm run dev`.

## Jugar

Elige un modo en la portada. Toca o arrastra una ficha, intercambia dos fichas sobre la respuesta o pulsa una para devolverla. Con teclado puedes escribir, borrar con Retroceso o usar Tab y Espacio. Respeta las tildes cuando haya dos versiones de la misma vocal.

El contrarreloj dura 120 segundos por defecto. Los récords se separan por duración. La casa permite terminar la partida y conservar los puntos. En juego libre guarda automáticamente cada movimiento. Si agotas una sesión pasando palabras, vuelve a jugar para recuperar las pendientes.

## Contenido

Cada JSON en `src/catalog/` contiene una lista de entradas. Puedes crear archivos adicionales sin cambiar importaciones. Ejemplo para un archivo nuevo:

```json
[
  {
    "id": "astrolabio",
    "word": "ASTROLABIO",
    "clue": "Instrumento antiguo que medía la altura de los astros sobre el horizonte.",
    "category": "Historia",
    "difficulty": 3
  }
]
```

- Usa identificadores únicos e inmutables. Conserva palabra e identificador durante las actualizaciones para respetar partidas en curso.
- Escribe entre 3 y 24 letras mayúsculas en español, con tildes, diéresis y Ñ, sin espacios. Usa al menos dos letras distintas.
- Reutiliza el nombre exacto de una categoría existente o añade una nueva. La dificultad inicial usa 1 hasta seis letras, 2 hasta nueve y 3 a partir de diez.
- Redacta pistas originales y distintas, sin la solución como palabra completa. Revisa la ortografía y el significado editorialmente. La validación automática detecta errores de formato, duplicados y pistas vacías o reveladoras, pero no evalúa la veracidad ni sustituye un diccionario.
- Ejecuta `npm test` antes de publicar. Las nuevas palabras entrarán al iniciar la siguiente sesión. El juego libre reanudado conserva su cola.

## Código y persistencia

`engine.ts` baraja por categorías y administra fichas, turnos y puntos. `clock.ts` calcula el tiempo restante desde una fecha límite. `profile.ts` guarda en localStorage bajo revueltas-v1. `Stats.tsx`, `Board.tsx` y `App.tsx` presentan los datos. El progreso está vinculado al navegador y al origen. Borrar datos del sitio lo elimina. Usa una partida a la vez.

## Verificación y PWA

Ejecuta `npm run lint`, `npm test`, `npm run build` y `npm run preview -- --host 127.0.0.1`. Desde otra terminal, con Chromium instalado mediante `npx playwright install chromium`, ejecuta `npm run browser`. Las pruebas usan el puerto 4173 y perfiles desechables.

Publica el contenido de dist en la raíz de un sitio HTTPS. Tras la primera carga y la instalación del service worker, se puede recargar sin conexión. El manifiesto permite instalar desde el navegador. Workbox precarga catálogo, interfaz, iconos y fuentes. Las versiones nuevas esperan a que se cierren las pestañas de la versión anterior. El perfil se almacena separado de la caché.

## Despliegue en GitHub Pages

El workflow `.github/workflows/deploy.yml` compila y publica `dist` al hacer push a `main` o al ejecutarlo manualmente. En GitHub, configura **Settings → Pages → Build and deployment → Source: GitHub Actions**. El dominio `palabrasrevueltas.alon.one` está declarado en `public/CNAME` y se copia al artefacto publicado.

En el DNS de `alon.one`, crea un registro CNAME para `palabrasrevueltas` que apunte a `jalonsomerchan.github.io`. Cuando Pages muestre el dominio como verificado, activa **Enforce HTTPS**. Añade `palabrasrevueltas.alon.one` como dominio autorizado en Firebase Authentication para permitir el inicio de sesión con Google.

## Reto diario

El calendario independiente de `src/daily.json` cubre del 27/12/2026 al 27/12/2027 inclusive. Para ampliarlo, añade fechas locales AAAA-MM-DD con siete objetos distintos que contengan el identificador `id` del catálogo y la definición `clue`. Las entradas pueden volver en fechas distintas. Si cambias una pista del catálogo, actualiza sus apariciones en el calendario.

Hay un intento local por fecha. Cada acierto da un punto y solo las palabras pendientes vuelven al pasar. El límite fijo de 120 segundos sigue corriendo al cerrar la página. El intento se asigna a la fecha de inicio aunque cruce la medianoche. El perfil conserva el resultado y tiempo por fecha sin modificar el progreso de los otros dos modos. Al borrar el progreso se elimina también este historial.

## AlonApi y rankings

El trofeo de portada permite entrar con Google mediante Firebase Auth. La configuración web pública corresponde al proyecto alonsoftware. Para otros despliegues configura las variables VITE_FIREBASE_* de src/alon.ts y VITE_ALON_API_URL al compilar. El dominio del juego debe estar autorizado en Firebase. El cliente solicita el ID token al SDK en cada petición y lo envía a AlonApi como Bearer.

Al participar se registra o actualiza el alias compartido de Jugoteca. Solo se envían resultados de partidas cronometradas iniciadas después de activar la participación en este dispositivo. El juego libre, los ajustes y el progreso del catálogo siguen siendo locales. La cola de eventos se separa por cuenta y conserva el UUID en reintentos. Cerrar sesión no retira el alias. Retirarse de Jugoteca oculta al jugador en sus rankings y descarta sus envíos pendientes en este navegador. Borrar el progreso local no borra los eventos del servidor.

Jugoteca 1.7.0 utiliza POST /jugoteca/v1/me/events y GET /jugoteca/v1/rankings/palabras-revueltas con day=AAAA-MM-DD o duration=60, 90, 120 o 180. La tabla incluye hasta 50 jugadores y la posición propia. Para el reto cuenta el primer evento recibido por fecha y cuenta. Desempata el menor tiempo. Para contrarreloj cuenta el máximo por duración. Los resultados son declarados por el cliente, sin verificación de las jugadas por el servidor.

## Analítica agregada

Analítica de juego: contamos aperturas, acciones y resultados agregados, además del tipo de dispositivo y navegador. No guardamos tu IP, User-Agent completo ni identificadores en la analítica, ni usamos cookies de medición. Respetamos DNT y GPC del navegador. Los eventos solo se envían desde el dominio HTTPS oficial; la red o el bloqueador de privacidad nunca impiden jugar. No se mide a personas únicas.
