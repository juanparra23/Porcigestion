# Operación y puesta en servicio

La aplicación trabaja con datos reales en Supabase. Esta guía reúne los procedimientos de acceso, corrección, respaldo y validación de la granja.

## Acceso y responsables

- El administrador de PorciGestión crea granjas y dueños desde `/plataforma`.
- El dueño crea al administrador adicional y a sus trabajadores desde Administración de usuarios.
- Un trabajador recibe únicamente los permisos seleccionados. Una cuenta puede tener una sola membresía activa por vez.
- Desactivar acceso conserva membresías, responsables e historial. El bloqueo se comprueba en cada operación y en las políticas RLS, incluso para sesiones ya abiertas.
- Reactivar al administrador adicional exige que no exista otro administrador activo. El dueño permanece protegido.

## Contraseñas sin correos

En Configuración, cada usuario puede cambiar su contraseña confirmando la actual. Después del cambio vuelve a iniciar sesión.

Cuando un trabajador pierde el acceso, el dueño o administrador usa Restablecer contraseña en su fila del equipo. Solo el dueño puede restablecer la del administrador adicional. La cuenta del dueño se recupera desde Restablecer contraseña en `/plataforma`, con la cuenta autorizada de PorciGestión.

La nueva contraseña requiere 10 caracteres y confirmación. Se entrega por un medio privado y no se guarda en eventos, auditorías ni en el diario de operaciones. Una interrupción se reintenta desde el mismo formulario; conservar los datos del intento hasta recibir confirmación.

La recuperación de la propia cuenta general de PorciGestión requiere el procedimiento del titular del proyecto Supabase. Ninguna cuenta pública puede restablecer una contraseña indicando únicamente un correo.

## Áreas, corrales y lotes

1. Crear un área de la etapa correspondiente: reemplazo, servicio, gestación, lactancia, precebo, levante, ceba o reproductores.
2. Crear los corrales con su área y capacidad. El área determina su etapa. Si se omite el área, se asigna la general de la etapa seleccionada.
3. Abrir un lote en un corral disponible, con cantidad, peso total, edad y costo inicial verificados.
4. Registrar consumos, pesajes, mortalidad y ventas en orden de fecha.
5. Cuando el saldo llega a cero, el lote se cierra y libera el corral para otro ciclo. Los lotes cerrados conservan su historial.

Hay un lote abierto por corral. Los traslados completos y los destetes necesitan un corral disponible de la etapa de destino. Una venta parcial conserva el saldo restante. Los lechones adoptados se trasladan entre camadas; no se crean nuevos animales por ese movimiento.

El parto crea la camada y ubica a la madre en su corral, comprobando capacidad para ambos. Las fichas individuales representan reproductores y reemplazos; no volver a registrar los mismos animales como integrantes adicionales de un lote.

## Anular y corregir

En el detalle de un evento o en Administración → Trazabilidad, elegir Anular / corregir. El servidor revisa primero si existen operaciones posteriores dependientes.

- Anular registro revierte sus efectos y exige un motivo de al menos 10 caracteres.
- Corregir datos abre el formulario original con sus datos. La anulación y la nueva versión se confirman juntas: si algo falla, se revierte el conjunto.
- Una compra afecta inventario y cuentas; un consumo afecta inventario y costo del lote; una venta afecta población, peso, ingresos y cuenta por cobrar. La corrección restaura conjuntamente los cambios registrados.
- Si una venta ya tiene abonos, primero se deben resolver esos abonos. Las dependencias y los cambios posteriores impiden sobrescribir estados nuevos.
- Los registros originales anulados permanecen en la base y se excluyen de saldos e indicadores. Los movimientos de animales se compensan con un reverso inmutable.
- Un reintento confirmado no duplica la corrección. Anular una versión corregida tampoco reactiva la versión errónea anterior.

El diario comienza al instalar esta ampliación. Los registros anteriores conservan su historial, pero no tienen estados anteriores suficientes para una reversión automática. El servidor los identifica y rechaza su anulación automática. Su regularización necesita revisión del responsable; no se deben borrar directamente en SQL.

Las cuentas y permisos se modifican con sus acciones de administración; no se anulan mediante el mecanismo productivo. Las correcciones de catálogos mediante su operación de alta están sujetas a las mismas dependencias. La edición general de catálogos ya utilizados sigue siendo una ampliación independiente.

## Copias cifradas

```powershell
npm.cmd run backup:create
npm.cmd run backup:verify -- ".backups/archivo.pgbackup"
```

La copia usa una transacción de lectura consistente, compresión y AES-256-GCM. Cada creación comprueba una restauración real en un esquema temporal con sus restricciones; al terminar se revierte ese esquema. También se rechaza una copia modificada o descifrada con otra clave.

Se utiliza `BACKUP_ENCRYPTION_KEY` si está configurada: 64 caracteres hexadecimales, exclusivamente privados. De lo contrario, la primera creación genera `.backups/encryption.key`. Archivos y clave están excluidos del repositorio. Conservar otra copia del archivo y de la clave en ubicaciones independientes del computador; comprobar la restauración periódicamente. Sin la clave original no se puede recuperar el archivo.

Este respaldo contiene las tablas de PorciGestión. Las cuentas y credenciales de Supabase Auth necesitan su respaldo independiente: la restauración requiere que existan los usuarios con los mismos identificadores.

Para una recuperación definitiva, preparar una base de destino con Auth recuperado y sin esquema `porcigestion`. Configurar su conexión privada en `RESTORE_DATABASE_URL` y ejecutar:

```powershell
npm.cmd run backup:restore -- ".backups/archivo.pgbackup"
```

El comando exige esa variable específica y rechaza un destino que ya tenga el esquema de la aplicación. Valida restricciones y cantidades antes de confirmar. No reemplaza la base operativa ni elimina tablas existentes. Después, validar el acceso y cambiar las conexiones del servidor al destino recuperado.

## Migraciones y publicación

```powershell
npm.cmd run check
npm.cmd run test:integration
npm.cmd run build
npm.cmd run backup:create
npm.cmd run db:check
npm.cmd run db:migrate
```

`db:check` aplica las migraciones dentro de una transacción y las revierte. `db:migrate` las instala definitivamente y registra sus comprobantes. Un lote sin corral o varios lotes activos en un mismo corral impiden convertir el modelo: resolver la distribución antes de reintentar. No se reasignan animales automáticamente.

El instalador de producción es `db:migrate`; la aplicación conserva SQL especializado para restricciones, políticas e historial. No editar un archivo ya registrado: añadir una migración nueva. El historial del instalador está en `porcigestion.schema_migrations`. Los archivos de Prisma conservan el modelo y las copias SQL; el historial propio de la CLI de Prisma requiere reconciliación antes de usar esa CLI como instalador alternativo.

Para publicar el servidor Next.js, configurar las variables privadas de conexión, autenticación y administración indicadas en README.md. Iniciar la compilación con `npm run start`. La ruta `/api/system/health` comprueba configuración y disponibilidad del esquema en cada petición y devuelve 503 cuando no está preparado. No muestra credenciales ni registros. Preparar un monitor del alojamiento para consultar esa ruta y revisar los errores del servidor.

## Validación con la granja

Realizar y firmar esta comprobación con el dueño y al menos un trabajador, usando una planilla diligenciada y los hechos reales del periodo:

| Comprobación                | Resultado esperado                                                        |
| --------------------------- | ------------------------------------------------------------------------- |
| Inicio de sesión y permisos | El dueño accede al equipo; el trabajador ve y registra solo sus módulos   |
| Censo inicial               | Cantidad y peso coinciden con el conteo del corral y la planilla          |
| Compra y consumo            | Existencia final = existencia anterior + compra − consumo                 |
| Parto y destete             | Camada, madre, cantidad, etapa y ubicación coinciden con la planilla      |
| Mortalidad                  | Disminuye únicamente el saldo del lote correspondiente                    |
| Venta parcial               | Conserva el resto del lote y genera la cuenta con el valor esperado       |
| Corrección                  | Se conserva el original; población, inventario y costos quedan corregidos |
| Desactivación               | Una sesión abierta del trabajador pierde el acceso operativo              |
| Respaldo                    | El archivo se descifra y supera la restauración de prueba                 |
| Celular                     | Los campos, selectores, mensajes y confirmaciones se usan con comodidad   |

Registrar fecha, responsables y diferencias encontradas. Mantener las planillas durante la validación y resolver las diferencias antes de declarar al sistema como único registro oficial. Las pruebas automáticas no acreditan esta aceptación humana.

Las consultas disponibles todavía no reproducen todas las casillas de los formatos físicos. Consumo individual de la madre, condición corporal, tratamientos individuales por lechón, partidas de bodega, traslados parciales y reportes de cierre completos requieren ampliaciones específicas.
