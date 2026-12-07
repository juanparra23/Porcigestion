# Modelo y migraciones de PorciGestión

El proyecto conserva Prisma ORM y Prisma Client 7.10.1 con `@prisma/adapter-pg` 7.10.1, sobre PostgreSQL en Supabase.

## Modelo integrado

```text
Granja → Área → Corral → un Lote ABIERTO
                         ├── movimientos de animales
                         ├── pesajes completos
                         ├── mortalidades
                         └── detalles de venta
```

Un corral admite un lote abierto y conserva sus lotes cerrados. El área reúne sus corrales; no almacena otro saldo que pueda desactualizarse. La etapa del área determina la del corral. La edad inicial del lote se conserva en `initial_age_days` y el saldo cero cierra su ciclo.

Los repositorios operativos guardan entradas, mortalidades, adopciones entre lotes, pesajes y detalles de venta en las tablas del modelo, además de sus efectos de inventario, financieros y eventos. Los cambios de corral de un lote completo conservan su identidad y se registran como eventos de traslado y en el diario.

| Modelo                   | Tabla                  | Función                                     |
| ------------------------ | ---------------------- | ------------------------------------------- |
| `Area`                   | `areas`                | Etapa y agrupación de corrales              |
| `Corral`                 | `corrals`              | Área, capacidad y estado                    |
| `Lote`                   | `lots`                 | Saldo, pesos, edad, costos y ciclo          |
| `MovimientoLote`         | `livestock_movements`  | Entradas, salidas y reversos inmutables     |
| `PesajeLote`             | `lot_weighings`        | Población pesada y peso total               |
| `DetalleMortalidad`      | `mortality_details`    | Causa y sexo asociados a la baja            |
| `Venta` / `DetalleVenta` | `sales` / `sale_lines` | Venta y lote del que sale cada cantidad     |
| `MiembroGranja`          | `members`              | Cuenta, permisos y acceso activo            |
| `Operacion`              | `operations`           | Solicitud, responsable, estado y corrección |
| `CambioOperacion`        | `operation_changes`    | Estados anteriores y posteriores inmutables |
| `VersionEsquema`         | `schema_migrations`    | Comprobantes del instalador SQL             |

Los modelos y propiedades están en español. `@map` y `@@map` conservan los nombres físicos existentes. Las demás tablas de animales, granjas, eventos, productos, cuentas, tareas e inventario siguen mapeadas.

## Integridad

- UUID para las identidades operativas y claves compuestas por granja para impedir referencias entre granjas.
- Cantidades enteras; pesos con tres decimales y dinero con dos.
- Índice parcial `lots_one_open_per_corral` para un único lote abierto.
- Índice parcial `lots_live_code_key` para códigos vigentes. Un original anulado conserva su código y permite registrar la versión corregida.
- Capacidad, etapa, cierre con saldo cero y validez de pesajes comprobados también en PostgreSQL.
- Movimientos de animales inmutables. Su anulación genera un reverso que compensa el original.
- Miembros históricos conservados, con una membresía activa por cuenta y un administrador adicional activo por granja.
- Tablas protegidas con RLS, sin escritura directa de `anon` ni `authenticated`.
- Hechos anulados marcados con `voided`, excluidos de los saldos del servidor.

Los índices parciales, las políticas, los checks y los triggers se conservan en SQL porque Prisma no representa todas esas reglas. No eliminarlos al preparar una migración futura.

## Instalación y comprobación

```powershell
npm.cmd run orm:validate
npm.cmd run orm:generate
npm.cmd run db:check
npm.cmd run db:migrate
npm.cmd run test:integration
```

`db:check` ejecuta y revierte las migraciones; `db:migrate` las instala definitivamente. El instalador de `scripts/lib/migrations.mjs` reconoce el esquema existente, preserva los datos y registra comprobantes en `schema_migrations`. Si un archivo ya registrado cambia, se rechaza la ejecución: las evoluciones requieren otra migración.

La conversión de lotes rechaza datos ambiguos: lotes sin corral o más de un lote con animales en el mismo corral. No reparte ni elimina animales automáticamente.

Las copias de las migraciones están en `prisma/migrations/` y las ampliaciones generales en `supabase/migrations/`. El comando de instalación de esta aplicación es `db:migrate`. El historial propio de la CLI de Prisma no se registra automáticamente; reconciliarlo con el esquema instalado antes de usar `prisma migrate deploy` como alternativa. No ejecutar dos instaladores sobre una misma evolución sin esa reconciliación.

Las pruebas PostgreSQL, de correcciones y de Prisma usan transacciones externas y revierten sus datos y DDL. Funcionan tanto al verificar una ampliación nueva como sobre una base que ya la tiene instalada.

## Ubicación del código

- `schema.prisma`: modelo completo.
- `../prisma.config.ts` y `../prisma7.config.ts`: configuración y conexión de CLI.
- `../backend/infrastructure/database/prisma.ts`: cliente exclusivo del servidor.
- `../backend/modules/lots/repository/prisma/area-queries.ts`: consulta Prisma de áreas y membresía activa.
- `../backend/modules/lots/service/area-summary.ts`: autorización de esa consulta.
- `../backend/modules/lots/repository/postgres/lot.ts`: operaciones sobre lotes y corrales.
- `../backend/modules/records/service/reversal.ts`: reglas de corrección.
- `../backend/modules/records/repository/postgres/operations.ts`: acceso al diario y restauración transaccional.

Supabase conserva `auth.*` y las contraseñas. Prisma referencia sus usuarios mediante `UsuarioAuth`, sin crear cuentas ni administrar credenciales. Los objetos de Auth están declarados externos en la configuración. La copia cifrada de PorciGestión tampoco sustituye el respaldo de Auth.

El procedimiento de operación y recuperación está en [docs/OPERACION.md](../docs/OPERACION.md).
