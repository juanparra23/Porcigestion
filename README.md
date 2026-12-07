# PorciGestión

Aplicación web para administrar una granja porcícola de ciclo completo. Desarrollada sobre el proyecto existente de Next.js 16.4.6, React 19, TypeScript, Tailwind CSS y componentes de estilo shadcn/ui basados en Radix. La base de datos es PostgreSQL en Supabase; la identidad utiliza Supabase Auth.

## Estado actual

Se implementó una primera versión funcional de la operación conectada. La migración ya está aplicada en el esquema separado `porcigestion` de la base configurada. No se cargaron datos de ejemplo en Supabase.

La aplicación exige una sesión real. Sin configuración de autenticación muestra un estado de configuración pendiente; sin sesión muestra el acceso. Las cuentas sin membresía esperan a que el dueño les asigne acceso. No hay alta pública ni creación de granjas desde el acceso de trabajadores. Una conexión fallida se muestra como error y no se sustituye por registros ficticios. Todas las escrituras pasan por la API y PostgreSQL.

**Configuración de acceso:** requiere `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `NEXT_PUBLIC_SUPABASE_ANON_KEY`) en `.env`. Las conexiones `DATABASE_URL` y `DIRECT_URL` se conservan. No poner una clave `service_role` o `sb_secret_` en variables públicas.

El dueño y el administrador de la granja crean trabajadores desde **Administración de usuarios → Crear trabajador**, ingresando nombre, correo, contraseña y permisos mediante casillas **Consultar / Registrar** por módulo. El backend usa `auth.admin.createUser` con `email_confirm: true` y asigna la cuenta a esa granja. Solo el dueño puede elegir **Administrador de granja**, con un máximo de uno adicional. No envía invitaciones ni confirmaciones. Para ello necesita `SUPABASE_SECRET_KEY` (o `SUPABASE_SERVICE_ROLE_KEY`) exclusivamente en el servidor, sin prefijo `NEXT_PUBLIC_`.

En Supabase, desactivar `Authentication → Sign In / Providers → Allow new users to sign up` cierra también el registro público mediante llamadas directas a Auth. Las cuentas ya existentes conservan su acceso. El propietario existente y los datos de la granja se conservan; `create_farm` no está disponible por la API de trabajadores. Las nuevas granjas se aprovisionan exclusivamente desde el panel general descrito a continuación.

## Administración de PorciGestión

El panel separado **`/plataforma`** permite ver las granjas registradas y **crear una granja con la cuenta de su dueño**. La cuenta autorizada encuentra el enlace **Administrar PorciGestión** al final del menú y en Configuración. También puede entrar directamente en esa ruta, usando su sesión habitual. El dueño de una nueva granja ingresa desde `/` y administra sus propios trabajadores y su administrador adicional.

El acceso general se configura por ID de Supabase Auth en `PLATFORM_ADMIN_USER_IDS`, solo en el servidor, con varios IDs separados por comas si se necesitan. No depende del rol de una granja ni de metadatos enviados por el navegador. Sin esa variable, el acceso queda cerrado. Para autorizar una cuenta **existente y confirmada** en el `.env` local:

```powershell
npm.cmd run platform:admin -- correo-de-tu-cuenta
```

Reiniciar Next.js después de configurar el acceso. En Vercel hay que añadir la misma variable privada y volver a desplegar. El script no crea cuentas ni modifica membresías; añade el ID a la lista privada del servidor. Este permiso general no debe entregarse a los dueños clientes.

El formulario solicita nombre de granja, días de gestación, nombre/correo del dueño y contraseña con confirmación. Usa Supabase Admin Auth con correo confirmado, sin enviar mensajes. La granja empieza sin registros productivos y con una sola membresía: su dueño. El administrador general no se añade al equipo y no obtiene acceso operativo a otra granja. Si ya existe una cuenta con ese correo, se rechaza el alta sin cambiar sus credenciales.

La API `/api/platform/farms` comprueba identidad y autorización antes de cada consulta o creación. La creación de granja, membresía y auditoría es transaccional; si Auth creó la cuenta antes de una interrupción, un reintento con la misma solicitud y los mismos datos recupera la cuenta y termina la asignación. El formulario conserva el identificador de reintento, sin guardar contraseñas en almacenamiento del navegador. Tampoco se guardan en auditorías ni en las tablas de la aplicación. En caso de conexión interrumpida se debe reintentar con los mismos datos y contraseña. No hay borrado de granjas ni transferencia de propietarios desde este panel.

Si el usuario ya tiene cuenta, cualquiera de los dos administradores utiliza **Agregar usuario existente**. **Editar permisos** modifica sus accesos. Agregar una cuenta no cambia su contraseña. **Restablecer contraseña** y **Desactivar / Reactivar** son acciones separadas y auditadas. Solo el dueño puede gestionar al administrador adicional y su propia cuenta está protegida. Cada cuenta admite una sola membresía activa. Una creación interrumpida se reintenta con el mismo identificador, sin duplicar la cuenta. Las contraseñas nunca se guardan en eventos, auditorías ni tablas de la aplicación.

Cada usuario cambia su contraseña en Configuración, verificando la actual. El equipo recupera acceso mediante su administrador; el dueño lo recupera desde `/plataforma`. No se envían correos. Los procedimientos completos de acceso, corrección, respaldo y validación están en [docs/OPERACION.md](docs/OPERACION.md).

Las cuentas y credenciales son administradas por Supabase en `auth.users`; las contraseñas no se guardan en tablas de la aplicación. El modelo `UsuarioAuth` solo referencia su ID. `porcigestion.members` / `MiembroGranja` vincula cada cuenta a una granja y rol; `farms.owner_id` / `Granja.propietarioId` identifica al único propietario de esa granja. Las sesiones ya utilizan JWT y el backend valida la identidad con Supabase.

## Ejecutar

```powershell
npm.cmd install
npm.cmd run dev
```

Abrir http://127.0.0.1:3000. En Windows se utiliza `npm.cmd` cuando la política de PowerShell bloquea `npm.ps1`.

1. Completar las variables de conexión y autenticación indicadas arriba en el `.env` existente.
2. Ejecutar `npm.cmd run db:migrate` si es una base nueva. Crea solo el esquema de PorciGestión; no modifica tablas existentes de `public`.
3. Configurar la cuenta administradora general y reiniciar Next.js al cambiar variables de entorno.
4. El dueño ingresa con la cuenta administradora ya asignada a su granja.
5. Desde el panel crea al trabajador o agrega su cuenta existente. El trabajador ingresa con el correo y la contraseña entregados, sin crear otra granja.
6. Crear corrales, reproductores, lotes, productos y proveedores. Ingresar una compra antes de registrar consumos.

Los usuarios nuevos no obtienen acceso por registrarse en Auth. El dueño debe crear o asignar cada cuenta. En esta versión una cuenta trabajadora queda asignada a una sola granja; el selector de múltiples granjas queda pendiente.

## Operaciones implementadas

| Área             | Comportamiento                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Panel            | Población, conversión según registros, mortalidad, balance, ingresos/egresos, existencias bajas y actividades                 |
| Animales         | Identidad/chapeta, raza, sexo, categoría, corral, nacimiento, número de partos e historial                                    |
| Lotes y corrales | Apertura, capacidad, pesos totales, traslado del lote completo, mortalidad, saldo y costos                                    |
| Reproducción     | Celos y proyección, servicio/monta, diagnóstico, fallas, aborto, descarte y muerte de reproductores                           |
| Maternidad       | Parto, nacidos vivos/muertos/momificados, creación de camada, detalle de nacimiento, temperatura, adopciones y destete        |
| Alimentación     | Descuento de producto, Kardex y costo del lote en una transacción                                                             |
| Bodega           | Productos, unidades base, mínimos, vencimientos, existencias y movimientos                                                    |
| Compras          | Factura con múltiples productos, proveedor, costo promedio ponderado, cuenta por pagar y abono                                |
| Sanidad          | Aplicación a un lote o animal, dosis, vía, responsable, descuento de producto y próxima actividad                             |
| Calendario PIG   | Mes navegable, agenda por día, actividades manuales/automáticas y finalización                                                |
| Ventas           | Cantidad, peso, precio/kg, cliente, destino, disminución de saldo, ingreso y cuenta por cobrar                                |
| Finanzas         | Costos/gastos, asignación al lote, cuentas pendientes y abonos parciales                                                      |
| Informes         | Consultas con nombres de los 13 formatos, filtros de fecha en eventos, búsqueda, CSV para Excel e impresión/PDF del navegador |
| Seguridad        | Auth, permisos de escritura por rol, aislamiento por granja, RLS de lectura, auditoría e idempotencia                         |

Las consultas de las 13 planillas son resúmenes funcionales y todavía no reproducen cada casilla o la maquetación exacta del papel. Los detalles completos de los formularios quedan en `events.details`.

## Reglas de operación

- Los lotes representan grupos; las fichas individuales representan reproductores y reemplazos. No registrar los mismos animales simultáneamente como reproductores y dentro de un lote.
- Unidades base explícitas: alimento en kg; medicamentos/vacunas en ml, dosis o unidad según el producto. Los bultos se convierten a kg antes de registrar. No se presupone el peso de un bulto.
- Las cantidades de animales son enteros. Cantidades de inventario y pesos admiten hasta tres decimales; dinero y precios de entrada, dos.
- El costo de alimento consumido se asigna al lote. No se crea otro egreso de caja, porque la compra ya generó el movimiento financiero.
- La apertura de lote permite asignar su costo inicial sin crear otra compra/egreso de caja. Para registrar el pago real debe usarse el gasto correspondiente, evitando asignar ese costo dos veces al lote.
- Los movimientos se ingresan en orden de fecha para cada lote y reproductor. No se admiten operaciones futuras: para eso está el calendario. No hay importación masiva histórica todavía.
- Registrar un pesaje actualizado antes de una salida cuyo peso exceda el último peso total disponible.
- Las adopciones conservan la población total entre camadas. Los destetes trasladan la camada completa a precebo, liberan a la hembra y completan su actividad de destete.
- El control de nacimiento detalla lechones de una camada existente; no vuelve a sumar animales.
- Un servicio proyecta un parto según los días configurados en la granja. Son fechas de planificación, no recomendaciones clínicas.
- Ganancia de lote: peso actual + peso de salidas - peso inicial, ajustando el peso entrante/saliente por adopciones. Conversión: consumo registrado / ganancia positiva. No se calcula una conversión sin ganancia o consumo.
- El balance registrado no equivale a utilidad realizada. No confundir egresos por compras, inventario todavía disponible y costos asignados a lotes.
- Los administradores pueden anular o corregir operaciones con motivo obligatorio. Se revierten conjuntamente los cambios de población, inventario y cuentas; una operación posterior dependiente bloquea la corrección. El original permanece como anulado. El diario comienza al instalar la ampliación: los registros anteriores no admiten reversión automática.

## Roles

El dueño y un único **Administrador de granja** tienen acceso completo a los módulos, equipo y auditoría. El dueño nombra o reemplaza al administrador adicional. Los trabajadores tienen únicamente los accesos seleccionados por casillas. Registrar incluye consultar ese módulo. El permiso de informes habilita las consultas de producción, inventario y finanzas, tal como explica su casilla.

| Rol                     | Escritura                                                    |
| ----------------------- | ------------------------------------------------------------ |
| Dueño (`Administrador`) | Acceso completo; protege y asigna al administrador adicional |
| Administrador de granja | Acceso completo; administra trabajadores y sus permisos      |
| Trabajador (`Operario`) | Consultas y registros autorizados mediante casillas          |

Los permisos se guardan en `porcigestion.members.permissions` / `MiembroGranja.permisos`. El backend los vuelve a leer antes de cada operación; no confía en el rol ni en permisos enviados por el navegador. RLS limita también las consultas por granja, módulo y tipo de evento, y prohíbe escrituras directas. Un trabajador solo recibe su propia membresía. Los dos administradores pueden consultar el equipo y la auditoría. Las referencias mínimas que necesita un formulario (identificadores, nombres, ubicaciones y existencias) se consultan en el servidor sin entregar las tablas completas de módulos no autorizados. El inicio de un trabajador muestra sus módulos asignados, sin totales globales calculados con datos parciales.

`db:migrate` instala equipo, áreas, lotes y el diario de correcciones. La ampliación operativa agrega membresías activas, un único administrador adicional activo, protección del dueño y RLS para sesiones desactivadas. `db:check` verifica las migraciones con rollback. El antiguo comando `db:migrate:team` delega en el instalador completo para conservar las políticas nuevas.

## Arquitectura

La aplicación es un monolito modular con capas internas por funcionalidad. El frontend, el backend y los contratos se mantienen separados en el mismo despliegue Next.js.

- `backend/modules/<funcionalidad>/controller`: peticiones y respuestas HTTP propias.
- `backend/modules/<funcionalidad>/service`: operaciones y lógica de aplicación, sin SQL ni HTTP.
- `backend/modules/<funcionalidad>/repository/contracts.ts`: contratos de acceso a datos cuando se necesitan.
- `backend/modules/<funcionalidad>/dto`: esquemas nombrados y tipos de entrada utilizados por controlador y servicio.
- `backend/modules/<funcionalidad>/domain`: reglas puras del negocio cuando corresponde.
- `backend/modules/<funcionalidad>/repository/postgres` y `repository/prisma`: implementaciones de persistencia.
- `backend/modules/<funcionalidad>/public.ts`: API disponible para otros módulos.
- `backend/infrastructure/composition`: construcción e inyección de dependencias.
- `backend/shared`: unidad de trabajo, identidad, valores y traducción de errores a HTTP.
- `shared/contracts/commands`: DTOs de entrada independientes de formularios.
- `frontend/features/<funcionalidad>`: pantallas, formularios, hooks y servicios propios.
- `frontend/components`: átomos, moléculas, organismos y plantillas reutilizables.

Las escrituras tienen rutas concretas, como `/api/commerce/purchases`, `/api/commerce/sales` y `/api/team/workers`. El catálogo tipado `shared/contracts/operation-routes.ts` conecta al frontend con cada controlador. Los cuerpos contienen `{requestId, payload}` y no seleccionan otra operación. Se conserva una sola transacción entre módulos, con autorización, bloqueo por granja, idempotencia y auditoría comunes.

Hay consultas paginadas por funcionalidad: `page`, `pageSize` (25 por defecto, máximo 100) y filtros `from` / `to` para registros con fecha. Mantienen RLS y obtienen la granja de la sesión. La interfaz actual sigue usando `GET /api/workspace` para indicadores y selectores; sus tablas todavía no consumen la paginación nueva. El panel general utiliza `/api/platform/farms`. Las rutas anteriores `/api/farm` y `/api/platform` se retiraron y los clientes del frontend se actualizaron.

Las pruebas impiden dependencias privadas entre módulos, ciclos, SQL en servicios, persistencia directa en controladores e importaciones de infraestructura desde el dominio. La guía completa, los límites de cada capa y el procedimiento para añadir funcionalidades están en [ARCHITECTURE.md](ARCHITECTURE.md).

El modelo integrado de áreas, lotes y corrales conserva Prisma 7.10.1. La operación utiliza repositorios PostgreSQL en transacciones; las consultas Prisma de áreas tienen autorización propia. El esquema incluye operaciones y cambios inmutables para las correcciones. El instalador conserva comprobantes de migración en `porcigestion.schema_migrations`. Ver [prisma/README.md](prisma/README.md).

## Verificación

```powershell
npm.cmd run check
npm.cmd run test:integration
npm.cmd run build
```

`check` ejecuta ESLint, reglas, casos de uso, pruebas de arquitectura, renderizado de pantallas, autenticación y TypeScript. `test:integration` comprueba la operación existente, las correcciones y Prisma contra la base configurada, en orden. Todas las suites revierten sus datos temporales y dejan el esquema como estaba. `build` genera el cliente Prisma y compila Next.js.

Se verificaron compras, inventario, consumo y costos, reversión ante existencias insuficientes, mortalidad, ventas, facturas repetidas, reintentos, capacidad, ciclo reproductivo, abonos, asignación de trabajadores, dos administradores por granja, permisos por casillas y aislamiento con RLS. Las pruebas de arquitectura comprueban también la independencia del dominio, las APIs públicas entre módulos y la ausencia de ciclos de ejecución.

La comprobación HTTP local verifica que `/` y `/plataforma` carguen y que las APIs de espacio de trabajo, animales, compras, equipo y plataforma respondan 401 sin una sesión. Las pruebas automatizadas no sustituyen la validación de los flujos de captura con los trabajadores y las planillas diligenciadas de la granja.

## Despliegue previsto en Vercel

El repositorio es una aplicación Next.js con servidor. Configurar en Vercel las variables de conexión, Auth, clave privada y `PLATFORM_ADMIN_USER_IDS` documentadas arriba. Usar la conexión de pool de Supabase para `DATABASE_URL`, ejecutar las migraciones instaladas y desplegar con `npm run build`. Configurar la URL de producción y las URLs de redirección permitidas en Supabase Auth. No subir `.env` ni credenciales al repositorio. No se realizó un despliegue de producción durante la refactorización.

## Ampliaciones funcionales pendientes

La refactorización conserva la operación existente. Las siguientes ampliaciones requieren trabajo funcional adicional:

1. Ejecutar la aceptación con el dueño y un trabajador, incluyendo acceso, recuperación de contraseña y uso en computador y celular. La guía está en `docs/OPERACION.md`; las pruebas automáticas no acreditan esa aceptación.
2. Publicar en el alojamiento definitivo, configurar el monitor y conservar respaldos y clave fuera de este computador. `/api/system/health` entrega el estado de preparación del servidor sin mostrar datos privados.
3. Ampliar la edición de catálogos ya utilizados y definir la regularización de registros anteriores al diario. Las anulaciones y correcciones auditadas nuevas y la desactivación de integrantes ya están implementadas.
4. Ampliar maternidad: consumo individual de la hembra, condición corporal, atención del parto, tratamientos por lechón e identificación individual ampliada.
5. Completar todas las columnas de los formatos físicos: saldos y consumos diarios, semanales y acumulados, detalle por fase y reportes por periodo con exportación XLSX/PDF nativa.
6. Soportar partidas con vencimientos independientes, múltiples bodegas, ajustes autorizados, devoluciones y traslados parciales de animales. El modelo de áreas, corrales y un lote abierto por corral está integrado.
7. Crear protocolos sanitarios configurables por el veterinario con sus tareas derivadas. Actualmente existen aplicaciones y actividades programadas.
8. Configurar almacenamiento privado por granja para documentos y fotografías.
9. Completar costos de cierre de lote, costo por kilogramo vendido, utilidad realizada y conciliación de caja.
