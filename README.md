# Saldo Claro

Aplicación web para estudiantes universitarios que quieren distinguir sus saldos del dinero que ya tiene destino. La información se ingresa manualmente; la app no se conecta a bancos ni guarda números de tarjetas o credenciales bancarias.

## Tecnologías

- **React + TypeScript + Vite:** interfaz multipágina.
- **Almacenamiento del navegador:** acceso simulado por correo de prueba y presupuesto temporal por sesión.
- **Vercel:** alojamiento de la aplicación.

## Desarrollo local

En la raíz del repositorio ejecuta:

```sh
npm install
npm run dev
```

Abre [http://localhost:5173/auth/](http://localhost:5173/auth/) y usa un correo de prueba. Cada inicio de sesión o registro comienza con el onboarding para crear una cuenta bancaria o un beneficio. Los datos se mantienen al recargar la pestaña durante la sesión. Después de cerrar sesión, el siguiente acceso empieza con un resumen vacío.

Los gastos nuevos se descuentan del saldo registrado de su fuente y los ingresos nuevos se suman. Al pagar una cuenta, su monto sale del saldo registrado y de las cuentas pendientes. Si deshaces un pago registrado con este cálculo, se devuelve el monto al saldo. El saldo que ya tenías guardado se usa como punto de partida.

## Demo

La ruta [http://localhost:5173/demo/](http://localhost:5173/demo/) muestra una versión de muestra con datos ficticios, sin cuenta ni conexión a Supabase. Los cambios que se hacen en ella viven solo en la memoria del navegador y se pierden al recargar. Se llega desde el enlace "Ver demo" de la pantalla de acceso.

El demo está separado de la app real:

- `demo/index.html`: define la ruta `/demo/`.
- `src/demo/`: `main.tsx` (punto de entrada), `DemoPage.tsx` (página y datos ficticios) y `DemoPage.css`.
- Reutiliza solo los componentes de pantalla de `src/components/` y los tipos de `src/data.ts`; no usa `api/` ni `src/lib/supabase.ts`.

## Cómo leer el código

1. `src/pages/AuthPage.tsx` y `src/lib/local-session.ts`: acceso simulado.
2. `src/App.tsx` y `src/components/`: onboarding, pantalla principal y paneles.
3. `src/lib/local-budget.ts`: datos, movimientos y vencimientos en el navegador.

## Integración con Supabase

La integración de Supabase queda reservada para una próxima etapa. La versión con acceso simulado funciona sin variables de entorno. El repositorio conserva `api/`, `supabase/migrations/` y `docs/modelo-base-datos.md` como referencia.

Para probar la API por separado, inicia el stack de Supabase con `npm run supabase:start` y configura `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en `.env.local`. Vite sirve esas funciones en `/api/`; las pruebas de base de datos se ejecutan con `npx supabase test db`.

Las claves publicables pueden usarse en el navegador; las políticas RLS limitan las operaciones a los datos del usuario autenticado. No configures claves `secret` o `service_role` en el navegador ni en este proyecto.

## API

Todas las rutas de datos exigen una sesión Supabase válida en `Authorization: Bearer <access_token>`. La identidad se obtiene del token verificado, no de un ID de usuario enviado por la interfaz.

| Método | Ruta | Uso |
| --- | --- | --- |
| `GET` | `/api/dashboard` | Cargar fuentes, saldos, categorías, atajos, movimientos del mes en Chile y cuentas pendientes o próximas. |
| `POST` | `/api/sources` | Crear cuenta o beneficio con saldo inicial. |
| `POST` | `/api/balances` | Guardar una actualización de saldo. |
| `POST` | `/api/expenses` | Registrar un gasto rápido. |
| `POST` | `/api/incomes` | Registrar un ingreso de la fuente para el resumen mensual. |
| `POST` | `/api/bills` | Crear una cuenta puntual o mensual. |
| `PATCH` | `/api/bills` | Marcar una cuenta como pagada o pendiente (`billId` en el cuerpo). |
| `GET` | `/api/health` | Comprobar que la API local responde. |

Cada endpoint valida lo que envía el usuario, verifica la sesión y usa un cliente Supabase con el token del usuario, así las políticas RLS de la base limitan los datos a su dueño.


## Aplicar migraciones al proyecto remoto

La carpeta `supabase/migrations` es la fuente de verdad para la base local y la remota. Para preparar el proyecto remoto con el mismo historial:

1. Ejecuta `npx supabase login` y autentícate.
2. Enlaza este repositorio con tu proyecto usando `npx supabase link --project-ref TU_PROJECT_REF` (el identificador está en la URL del proyecto Supabase).
3. Ejecuta `npm run supabase:push:remote` para aplicar las migraciones pendientes.
4. Configura las variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` en Vercel Preview y Production; en remoto, las dos URL usan la Project URL.

Si ya ejecutaste la migración manualmente desde el SQL Editor remoto, no la vuelvas a aplicar a ciegas: el historial de migraciones puede requerir sincronización antes de usar `db push`. Vercel detecta las funciones en `api/` en proyectos Vite. [Documentación de Vercel](https://vercel.com/docs/frameworks/frontend/vite)
