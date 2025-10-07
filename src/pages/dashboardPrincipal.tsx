import React from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function DashboardPrincipal() {
  const { logout } = useAuth();
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 80 }}>
      <h2>Dashboard Principal</h2>
      <p>Bem-vindo ao sistema!</p>
      <button style={{ margin: 8, padding: 8 }} onClick={logout}>Sair</button>
    </div>
  );
}