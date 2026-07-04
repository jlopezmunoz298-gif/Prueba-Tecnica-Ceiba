# Inventario API

API REST para el sistema de gestión de inventario de MercadoExpress: registro de productos, ajustes de stock con historial, alertas automáticas de stock bajo, y generación/gestión del ciclo de vida de órdenes de compra a proveedores.

Implementa los 6 requerimientos funcionales del enunciado (RF-01 a RF-06) con pruebas unitarias automatizadas (Jest).

## Tecnologías y versiones

Este proyecto fue desarrollado y probado con las siguientes versiones:

| Tecnología | Versión |
|---|---|
| Node.js | v24.18.0 |
| npm | 11.16.0 |
| TypeScript | 6.0.3 |
| Express | 5.2.1 |
| Prisma CLI / @prisma/client | 6.19.3 |
| SQLite | motor embebido (driver `sqlite3` 6.0.1) |
| Jest | 30.4.2 |
| ts-jest | 29.4.11 |
| ts-node | 10.9.2 (solo en desarrollo, vía `nodemon`) |
| nodemon | 3.1.14 |
| helmet | 8.2.0 |

No se requieren versiones exactas para ejecutar el proyecto, pero se recomienda Node 20+ dado el uso de sintaxis y tipos modernos (`ES2022` como `target` de compilación).

## Arquitectura

### Por qué Express + Prisma terminan en un diseño tipo MVC / por capas

**Express** es deliberadamente minimalista: no impone ninguna estructura de carpetas ni separación de responsabilidades — solo resuelve el enrutamiento HTTP y middlewares. Eso significa que, a diferencia de frameworks opinionados (NestJS, Spring Boot, Rails), la arquitectura no viene "gratis": hay que construirla explícitamente. Este proyecto adopta una arquitectura por capas inspirada en MVC/N-tier para lograr esa separación:

- **Model** → lo cubre **Prisma**: el `schema.prisma` define las entidades y sus relaciones, y `@prisma/client` genera un cliente tipado que actúa como capa de acceso a datos (equivalente a un DAO/Repository autogenerado, similar a Spring Data JPA).
- **View** → al ser una API REST pura (sin renderizado de plantillas), la "vista" es la respuesta JSON que arma cada controlador.
- **Controller** → los controladores de Express (`src/controllers`) son el adaptador HTTP: reciben `Request`, delegan la lógica y devuelven `Response`.

La combinación de un framework no-opinionado (Express) con un ORM que ya fuerza un modelo de datos fuertemente tipado (Prisma) empuja naturalmente a separar responsabilidades en capas explícitas en vez de mezclar SQL/lógica/HTTP en un mismo archivo — de ahí la decisión de sumar una capa de **Service** (no existe en el MVC clásico, pero sí en arquitecturas por capas tipo Spring Boot) para que los controladores no contengan reglas de negocio, y una capa de **Repository** para que los servicios no llamen a Prisma directamente.

### Flujo de una petición

```
Request → routes (mapeo URL → controller) 
        → controller (adaptador HTTP: parsea req, llama al service, arma res)
        → service (reglas de negocio, validaciones, orquestación entre servicios)
        → repository (única capa que conoce a Prisma)
        → Prisma Client → SQLite
```

### Estructura de carpetas

```
src/
├── app.ts                     # bootstrap de Express, registro de middlewares y rutas
├── routes/                    # definición de endpoints (Express Router)
├── controllers/                # adaptadores HTTP (request/response)
├── services/                   # lógica de negocio y orquestación
│   ├── dto/                    # contratos de entrada (interfaces)
│   └── mapper/                 # DTO → Prisma input
├── repositories/                # única capa que importa el cliente de Prisma
├── validators/                  # validaciones de campos por recurso
├── errors/                      # ApiError base + BadRequestError / NotFoundError
├── middlewares/                 # errorHandler centralizado
├── utils/                       # asyncHandler (evita try/catch repetido en controllers)
└── prisma/                      # instancia singleton de PrismaClient

prisma/
├── schema.prisma                # modelos, enums y datasource
└── migrations/                  # historial de migraciones SQL

test/                            # pruebas unitarias (Jest), replica la estructura de src/
```

### Decisiones de diseño clave

- **Servicios como singleton**: cada clase de servicio/repositorio/controlador se exporta como instancia única (`export default new X()`), evitando instanciar dependencias manualmente y simplificando el mockeo en tests (`jest.mock(".../x.service")`).
- **Errores tipados + middleware central**: `ApiError` (con `statusCode`) es la base de `BadRequestError` (400) y `NotFoundError` (404). El middleware `errorHandler` es el único lugar que traduce excepciones a respuestas HTTP, evitando `try/catch` repetido en cada controlador (complementado por `asyncHandler`, que reenvía cualquier rechazo de una promesa a `next()`).
- **DTOs + Mappers**: las interfaces en `services/dto` documentan qué espera cada operación de negocio, y los `mapper` traducen esos DTOs al `CreateInput` que Prisma necesita (p. ej. `ProductMapper` normaliza el SKU a mayúsculas y recorta espacios).
- **Reutilización entre features en vez de duplicar lógica**: "recibir una orden de compra" (RF-05) es, en esencia, una entrada de inventario (RF-02) — `OrdenCompraService.recibir` llama directamente a `InventarioService.registrarEntrada` en lugar de reimplementar el incremento de stock, el registro de movimiento y la evaluación de alertas.
- **Alertas como efecto derivado del stock, no como acción explícita**: `AlertaService.evaluarStock(product)` se invoca automáticamente después de cualquier ajuste de stock (entradas, salidas, recepción de órdenes) y decide crear/resolver la alerta según el umbral — ningún controlador dispara alertas manualmente.
- **SQLite vía Prisma**: se eligió SQLite por ser embebido (cero configuración de infraestructura para una prueba técnica) y porque Prisma abstrae el motor de base de datos — migrar a PostgreSQL/MySQL implicaría solo cambiar `provider` en `schema.prisma` y la `DATABASE_URL`, sin tocar repositorios ni servicios.
- **`helmet`**: cabeceras HTTP de seguridad básicas (`X-Content-Type-Options`, `X-Frame-Options`, etc.) aplicadas globalmente en `app.ts`.
- **Tests en `test/` separado de `src/`**: se evaluó colocar los `*.test.ts` junto al código (convención más común en Jest/Node) contra un directorio `test/` que espeja `src/` (convención tipo Maven/Gradle `src/test`). Ninguna es objetivamente superior; se optó por la segunda para mantener `src/` limpio de código que no se despliega. Esto se resuelve con una configuración de TypeScript dedicada a tests (`tsconfig.jest.json`) para que Jest pueda compilar `test/` y `src/` juntos sin afectar el build de producción (`tsconfig.json` solo compila `src/`).

## Modelo de datos

4 entidades relacionadas (`prisma/schema.prisma`):

- **Product**: catálogo de productos (`sku` único, `stock`, `stockMinimo`, `proveedor`, etc.).
- **MovimientoInventario**: historial inmutable de ajustes de stock (`tipo: ENTRY | EXIT`), enlazado a `Product`.
- **Alerta**: alertas de stock bajo (`tipo: STOCK_BAJO`, `estado: ACTIVA | RESUELTA`), enlazada a `Product`.
- **OrdenCompra**: órdenes de compra (`estado: PENDIENTE | APROBADA | RECHAZADA | RECIBIDA`), enlazada a `Product` y opcionalmente a la `Alerta` que la originó (`alertaId`).

## Endpoints de la API

### Productos (RF-01, RF-06)

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/products` | Crea un producto |
| `GET` | `/products` | Lista productos. Filtros opcionales por query string: `categoria`, `proveedor`, `alertaActiva=true`, `stockMin`, `stockMax` |
| `GET` | `/products/:id` | Detalle de un producto |

### Inventario (RF-02)

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/inventario/:productId/entrada` | Registra entrada de stock. Body: `{ cantidad, motivo }` |
| `POST` | `/inventario/:productId/salida` | Registra salida de stock (rechaza si deja el stock negativo). Body: `{ cantidad, motivo }` |

### Historial de movimientos (RF-02)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/movimientos-producto/:productId` | Historial de movimientos de un producto |

### Alertas (RF-03)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/alertas` | Lista alertas. Filtro opcional: `?estado=ACTIVA\|RESUELTA` |

### Órdenes de compra (RF-04, RF-05)

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/ordenes` | Crea una orden manualmente. Body: `{ productId, cantidad }` |
| `POST` | `/ordenes/desde-alerta/:alertaId` | Crea una orden a partir de una alerta `ACTIVA`. Body: `{ cantidad }` |
| `GET` | `/ordenes` | Lista todas las órdenes |
| `GET` | `/ordenes/:id` | Detalle de una orden |
| `POST` | `/ordenes/:id/aprobar` | `PENDIENTE → APROBADA` |
| `POST` | `/ordenes/:id/rechazar` | `PENDIENTE → RECHAZADA`. Body: `{ motivo }` (mínimo 10 caracteres) |
| `POST` | `/ordenes/:id/recibir` | `APROBADA → RECIBIDA`: incrementa el stock del producto y cierra la alerta asociada si corresponde |

## Reglas de negocio implementadas

1. **Stock nunca negativo**: una salida que dejaría el stock por debajo de 0 se rechaza con 400.
2. **Historial inmutable**: los movimientos de inventario no tienen endpoint de edición ni borrado.
3. **Una alerta activa por producto**: `AlertaService.evaluarStock` nunca crea una segunda alerta `ACTIVA` para el mismo producto.
4. **Cierre automático de alertas**: al subir el stock por encima del mínimo (por cualquier vía: ajuste manual o recepción de orden), la alerta activa se resuelve automáticamente.
5. **Cantidad mínima de orden**: toda orden de compra debe pedir al menos 2x el `stockMinimo` del producto.
6. **Transiciones de orden controladas**: solo se puede aprobar/rechazar una orden `PENDIENTE`, y solo se puede recibir una orden `APROBADA`.
7. **Motivo de rechazo obligatorio**: mínimo 10 caracteres.

## Ejecución local

### Requisitos previos

- Node.js 20+ y npm
- No requiere instalar SQLite por separado (viene embebido vía Prisma)

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar variables de entorno

Crear un archivo `.env` en la raíz (o verificar que ya exista) con:

```
DATABASE_URL="file:./dev.db"
```

### 3. Aplicar migraciones de la base de datos

```bash
npx prisma migrate dev
```

Esto crea `prisma/dev.db` (SQLite) y genera el cliente de Prisma. Si solo se necesita regenerar el cliente (por ejemplo tras un `git pull` sin cambios de esquema):

```bash
npx prisma generate
```

### 4. Levantar el servidor en modo desarrollo

```bash
npm run dev
```

Usa `nodemon` + `ts-node` para reiniciar automáticamente ante cambios. El servidor queda disponible en `http://localhost:3000`.

### 5. Build y ejecución en modo producción

```bash
npm run build   # compila TypeScript a dist/
npm start       # ejecuta node dist/app.js
```

## Pruebas (Jest)

```bash
# Ejecutar toda la suite una vez
npm test

# Modo watch (re-ejecuta al guardar cambios)
npx jest --watch

# Ejecutar solo un archivo o carpeta
npx jest test/services/orden-compra.service.test.ts
npx jest test/services

# Filtrar tests por nombre/describe (regex)
npx jest -t "rechaza"

# Reporte de cobertura (genera carpeta coverage/)
npx jest --coverage
```

Las pruebas son unitarias: cada `*.service.test.ts` mockea sus repositorios/servicios colaboradores (`jest.mock(...)`) para aislar la lógica de negocio bajo prueba, sin tocar la base de datos real. Alcance cubierto: servicios (reglas de negocio y validaciones), validadores, mappers, y el middleware/utilitario de manejo de errores. Controladores y repositorios no tienen tests unitarios dedicados por ser código de paso directo (controladores delegan al service; repositorios son wrappers directos de Prisma) — probarlos aportaría poco valor y requeriría mockear Express o una base de datos real (test de integración, fuera del alcance de "pruebas unitarias").

## Colección de Postman

En [`postman/Inventario-API.postman_collection.json`](postman/Inventario-API.postman_collection.json) hay una colección (formato v2.1) que cubre los 6 requerimientos funcionales end-to-end: 44 requests organizadas en 6 carpetas.

| Carpeta | Contenido |
|---|---|
| `01 - Productos` | Crear (caso feliz, SKU duplicado, datos inválidos), listar con cada filtro de RF-06, obtener por id (existente/404) |
| `02 - Inventario (Ajustes de Stock)` | Entrada, salida, y los rechazos de RF-02 (cantidad inválida, stock insuficiente) |
| `03 - Movimientos de Inventario` | Historial por producto (con datos / 404 sin historial) |
| `04 - Alertas` | Listar todas / `ACTIVA` / `RESUELTA` / estado inválido (400) |
| `05 - Ordenes de Compra` | Crear, listar, aprobar/rechazar/recibir y todas las transiciones inválidas de RF-05 |
| `06 - Flujo E2E: Alerta → Orden → Recepción` | Encadena RF-02 a RF-05 en 9 pasos: baja el stock de un producto hasta generar una alerta, crea una orden desde esa alerta, la aprueba, la recibe, y verifica que el stock subió, la alerta se resolvió sola y el historial de movimientos quedó completo |

### Cómo importarla y usarla

1. En Postman: **Import** → seleccionar `postman/Inventario-API.postman_collection.json`.
2. La colección trae una variable `baseUrl` (por defecto `http://localhost:3000`) — cambiarla en la pestaña **Variables** de la colección si el servidor corre en otro puerto o está desplegado.
3. Los ids (`productId`, `ordenAprobarId`, `e2eAlertaId`, etc.) se capturan automáticamente entre requests vía scripts de test (`pm.collectionVariables.set(...)`), así que las carpetas están pensadas para correrse **en orden**, de arriba hacia abajo (con el botón "Run folder" o "Run collection").
4. Cada request incluye asserts (`pm.test`) que validan el status code y, en los pasos clave, el contenido de la respuesta — útil tanto para explorar manualmente como para correrla completa como smoke test.
5. Los SKU de los productos que crea la colección usan `{{$timestamp}}` (variable dinámica de Postman) para que la colección se pueda re-ejecutar cuantas veces se quiera sobre la misma base de datos sin chocar por SKU duplicado.

### Ejecutarla por línea de comandos (Newman)

```bash
npx newman run postman/Inventario-API.postman_collection.json
```

Requiere el servidor corriendo (`npm run dev` o `npm start`) en el `baseUrl` configurado. Es la misma colección, corrida sin abrir Postman — útil para un smoke test rápido tras levantar el servidor.

## Notas adicionales

- **Seguridad**: `helmet` está activo globalmente; no hay autenticación/autorización implementada (no fue requerida por el enunciado).
- **Atomicidad**: las operaciones que tocan múltiples tablas (p. ej. ajustar stock + registrar movimiento + evaluar alerta) no usan `prisma.$transaction`. Para una prueba técnica con SQLite es una simplificación aceptable; en un entorno productivo con mayor concurrencia se recomendaría envolver esas operaciones en una transacción.
- **Paginación**: los endpoints `GET` de listado (`/products`, `/alertas`, `/ordenes`) no paginan resultados; para catálogos grandes sería el siguiente paso natural.
- **Datos de referencia**: el enunciado sugiere un set de productos/categorías de ejemplo; no se incluyó un script de seed automático, pero pueden cargarse manualmente vía `POST /products`.
