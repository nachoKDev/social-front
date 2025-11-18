import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AppLayout } from '../components/AppLayout';
import { useAuth } from '../state/auth';
import { createChatSocket } from '../services/socket';
import { chatApi, ChatMessage as ApiMessage, Room } from '../services/api';
import type { Socket } from 'socket.io-client';

 type UiMessage = {
  id: string;
  roomId: string;
  senderId: string | number;
  senderName: string;
  body: string;
  sentAt: string;
  isMine?: boolean;
};

 type TypingState = Record<string, boolean>;

export const ChatPage: React.FC = () => {
  const { session, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState<TypingState>({});

  const userName = useMemo(() => {
    if (!session) return 'Tú';
    return `${session.user.first_name} ${session.user.last_name}`.trim();
  }, [session]);

  const roomsQuery = useQuery({
    queryKey: ['rooms'],
    queryFn: () => chatApi.listRooms(),
    enabled: isAuthenticated,
  });

  const messagesQuery = useQuery({
    queryKey: ['rooms', selectedRoom, 'messages'],
    queryFn: () => chatApi.listMessages(selectedRoom as string),
    enabled: isAuthenticated && Boolean(selectedRoom),
  });

  useEffect(() => {
    if (roomsQuery.data && roomsQuery.data.length > 0 && !selectedRoom) {
      setSelectedRoom(roomsQuery.data[0].id);
    }
  }, [roomsQuery.data, selectedRoom]);

  useEffect(() => {
    if (messagesQuery.data && selectedRoom) {
      const mapped = messagesQuery.data.map((msg) => mapApiMessage(msg, userName, session?.user.id));
      setMessages(mapped);
    }
  }, [messagesQuery.data, selectedRoom, userName, session?.user.id]);

  useEffect(() => {
    if (!session?.token) return;

    const s = createChatSocket(session.token);
    setSocket(s);
    const currentUserId = session?.user.id != null ? String(session.user.id) : null;

    s.on('connect', () => {
      if (selectedRoom) {
        s.emit('chat:join', { roomId: selectedRoom });
      }
    });

    s.on('chat:message', (payload: any) => {
      setMessages((prev) => {
        const senderId = String(payload.senderId ?? '');
        const isMine = currentUserId !== null && senderId === currentUserId;
        const exists = prev.some((m) => m.id === payload.messageId);
        if (exists) return prev;
        return [
          ...prev,
          {
            id: payload.messageId ?? crypto.randomUUID?.() ?? Math.random().toString(36),
            roomId: payload.roomId,
            senderId,
            senderName: payload.senderName ?? (isMine ? userName : `Usuario ${senderId}`),
            body: payload.body,
            sentAt: payload.sentAt ?? new Date().toISOString(),
            isMine,
          },
        ];
      });
    });

    s.on('chat:typing', (payload: any) => {
      setTyping((prev) => ({ ...prev, [payload.senderId]: payload.isTyping }));
    });

    return () => {
      s.disconnect();
    };
  }, [session?.token, session?.user.id, selectedRoom]);

  useEffect(() => {
    if (!socket || !selectedRoom) return;
    socket.emit('chat:join', { roomId: selectedRoom });
    setMessages([]);
    setTyping({});
  }, [socket, selectedRoom]);

  const sendMutation = useMutation({
    mutationFn: async (body: string) => {
      if (!selectedRoom) throw new Error('Selecciona una sala');
      const clientId = crypto.randomUUID?.() ?? Math.random().toString(36);
      const message = await chatApi.sendMessage(selectedRoom, body, clientId);
      return { message, clientId };
    },
    onSuccess: ({ message }) => {
      const mapped = mapApiMessage(message, userName, session?.user.id);
      setMessages((prev) => {
        const exists = prev.some((m) => m.id === mapped.id);
        return exists ? prev : [...prev, mapped];
      });
    },
  });

  const handleSend = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim()) return;
    sendMutation.mutate(draft.trim());
    if (socket && selectedRoom) {
      socket.emit('chat:typing', { roomId: selectedRoom, isTyping: false });
    }
    setDraft('');
  };

  const handleTyping = (value: string) => {
    setDraft(value);
    if (socket && selectedRoom) {
      socket.emit('chat:typing', { roomId: selectedRoom, isTyping: value.length > 0 });
    }
  };

  if (!isAuthenticated || !session) {
    return (
      <AppLayout>
        <div className="card" style={{ maxWidth: 620, margin: '60px auto' }}>
          <h2>Necesitas iniciar sesión</h2>
          <p className="text-muted">Accede para usar el chat en tiempo real.</p>
        </div>
      </AppLayout>
    );
  }

  const someoneTyping = Object.values(typing).some(Boolean);
  const rooms = roomsQuery.data ?? [];

  return (
    <AppLayout>
      <div className="card" style={{ marginBottom: 16 }}>
        <h1 style={{ margin: 0 }}>Chat en directo</h1>
        <p className="text-muted">Conectado contra MicroChat (Socket.IO) usando tu token JWT.</p>
      </div>
      <div className="chat-wrapper">
        <div className="surface chat-sidebar">
          <h3>Salas</h3>
          {roomsQuery.isLoading && <div className="text-muted">Cargando salas...</div>}
          {!roomsQuery.isLoading && rooms.length === 0 && (
            <div className="text-muted">No hay salas. Crea una sala en la API y recarga.</div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rooms.map((room: Room) => (
              <button
                key={room.id}
                className={`btn ${selectedRoom === room.id ? 'btn-primary' : 'btn-ghost'}`}
                style={{ justifyContent: 'flex-start' }}
                onClick={() => setSelectedRoom(room.id)}
              >
                #{room.name}
              </button>
            ))}
          </div>
        </div>
        <div className="surface" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="chat-messages">
            {messagesQuery.isLoading && <div className="text-muted">Cargando mensajes...</div>}
            {!messagesQuery.isLoading && messages.length === 0 && (
              <div className="text-muted">No hay mensajes todavía. Escribe para romper el hielo.</div>
            )}
            {messages.map((msg) => (
              <div key={msg.id} className={`message ${msg.isMine ? 'me' : ''}`}>
                <div style={{ fontWeight: 600 }}>{msg.senderName}</div>
                <div>{msg.body}</div>
                <div className="message-meta">{new Date(msg.sentAt).toLocaleTimeString()}</div>
              </div>
            ))}
          </div>
          {someoneTyping && <div className="text-muted" style={{ fontSize: 12 }}>Alguien está escribiendo...</div>}
          <form className="form-inline" onSubmit={handleSend}>
            <input
              className="input"
              placeholder={selectedRoom ? 'Escribe un mensaje' : 'Selecciona una sala'}
              value={draft}
              onChange={(e) => handleTyping(e.target.value)}
              disabled={!selectedRoom || sendMutation.isPending}
            />
            <button className="btn btn-primary" type="submit" disabled={!selectedRoom || sendMutation.isPending}>
              {sendMutation.isPending ? 'Enviando...' : 'Enviar'}
            </button>
          </form>
        </div>
      </div>
    </AppLayout>
  );
};

const mapApiMessage = (msg: ApiMessage, currentUserName: string, currentUserId?: string | number): UiMessage => ({
  id: msg.id,
  roomId: msg.room_id,
  senderId: msg.author_id,
  senderName: String(msg.author_id) === String(currentUserId ?? '') ? currentUserName : `Usuario ${msg.author_id}`,
  body: msg.body,
  sentAt: msg.created_at,
  isMine: String(msg.author_id) === String(currentUserId ?? ''),
});
