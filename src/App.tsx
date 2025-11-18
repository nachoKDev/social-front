import { Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { MainPage } from './pages/MainPage';
import { ChatPage } from './pages/ChatPage';
import { useAuth } from './state/auth';

const Protected: React.FC<React.PropsWithChildren> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/main" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/main" element={(<Protected><MainPage /></Protected>)} />
      <Route
        path="/chat"
        element={(
          <Protected>
            <ChatPage />
          </Protected>
        )}
      />
      <Route path="*" element={<Navigate to="/main" replace />} />
    </Routes>
  );
};

export default App;
