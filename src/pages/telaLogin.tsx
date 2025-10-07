import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function TelaLogin() {
  const { login } = useAuth();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 80 }}>
      <h2>Login</h2>
      <input type="text" placeholder="Usuário" style={{ margin: 8, padding: 8 }} />
      <input type="password" placeholder="Senha" style={{ margin: 8, padding: 8 }} />
      <button style={{ margin: 8, padding: 8 }} onClick={login}>Entrar</button>
      <p>
        Não tem conta? <Link to="/cadastro">Cadastre-se</Link>
      </p>
    </div>
  );
}