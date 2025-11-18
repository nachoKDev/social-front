# social-front

Frontend React (Vite + TypeScript) para la red social estilo LinkedIn/Twitter. Incluye vistas de Login, Registro, Main (feed placeholder) y Chat en directo contra MicroChat (Socket.IO). Diseño claro y componente base listo para escalar.

## Stack
- React 18 + Vite + TypeScript
- React Router para navegación
- React Query para llamadas a API y estados de carga
- Axios como cliente HTTP con interceptor JWT
- Socket.IO client para MicroChat
- Nginx en producción (Docker multi-stage)

## Estructura
```
src/
  App.tsx             # Router + guard de rutas
  main.tsx            # Bootstrap con QueryClient y AuthProvider
  styles.css          # Estilos base claros y reutilizables
  components/         # Navbar, layout
  pages/              # Login, Register, Main, Chat
  services/           # api.ts (Axios + mocks), socket.ts
  state/              # auth.tsx (contexto + storage)
docker/nginx.conf     # SPA fallback
Dockerfile            # Build + serve en Nginx
```

## Variables de entorno (Vite)
Configúralas en un `.env` o exportadas al ejecutar:
- `VITE_API_BASE_URL` (ej: `http://localhost:8080` de Symfony API)
- `VITE_SOCKET_URL` (ej: `http://localhost:8081` de MicroChat)

## Scripts
- `npm install` (descargar dependencias)
- `npm run dev` (modo desarrollo en `http://localhost:3000`)
- `npm run build` (compilar a `dist`)
- `npm run preview` (sirve el build en `http://localhost:4173`)

## Desarrollo local
1) Instala dependencias: `npm install`.
2) Crea `.env` con `VITE_API_BASE_URL` y `VITE_SOCKET_URL`.
3) Levanta la API (`http://localhost:8080`) y MicroChat (`http://localhost:8081`).
4) Ejecuta `npm run dev` y abre `http://localhost:3000`.

## Docker
El puerto del frontend queda en `3000` para evitar colisiones con API (8080) y MicroChat (8081).

Build & run manual:
```bash
docker build -t social-front .
docker run -p 3000:80 \
  -e VITE_API_BASE_URL=http://host.docker.internal:8080 \
  -e VITE_SOCKET_URL=http://host.docker.internal:8081 \
  social-front
```

Con Compose (incluido `docker-compose.yml`):
```bash
docker compose up --build
```
Ajusta las variables anteriores si cambias puertos.

## Integración con API/MicroChat
- Autenticación usa `POST /api/auth/register` y `POST /api/auth/login`; se persiste `token` y `user` en localStorage (`social:session`).
- El chat abre un socket a `VITE_SOCKET_URL` enviando JWT en `auth.token` y cabecera `Authorization`. Suscribe a `chat:join`, envía `chat:message` y muestra `chat:typing`.
- El feed es un placeholder hasta disponer de endpoint; se dejaron mocks en `services/api.ts`.

## Próximos pasos sugeridos
- Conectar el feed y creación de publicaciones a los endpoints reales cuando estén listos.
- Añadir validaciones de formularios más ricas y mensajes de error por campo.
- Añadir tests de integración de hooks/servicios y verificación de socket mocks.
