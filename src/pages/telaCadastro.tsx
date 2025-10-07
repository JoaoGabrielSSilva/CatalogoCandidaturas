import React from 'react';
import { Link } from 'react-router-dom';

export default function TelaCadastro() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 80 }}>
      <h2>Cadastro</h2>
      <input type="text" placeholder="Usuário" style={{ margin: 8, padding: 8 }} />
      <input type="email" placeholder="Email" style={{ margin: 8, padding: 8 }} />
      <input type="password" placeholder="Senha" style={{ margin: 8, padding: 8 }} />
      <button style={{ margin: 8, padding: 8 }}>Cadastrar</button>
      <p>
        Já tem conta? <Link to="/">Entrar</Link>
      </p>
    </div>
  );
}
