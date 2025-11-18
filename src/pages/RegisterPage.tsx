import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authApi, RegisterPayload } from '../services/api';
import { useAuth } from '../state/auth';
import { AppLayout } from '../components/AppLayout';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState<RegisterPayload>({
    email: '',
    first_name: '',
    last_name: '',
    password: '',
  });
  const [serverError, setServerError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: RegisterPayload) => authApi.register(payload),
    onSuccess: (session) => {
      login(session);
      navigate('/main');
    },
    onError: (error: any) => setServerError(error?.message ?? 'No se pudo registrar'),
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);
    mutation.mutate(form);
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h1 style={{ margin: 0 }}>Crea tu perfil</h1>
            <p className="text-muted">Únete a la red profesional para conectar y chatear en directo.</p>
          </div>
          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14, gridTemplateColumns: '1fr 1fr' }}>
            <div className="form-group">
              <label className="label" htmlFor="first_name">Nombre</label>
              <input
                id="first_name"
                className="input"
                required
                value={form.first_name}
                onChange={(e) => setForm({ ...form, first_name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="label" htmlFor="last_name">Apellidos</label>
              <input
                id="last_name"
                className="input"
                required
                value={form.last_name}
                onChange={(e) => setForm({ ...form, last_name: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="label" htmlFor="email">Correo profesional</label>
              <input
                id="email"
                className="input"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="label" htmlFor="password">Contraseña</label>
              <input
                id="password"
                className="input"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <span className="text-muted">Mínimo 6 caracteres y al menos una mayúscula.</span>
            </div>
            {serverError && <div style={{ color: 'var(--danger)', fontWeight: 600, gridColumn: 'span 2' }}>{serverError}</div>}
            <div style={{ display: 'flex', gap: 12, gridColumn: 'span 2', alignItems: 'center' }}>
              <button className="btn btn-primary" type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Creando...' : 'Crear cuenta'}
              </button>
              <Link to="/login" className="btn btn-ghost">Ya tengo cuenta</Link>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
};
