# Card Checkout App

Tienda en línea para comprar productos de tecnología con tarjeta de crédito. Los pagos son de prueba (sandbox), así que no se cobra dinero real. Los precios están en pesos colombianos (COP).

|            | URL                                                           |
| ---------- | ------------------------------------------------------------- |
| Aplicación | https://dq05lhwfrally.cloudfront.net                          |
| Swagger    | https://dq05lhwfrally.cloudfront.net/api/docs                 |
| API        | https://dq05lhwfrally.cloudfront.net/api/v1                   |
| API (AWS)  | https://blmdigud9h.execute-api.us-east-1.amazonaws.com/api/v1 |

> Tarjeta de prueba: `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC de 3 dígitos.

---

## Contenido

1. [Cómo funciona](#cómo-funciona)
2. [Estructura del proyecto](#estructura-del-proyecto)
3. [Modelo de datos](#modelo-de-datos)
4. [API](#api)
5. [Seguridad](#seguridad)
6. [Pruebas y cobertura](#pruebas-y-cobertura)
7. [Ejecutar en local](#ejecutar-en-local)
8. [Desplegar en AWS](#desplegar-en-aws)
9. [Uso de IA](#uso-de-ia)

---

## Cómo funciona

1. **Productos**: se ven los productos con su precio, descripción y unidades disponibles. Se pueden agregar al carrito.
2. **Tarjeta y envío**: se llenan los datos de la tarjeta y de la entrega. La app reconoce si la tarjeta es VISA o Mastercard.
3. **Resumen**: muestra el total: productos + tarifa base + envío.
4. **Resultado**: se hace el pago y se muestra si fue aprobado o rechazado. Si se aprueba, baja el stock y se asigna la entrega.
5. **Vuelta a los productos**, con el stock actualizado.

**Si se recarga la página**, la app no pierde nada: el carrito y el paso en el que iba el cliente quedan guardados en el navegador. Si se recarga en medio del pago, la app retoma ese mismo pago y nunca cobra dos veces.

**Los datos de la tarjeta no se guardan en ningún lado.** La tarjeta se envía directo al proveedor de pagos, que devuelve un código (token), y el backend solo recibe ese código.

---

## Estructura del proyecto

```
card-checkout-app/
├── frontend/            La página web (React)
├── backend/             La API (NestJS)
├── infra/               La configuración de AWS (CDK)
└── docker-compose.yml   Base de datos para correr en local
```

### Frontend

- Hecho con **React 19** y **Redux Toolkit**.
- Pensado primero para celular y adaptado a pantallas grandes.
- El código está separado por partes de la app: productos, carrito, checkout y pago.
- Si el servidor tarda más de 30 segundos en responder, la app muestra un mensaje de error.

### Backend

Hecho con **NestJS** y **PostgreSQL**, usando **arquitectura hexagonal**: la lógica del negocio está separada de la base de datos y de la API, así cada parte se puede cambiar o probar sin tocar las otras.

```
src/
├── domain/           Reglas del negocio (productos, clientes, entregas, compras)
├── application/      Los pasos de cada operación (crear una compra, consultar productos…)
│   └── ports/        Lo que la lógica necesita del exterior (base de datos, pagos)
└── infrastructure/   Cómo se conecta con el exterior
    ├── http/         Los endpoints de la API
    ├── persistence/  La base de datos
    └── payment/      El proveedor de pagos
```

Usa **Railway Oriented Programming (ROP)**: cada paso devuelve "éxito" o "error".

### AWS

```
Navegador ──► CloudFront ──┬─► S3          (la página web)
                           └─► API Gateway ──► Lambda (la API) ──► RDS (PostgreSQL)
```

| Servicio            | Para qué se usa                                                                  |
| ------------------- | -------------------------------------------------------------------------------- |
| **CloudFront**      | Entrega la página y la API desde una sola dirección con HTTPS.                   |
| **S3**              | Guarda los archivos de la página web.                                            |
| **API Gateway**     | Recibe las peticiones a la API y limita cuántas llegan por segundo.              |
| **Lambda**          | Ejecuta la API. Otra Lambda prepara la base de datos después de cada despliegue. |
| **RDS**             | La base de datos PostgreSQL, cifrada y con conexión segura.                      |
| **Secrets Manager** | Guarda la contraseña de la base de datos.                                        |
| **Parameter Store** | Guarda las llaves del proveedor de pagos.                                        |

---

## Modelo de datos

```
┌──────────────┐        ┌──────────────────┐        ┌────────────────────┐
│  customers   │1      *│   deliveries     │        │     products       │
│──────────────│────────│──────────────────│        │────────────────────│
│ id           │        │ id               │        │ id                 │
│ full_name    │        │ customer_id      │        │ name               │
│ email        │        │ address          │        │ description        │
│ phone        │        │ city             │        │ price              │
│              │        │ department       │        │ stock              │
│              │        │ status           │        │ image              │
└──────┬───────┘        └────────┬─────────┘        └─────────┬──────────┘
       │1                        │1                           │1
       │*                        │                            │*
┌──────┴──────────────────────────┴─────┐       ┌────────────┴───────────┐
│             transactions              │1     *│   transaction_items    │
│───────────────────────────────────────│───────│────────────────────────│
│ id                                    │       │ transaction_id         │
│ customer_id                           │       │ product_id             │
│ delivery_id                           │       │ quantity               │
│ subtotal                              │       │ unit_price             │
│ base_fee                              │       └────────────────────────┘
│ delivery_fee                          │
│ total                                 │
│ status                                │
│ provider_transaction_id               │
└───────────────────────────────────────┘
```

| Tabla               | Qué guarda guarda                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| `products`          | Los productos de la tienda, con precio, stock e imagen. Se llenan al crear la base de datos.      |
| `customers`         | Los compradores: nombre, correo y celular.                                                        |
| `deliveries`        | Las direcciones de entrega. Empiezan en `PENDING` y pasan a `ASSIGNED` cuando el pago se aprueba. |
| `transactions`      | Las compras: valor de los productos, tarifa base, envío, total y estado del pago.                 |
| `transaction_items` | Qué productos tiene cada compra y cuántas unidades.                                               |

Estados de una compra: `PENDING` (en espera), `APPROVED` (aprobada), `DECLINED` (rechazada), `VOIDED` (anulada) y `ERROR`.

Todas las tablas tienen además `created_at` y `updated_at`. Los montos se guardan en pesos, sin decimales.

---

## API

Todas las rutas empiezan por `/api/v1`. Se pueden probar en **[Swagger](https://dq05lhwfrally.cloudfront.net/api/docs)**.

| Método | Ruta                  | Qué hace                                       |
| ------ | --------------------- | ---------------------------------------------- |
| `GET`  | `/health`             | Dice si la API y la base de datos están bien   |
| `GET`  | `/products`           | Lista los productos                            |
| `GET`  | `/products/:id`       | Muestra un producto                            |
| `GET`  | `/products/:id/image` | Devuelve la imagen de un producto              |
| `POST` | `/customers`          | Crea un cliente                                |
| `GET`  | `/customers/:id`      | Muestra un cliente                             |
| `POST` | `/deliveries`         | Crea una entrega                               |
| `GET`  | `/deliveries/:id`     | Muestra una entrega                            |
| `GET`  | `/payments/config`    | Da los datos necesarios para enviar la tarjeta |
| `GET`  | `/transactions/fees`  | Muestra la tarifa base y el valor del envío    |
| `POST` | `/transactions`       | Crea una compra y hace el pago                 |
| `GET`  | `/transactions/:id`   | Muestra una compra y su estado de pago         |

Errores: `400` datos inválidos, `404` no existe, `409` no hay stock suficiente o la compra ya existe, `503` el servicio de pagos o la base de datos no responde.

---

## Seguridad

- Los datos de la tarjeta nunca pasan por el backend ni se guardan.
- Las llaves y contraseñas no están en el código: en local están en un archivo `.env` .
- El backend calcula los precios con los datos de la base de datos.
- Todo va por HTTPS, incluida la conexión con la base de datos.
- La página usa encabezados de seguridad, y la API valida todo lo que recibe y limita la cantidad de peticiones.

---

## Pruebas y cobertura

Pruebas unitarias hechas con **Jest**.

| Proyecto | Tests | Statements | Branches | Functions | Lines       |
| -------- | ----- | ---------- | -------- | --------- | ----------- |
| Backend  | 339   | 98.64 %    | 87.53 %  | 96.87 %   | **98.67 %** |
| Frontend | 248   | 99.84 %    | 98.19 %  | 100 %     | **100 %**   |
| AWS      | 11    | —          | —        | —         | —           |

Para correrlas:

```bash
cd backend  && npm run test:cov
cd frontend && npm run test:cov
cd infra    && npm test
```

---

## Ejecutar en local

Necesitas **Node.js 22** o superior y **Docker**.

```bash
# 1. Encender la base de datos
docker compose up -d

# 2. Encender la API (http://localhost:3000)
cd backend
cp .env.example .env        # poner aquí las llaves de prueba del proveedor de pagos
npm install
npm run migration:run
npm run seed
npm run start:dev

# 3. Encender la página (http://localhost:5173)
cd ../frontend
npm install
npm run dev
```

---

## Desplegar en AWS

Necesitas la AWS CLI configurada con un usuario IAM (no el usuario root) y haber corrido `npx cdk bootstrap` una vez en la cuenta.

```bash
cd infra
npm install

# 1. Subir las llaves del proveedor de pagos a AWS
npm run payment-params

# 2. Desplegar
npm run deploy

# Para borrar todo de AWS
npm run destroy
```

Al terminar, el despliegue muestra la dirección de la página y de Swagger.

---

## Uso de IA

Usé dos herramientas de IA como apoyo durante el proyecto.

### GitHub Copilot (en el editor)

- Recomendaciones de código y autocompletado mientras escribía, para avanzar más rápido.

### Claude Code (en la terminal)

- **Inicio del proyecto**: crear la estructura inicial de carpetas y la configuración necesaria para empezar (backend, frontend y base de datos local).
- **Base de datos**: sugerir el diagrama del modelo de datos.
- **UI**: ayudar con el diseño de la interfaz y los estilos de la página.
- **Pruebas unitarias**: escribir pruebas para llegar a más del 80 % de cobertura en backend y frontend.
- **Seguridad**: revisar los encabezados HTTP, el manejo de las llaves del proveedor de pagos y que los datos de la tarjeta no se guarden.
- **AWS**: ayudar con la configuración de la infraestructura y resolver los errores que salieron al desplegar.
- **Errores**: encontrar y corregir fallas, como recuperar el pago cuando se recarga la página, guardar el carrito al recargar y que la tarifa base se sumara al total.
- **Documentación**: ayudar a redactar y simplificar este README.

### Lo que hice yo

- Definí la infraestructura y las etapas del proyecto, con una rama por cada etapa.
- Revisé y aprobé cada cambio sugerido por la IA, y probé la aplicación.
- Hice todos los commits y pull requests.
