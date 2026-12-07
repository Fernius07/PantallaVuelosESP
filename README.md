# Aena Infovuelos Python API Client

Cliente tipado en Python para consultar los vuelos de **salidas**, **llegadas** y el **catálogo de aeropuertos** de la red Aena obtenidos mediante ingeniería inversa del portal oficial de Infovuelos (`https://www.aena.es/es/infovuelos.html`).

## Endpoints descubiertos

Todos los endpoints utilizan el servicio Satellite de Aena (`POST https://www.aena.es/sites/Satellite`) y devuelven JSON directamente **sin necesidad de API key, cookies de sesión ni tokens CSRF**:

| Operación | Parámetros `query` | Descripción |
|---|---|---|
| Catálogo de aeropuertos | `pagename=AENA_InfoAeropuertos&l=es_ES` | Lista los 50 aeropuertos de la red Aena (`nombre`, `iata`, `oaci`, `ciudad`, `carto`). |
| Salidas (`S`) / Llegadas (`L`) | `pagename=AENA_ConsultarVuelos&airport=<IATA>&flightType=<S\|L>&l=es_ES` | Devuelve los vuelos de salida (`S`) o llegada (`L`) de cualquier aeropuerto Aena (ventana de hasta ~14 días). |
| Ventana reducida (2-3 días) | Añadir `&dosDias=si` | Limita la respuesta a hoy y los próximos ~2 días (reduce notablemente el tamaño de respuesta). |
| Límite de resultados | Añadir `&limit=<N>` | Limita el número de vuelos devueltos por el servidor. |

## Instalación

```bash
pip install -r requirements.txt
```

## Uso rápido en Python

```python
from api_client import AenaFlightsClient

with AenaFlightsClient() as client:
    # 1. Buscar o listar aeropuertos de Aena
    aeropuertos = client.search_airports("Bilbao")
    print(aeropuertos)

    # 2. Salidas de cualquier aeropuerto (ej. MAD, BCN, BIO, LPA...)
    salidas = client.get_departures("MAD", limit=10)
    for vuelo in salidas:
        print(
            vuelo.scheduled_time,
            vuelo.full_flight_code,
            vuelo.remote_airport_iata,
            vuelo.terminal,
            vuelo.gate_primary,
            vuelo.status_label,
        )

    # 3. Llegadas de cualquier aeropuerto
    llegadas = client.get_arrivals("BIO", limit=10)
    for vuelo in llegadas:
        print(
            vuelo.scheduled_time,
            vuelo.full_flight_code,
            vuelo.remote_airport_iata,
            vuelo.baggage_belt_primary,
            vuelo.status_label,
        )

    # 4. Método unificado con filtros opcionales
    vuelos_ib = client.get_flights(
        "MAD",
        direction="salidas",  # "S", "L", "salidas", "llegadas", "departures", "arrivals"
        airline_query="Iberia",
        remote_airport="BCN",
    )
```

## Uso desde línea de comandos

```bash
# Salidas y llegadas de Madrid (MAD)
python example_usage.py --airport MAD --type ambos --limit 10

# Solo llegadas de Bilbao (BIO) en JSON
python example_usage.py --airport BIO --type llegadas --limit 5 --json

# Listar todos los aeropuertos de Aena
python example_usage.py --list-airports
```

## Notas sobre los datos

- Los campos vacíos en el JSON original de Aena vienen como `"null"` o `""`; el modelo `Flight` los normaliza automáticamente a `None`.
- Los códigos de estado (`SCH`, `HOR`, `RET`, `EMB`, `ULL`, `CER`, `FLY`, `FNL`, `LND`, `IBK`, `BOR`, `CAN`, `DES`, etc.) se traducen en `status_label` según los literales de Aena (`es_ES` o `en_GB`).
- Para consultar hasta 14 días vista en lugar de 2-3 días, pasa `two_days_only=False` (o `--all-days` en el CLI).

## Pantalla web de aeropuerto (FIDS en vivo)

Incluye un servidor web (`web_server.py`) y una interfaz de pantalla completa fiel al formato oficial de Aena (fondo negro y dorado, logos de aerolínea, columna de código compartido y puerta sin color de fondo) con menú inicial para elegir cualquier aeropuerto Aena, **Salidas** o **Llegadas**, los **idiomas a rotar** (**Español**, **English**, **Català**, **Euskera**, **Galego**) e intervalo de refresco automático (**15 s**, **20 s** o **30 s**):

- Muestra un máximo de **2 pantallas** (`1/2`, `2/2`).
- Cada pantalla alterna automáticamente entre los idiomas seleccionados y, al completar el ciclo de idiomas, pasa a la siguiente pantalla.

```bash
python web_server.py
```

Abre `http://127.0.0.1:8765` en tu navegador. Atajos dentro de la pantalla:
- `F` (o `F11`): Pantalla completa
- `←` / `→`: Cambiar de página manualmente
- `Espacio`: Pausar/reanudar rotación automática de páginas
- `M` / `Esc`: Volver al menú de selección

## Tests

```bash
python -m unittest discover -s tests -v
```

## Subir a GitHub y desplegar en Vercel

El proyecto ya incluye `vercel.json`, el entrypoint ASGI en `api/index.py` y los archivos estáticos en `public/` para que Vercel sirva el frontend desde su CDN global y las rutas `/api/*` como funciones Python.

### 1. Subir a GitHub

Crea un repositorio vacío en GitHub y conecta tu repositorio local:

```bash
git remote add origin https://github.com/Fernius07/PantallaVuelosESP.git
git push -u origin main
```

### 2. Desplegar en Vercel

- **Opción A (Vercel Dashboard):** Importa el repositorio desde [vercel.com/new](https://vercel.com/new) y pulsa **Deploy** (sin configuración adicional).
- **Opción B (Vercel CLI):**

```bash
npx vercel --prod
```
