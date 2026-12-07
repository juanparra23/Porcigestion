# Arquitectura de PorciGestión

PorciGestión es un monolito modular: un despliegue Next.js y una base PostgreSQL en Supabase. El frontend, el backend y los contratos tienen carpetas separadas. Cada funcionalidad conserva su controlador, servicio, DTOs y acceso a datos.

## Estructura por funcionalidad

```text
app/api/commerce/purchases/route.ts    Entrada HTTP de Next.js
backend/modules/commerce/
  controller/
    commerce.ts                       Peticiones y respuestas HTTP
  service/
    commerce.ts                       Operaciones y reglas de aplicación
  repository/
    contracts.ts                      Contrato de acceso a datos
    postgres/
      commerce.ts                     Implementación PostgreSQL
  dto/
    create-contact.ts
    create-purchase.ts
    create-sale.ts
  public.ts                           API disponible para otros módulos
```

Los módulos son Animales, Lotes, Reproducción, Maternidad, Alimentación, Sanidad, Inventario, Comercio, Finanzas, Calendario, Equipo, Granjas, Registros, Plataforma y Espacio de trabajo. Las reglas puras que lo requieren viven en `domain/`. Un módulo utiliza repositorios propios cuando necesita acceder a datos; no se crean clases vacías para cumplir una plantilla.

| Pieza                                         | Responsabilidad                                          | Límites                                                     |
| --------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------- |
| `controller/`                                 | Resolver identidad, validar DTOs y devolver HTTP         | Sin SQL ni reglas productivas                               |
| `service/`                                    | Ejecutar operaciones, autorizar y coordinar repositorios | Sin HTTP, variables de entorno ni clientes de base de datos |
| `repository/contracts.ts`                     | Declarar operaciones de persistencia                     | Sin SQL ni implementación externa                           |
| `repository/postgres/` y `repository/prisma/` | Implementar los contratos de persistencia                | Recibe el ámbito de granja y transacción                    |
| `dto/`                                        | Nombrar esquemas y tipos de entrada de cada operación    | Independiente de formularios visuales                       |
| `domain/`                                     | Reglas puras de capacidad, saldo, inventario y fechas    | Independiente de HTTP, Next.js y SDKs                       |
| `public.ts`                                   | Declarar operaciones y tipos disponibles entre módulos   | Los módulos no importan archivos privados de otros          |

Los servicios se construyen en `backend/infrastructure/composition/services.ts`. Las dependencias se inyectan mediante contratos; los controladores reciben los servicios ya construidos. Las excepciones compartidas tienen códigos estables y se traducen a HTTP en un solo lugar.

## Flujo de escritura

```text
Formulario → cliente HTTP del frontend
  → POST /api/commerce/purchases
  → controller/commerce.ts + CreatePurchaseDto
  → service/commerce.ts
  → autorización, bloqueo e idempotencia comunes
  → repositorios de Inventario, Comercio, Finanzas y Registros
  → auditoría y confirmación de una sola transacción
```

Cada ruta está vinculada a una operación concreta. El cuerpo contiene `{requestId, payload}`; no permite seleccionar otra operación mediante un campo `type`. El catálogo tipado `shared/contracts/operation-routes.ts` conecta las escrituras del frontend con las rutas correspondientes. Las rutas de Next.js solo delegan en su controlador.

Ejemplos:

| Método     | Ruta                               | Funcionalidad                                    |
| ---------- | ---------------------------------- | ------------------------------------------------ |
| POST       | `/api/animals`                     | Registrar animal                                 |
| POST       | `/api/lots`                        | Abrir lote                                       |
| POST       | `/api/commerce/purchases`          | Registrar compra                                 |
| POST       | `/api/commerce/sales`              | Registrar venta                                  |
| POST       | `/api/team/workers`                | Crear trabajador                                 |
| PUT        | `/api/team/members`                | Asignar usuario o actualizar permisos            |
| POST       | `/api/calendar/tasks/:id/complete` | Completar actividad                              |
| GET / POST | `/api/platform/farms`              | Consultar o crear granjas desde el panel general |

`backend/shared/services/command.service.ts` concentra el flujo común: membresía, permisos, bloqueo por granja, relectura del permiso, idempotencia, validación, cronología, ejecución y auditoría. Las reglas de cada operación permanecen en su servicio. La creación de trabajadores está en `team/service/team.ts`; las ventas en `commerce/service/commerce.ts`.

Los servicios vinculan de forma fija el manejador permitido. El registro completo en `composition/command-handlers.ts` se conserva para ejecución interna y pruebas transaccionales. No hay un endpoint HTTP genérico de escritura.

## Consultas y paginación

Hay consultas independientes para animales, lotes, corrales, productos, movimientos de inventario, eventos de cada funcionalidad, contactos, compras, ventas, cuentas, actividades, equipo y auditoría. Los controladores delegan en servicios con permisos y colecciones fijados en el servidor. El repositorio común de lectura solo acepta tablas y ordenamientos de una lista cerrada.

Las listas reciben `page` y `pageSize`: página inicial 1, tamaño predeterminado 25 y máximo 100. Devuelven `{data, pagination: {page, pageSize, total, pages}}`. Los registros con fecha admiten `from` y `to` en formato `YYYY-MM-DD`, incluyendo ambos extremos. No se acepta `farm_id` del navegador: se obtiene de la membresía autenticada.

`GET /api/workspace` conserva la consulta compuesta para los indicadores, selectores y pantallas actuales. El frontend todavía utiliza esa respuesta; disponer de endpoints paginados no significa que las tablas visuales ya consuman paginación del servidor. `GET /api/farms/current` entrega la granja propia. Los antiguos `/api/farm` y `/api/platform` fueron sustituidos y el frontend utiliza las rutas nuevas.

La consulta compuesta vive en `workspace/repository/postgres/workspace.ts`. Tanto esta consulta como las listas independientes mantienen RLS y aislamiento por granja. Equipo y auditoría requieren administración.

## DTOs y errores

Los esquemas canónicos están en `shared/contracts/commands/<funcionalidad>.ts`. Cada archivo de `backend/modules/<funcionalidad>/dto/` exporta su esquema nombrado y su tipo inferido. Controlador y servicio utilizan esos DTOs sin duplicar validaciones ni depender del formulario visual. Los enums conservan tipos de valores literales.

Los formularios están en `frontend/features/<funcionalidad>/config/forms.ts`. El registro de `records/config/forms.ts` los reúne para el diálogo común; sus ayudas y selectores no definen las reglas del servidor.

| Excepción             | Uso                                             | HTTP |
| --------------------- | ----------------------------------------------- | ---- |
| `ValidationError`     | Entrada inválida                                | 400  |
| `BusinessRuleError`   | Saldo, capacidad, fechas o estado incompatibles | 400  |
| `NotFoundError`       | Recurso no encontrado                           | 404  |
| `ConflictError`       | Duplicado o asignación incompatible             | 409  |
| `AuthenticationError` | Sesión ausente o inválida                       | 401  |
| `AuthorizationError`  | Operación no autorizada                         | 403  |
| `InfrastructureError` | Servicio externo o configuración no disponible  | 503  |

`backend/shared/presentation/http.ts` centraliza respuestas, errores conocidos de PostgreSQL y lectura limitada de JSON. El tamaño se cuenta en bytes UTF-8 durante la lectura; también se rechaza una codificación inválida. Las respuestas autenticadas usan caché privada sin almacenamiento y los errores inesperados no revelan detalles internos. Las respuestas de operación incluyen el identificador de solicitud. Los recursos con ID en la ruta rechazan un ID contradictorio en el cuerpo.

## Transacciones y dependencias

`backend/shared/application/unit-of-work.ts` define la unidad de trabajo y los contratos de repositorio de una transacción. `backend/infrastructure/database/unit-of-work.ts` conecta todos los repositorios con la misma conexión PostgreSQL. Una compra actualiza inventario y cuentas por pagar; una venta actualiza el lote y la cuenta por cobrar. Si un paso falla se revierte toda la operación.

El bloqueo por granja serializa escrituras que compiten por saldos. Los permisos se vuelven a leer después del bloqueo y cada solicitud confirmada se reconoce por su identificador para evitar duplicados. Los repositorios se construyen con `farmId`; el servicio no recibe un cliente SQL ni nombres arbitrarios de tablas.

Los módulos se comunican por `public.ts` y sus dependencias de ejecución no pueden formar ciclos. Comercio coordina Lotes, Inventario, Finanzas y Registros; Alimentación coordina Lotes, Inventario y Registros. Los contratos compartidos son tipos y no arrastran adaptadores SQL hacia los servicios.

## Frontend y sesión

`frontend/features/<funcionalidad>/` contiene pantallas, organismos, formularios, hooks y clientes específicos. `frontend/components/{atoms,molecules,organisms,templates}/` contiene componentes reutilizables. `frontend/services/http-client.ts` proporciona el transporte autenticado común. El frontend no importa módulos del backend ni modelos generados de base de datos.

La sesión se valida con Supabase Auth; las contraseñas permanecen en Auth y se excluyen de auditorías y eventos. Cada operación vuelve a consultar membresías y permisos. El dueño y un administrador adicional gestionan el equipo; solamente el dueño puede nombrar al administrador de su granja. Cambiar de cuenta limpia los datos y descarta respuestas obsoletas.

El panel `/plataforma`, su controlador y su servicio son independientes. La lista privada `PLATFORM_ADMIN_USER_IDS` autoriza el acceso general. Crear una granja no incorpora al administrador general a su equipo. El aprovisionamiento conserva la recuperación de un reintento si Auth creó la cuenta antes de una interrupción en SQL.

## Persistencia y verificación

La operación utiliza repositorios PostgreSQL sobre el modelo integrado de áreas, lotes y corrales. Prisma permanece en 7.10.1. Su adaptador de consulta está en `lots/repository/prisma/area-queries.ts`, su autorización en `lots/service/area-summary.ts` y su composición en `backend/infrastructure/composition/lots.ts`. `scripts/lib/migrations.mjs` instala las ampliaciones dentro de una transacción y registra comprobantes; las pruebas revierten sus cambios sin modificar la instalación existente.

El servicio común inicia `operations` antes de ejecutar cada comando y establece un contexto local a la transacción. Los triggers registran estados anteriores y posteriores en `operation_changes`, que es inmutable. `records/service/reversal.ts` verifica permisos y dependencias y coordina la restauración mediante su repositorio. Los nombres de tablas provienen de una lista cerrada del servidor.

La fase `UNDO` conserva los cambios de anulación y `APPLY` los de la versión corregida. Una corrección y su reemplazo son atómicos; anular después ese reemplazo no reactiva el error original. Los hechos anulados quedan excluidos de indicadores, pero conservados en la base. Las entradas anteriores a la instalación del diario se identifican y no se revierten automáticamente.

El módulo `auth` verifica la contraseña actual antes de cambiar la del usuario autenticado. Equipo permite restablecer contraseñas y desactivar membresías con autorización de granja; Plataforma recupera cuentas de dueños con autorización general. Las membresías inactivas quedan excluidas tanto del servicio de acceso como de RLS. El módulo `system` expone una comprobación de preparación por petición. Los procedimientos de respaldo cifrado y recuperación están en `docs/OPERACION.md`.

```powershell
npm.cmd run check
npm.cmd run test:integration
npm.cmd run build
```

`check` verifica ESLint, reglas, servicios, controladores, fronteras de arquitectura, renderizado, autenticación y TypeScript. Las pruebas de integración comprueban operaciones SQL y Prisma y revierten sus datos temporales. `build` genera Prisma Client y compila Next.js.

Las pruebas del servidor usan `tests/tsconfig.server.json` para resolver `next/navigation` hacia la misma entrada de servidor que selecciona Next.js. El ajuste solo afecta al ejecutor de pruebas en Node; la aplicación conserva el import público. La traducción HTTP deja pasar las señales internas de Next.js para no convertir una interrupción de prerenderizado en un error de aplicación.

Para añadir una operación: definir el esquema compartido y DTO nombrado, implementar el servicio y las reglas, declarar o ampliar contratos de repositorio, implementar el adaptador, conectar dependencias en composición, crear el controlador y ruta, registrar el catálogo del cliente y comprobar comportamiento y permisos. Las pruebas impiden SQL en servicios, controladores con persistencia directa, importaciones privadas entre módulos y ciclos de ejecución.

Las ampliaciones funcionales pendientes del ERP se mantienen en README.md. La reorganización conserva la operación existente y requiere contrastar los flujos con las planillas diligenciadas y los trabajadores.
