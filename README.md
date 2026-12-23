# Asteroids

Clon del clásico arcade **Asteroids** implementado en canvas HTML5 puro, sin dependencias ni bundler.

## Descripción

Nave espacial en un campo de asteroides con envolvimiento de bordes (el espacio es toroidal). Destruye asteroides para sumar puntos: los grandes se parten en medianos, los medianos en pequeños. Incluye power-ups especiales y tipos de asteroides únicos como la estrella fugaz.

## Tecnologías

- **HTML5 Canvas** — renderizado 2D
- **JavaScript (ES6+)** — lógica del juego en un solo archivo `game.js`
- Sin frameworks, sin bundler, sin dependencias

## Cómo correr

Abre `index.html` directamente en el navegador (doble clic), o usa un servidor local:

```bash
npx serve .
```

Luego visita `http://localhost:3000`.

## Controles

| Tecla     | Acción     |
| --------- | ---------- |
| `←` `→`   | Rotar nave |
| `↑`       | Propulsar  |
| `Espacio` | Disparar (mantener para auto-fuego) |
| `[` `]`   | Cambiar skin de la nave |

## Puntuación

| Asteroide | Puntos |
| --------- | ------ |
| Grande    | 20     |
| Mediano   | 50     |
| Pequeño   | 100    |
| Estrella fugaz | 200 |

## Características

- 3 vidas con invencibilidad temporal al reaparecer (parpadeo)
- Asteroides se parten en fragmentos más pequeños al ser destruidos
- Partículas de explosión al destruir asteroides
- Power-up **Speed** (diamante cian con “S”): duplica velocidad y empuje durante 5 segundos.
- Power-up **Triple** (diamante ámbar grande con “T”): 5 s de 3 balas en línea. Sobrevive a muerte y cambio de nivel.
- Power-up **Shield** (círculo con “H”): 3 cargas, 8 s. Cada choque consume una carga y destruye el objeto.
- Drops: ~18% al destruir un asteroide; un tipo a la vez por cada power-up.
- **Skins** de nave (`[` / `]`): CLASSIC, ARROW, DELTA, SCOUT, VIPER (se guarda en localStorage).
- **Estrella fugaz**: entra cada ~12–20 s, va mucho más rápido, desaparece a los 4–6 s. No parte el nivel; 200 puntos si la derribas.



