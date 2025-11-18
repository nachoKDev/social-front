import { FormEvent, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { authApi, LoginPayload } from '../services/api';
import { useAuth } from '../state/auth';
import { AppLayout } from '../components/AppLayout';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState<LoginPayload>({ email: '', password: '' });
  const [serverError, setServerError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (payload: LoginPayload) => authApi.login(payload),
    onSuccess: (session) => {
      login(session);
      navigate('/main');
    },
    onError: (error: any) => {
      setServerError(error?.message ?? 'No se pudo iniciar sesión');
    },
  });

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);
    mutation.mutate(form);
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 520, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="card">
          <h1 style={{ margin: 0 }}>Bienvenido de vuelta</h1>
          <p className="text-muted">Accede con tus credenciales para continuar.</p>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="label" htmlFor="email">Correo</label>
              <input
                id="email"
                className="input"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-group">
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
            </div>
            {serverError && <div style={{ color: 'var(--danger)', fontWeight: 600 }}>{serverError}</div>}
            <button className="btn btn-primary" type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Verificando...' : 'Entrar'}
            </button>
          </form>
          <p className="text-muted">¿Aún no tienes cuenta? <Link to="/register">Crear cuenta</Link></p>
        </div>
      </div>
    </AppLayout>
  );
};
