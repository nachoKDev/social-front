# API para Frontend (Auth + Chat)

Base URL local: `http://localhost:8080`

Todas las respuestas siguen el formato:
```json
{
  "message": "Texto descriptivo",
  "code": "ERROR_O_SUCCESS_CODE",
  "data": { ... }          // solo en éxitos
}
```

Autenticación: usa el JWT emitido por la API como `Authorization: Bearer <token>` en REST y en el handshake de WebSocket (Socket.IO: `handshake.auth.token` o cabecera `Authorization`).

## Auth

### POST /api/auth/register
```json
{
  "email": "user@example.com",
  "first_name": "Ada",
  "last_name": "Lovelace",
  "password": "ClaveSegura1"
}
```
Respuesta 201:
```json
{
  "message": "Usuario registrado correctamente.",
  "code": "USER_REGISTERED",
  "data": {
    "user": { "id": 1, "uuid": "...", "email": "...", "first_name": "...", "last_name": "...", "created_at": "...", "updated_at": "..." },
    "token": "<JWT>",
    "expires_in": 3600
  }
}
```

### POST /api/auth/login
```json
{ "email": "user@example.com", "password": "ClaveSegura1" }
```
Respuesta 200 misma estructura que registro (`code`: `USER_AUTHENTICATED`).

## Salas (Rooms)

### POST /api/chat/rooms
Crear sala y añadir miembros (IDs numéricos del backend).
```json
{
  "name": "General",
  "members": [2, 3, 4]   // opcional, el creador se añade solo como admin
}
```
Respuesta 201:
```json
{
  "message": "Sala creada.",
  "code": "ROOM_CREATED",
  "data": {
    "room": { "id": "01HF...", "name": "General", "created_at": "2024-11-16T10:00:00+00:00" }
  }
}
```

### GET /api/chat/rooms
Lista salas donde el usuario actual es miembro.
Respuesta 200:
```json
{
  "message": "Salas cargadas.",
  "code": "ROOMS_LIST",
  "data": {
    "rooms": [
      { "id": "01HF...", "name": "General", "created_at": "..." },
      { "id": "01HG...", "name": "Soporte", "created_at": "..." }
    ]
  }
}
```

## Mensajes

### POST /api/chat/rooms/{roomId}/messages
`roomId` es el ULID de la sala. El backend valida membresía.
```json
{
  "room_id": "01HF...",   // redundante con la ruta, pero obligatorio en payload actual
  "body": "Hola a todos",
  "metadata": { "client_id": "123" }   // opcional
}
```
Respuesta 201:
```json
{
  "message": "Mensaje enviado.",
  "code": "MESSAGE_SENT",
  "data": {
    "message": {
      "id": "01MJ...",
      "room_id": "01HF...",
      "author_id": 1,
      "body": "Hola a todos",
      "metadata": { "client_id": "123" },
      "created_at": "2024-11-16T10:00:00+00:00"
    }
  }
}
```

### GET /api/chat/rooms/{roomId}/messages?limit=50&offset=0
Devuelve historial (ordenado desc).
```json
{
  "message": "Mensajes cargados.",
  "code": "MESSAGES_LIST",
  "data": {
    "messages": [
      {
        "id": "01MJ...",
        "room_id": "01HF...",
        "author_id": 1,
        "body": "Hola",
        "metadata": null,
        "created_at": "2024-11-16T10:00:00+00:00"
      }
    ]
  }
}
```

## Eventos en tiempo real (MicroChat)

- Conectar a WebSocket (puerto 8081) y enviar el JWT en el handshake.
- Eventos publicados desde la API a Redis `chat.events`:
  - `chat.message`: payload
    ```json
    {
      "roomId": "01HF...",
      "messageId": "01MJ...",
      "body": "Hola",
      "attachments": [],
      "metadata": {},
      "senderId": "1",
      "sentAt": "2024-11-16T10:00:00.000Z"
    }
    ```
  - `chat.system`: mensajes del sistema para la sala.
  - `notification`: canal `notification.events` (por usuario).
- El WebSocket reenvía al frontend los eventos `chat:message`, `chat:typing`, etc. según contrato de MicroChat.

## Errores comunes
- 401/403: token ausente o usuario no miembro de la sala (`ACCESS_DENIED`).
- 404: sala inexistente (`ROOM_NOT_FOUND`).
- 422: validaciones (`VALIDATION_ERROR`), por ejemplo nombre vacío o body vacío.

## Notas de implementación frontend
- Tras login, guarda el JWT y úsalo en HTTP y WebSocket.
- Crear sala: enviar name + miembros, guardar `id` ULID para joins.
- Enviar mensaje: usar `room_id` ULID y mostrar el mensaje al ACK HTTP; escuchar el mismo `messageId` cuando llegue en tiempo real para conciliar estado.
- Tiping/read/presence: usa los eventos definidos en MicroChat (`chat:typing`, `chat:read`, `presence:*`).
