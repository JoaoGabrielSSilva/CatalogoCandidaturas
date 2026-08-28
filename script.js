(function(){
  const STORAGE_KEY = 'dossie-candidaturas-v1';
  const COUNTER_KEY = 'dossie-candidaturas-counter-v1';
  const REJECTED_KEY = 'dossie-candidaturas-rejeitadas-count-v1';
  const LINKS_KEY = 'dossie-links-v1';
  const VAULT_KEY = 'dossie-perfil-v1';
  const FIELDS_KEY = 'dossie-perfil-campos-v1';
  const STAGES = ['Enviada','Em análise','Entrevista','Teste técnico','Proposta'];

  const DEFAULT_LINKS = [
    { id:'default-linkedin', label:'LinkedIn', url:'https://www.linkedin.com/jobs/' },
    { id:'default-indeed', label:'Indeed', url:'https://www.indeed.com.br/' },
    { id:'default-infojobs', label:'InfoJobs', url:'https://www.infojobs.com.br/' },
    { id:'default-horadf', label:'Hora do DF', url:'https://www.google.com/search?q=Hora+do+DF+vagas+de+emprego' }
  ];

  const VAULT_FIELDS = [
    { key:'nome', label:'Nome completo', type:'input'},
    { key:'email', label:'E-mail', type:'input', placeholder:'seuemail@exemplo.com' },
    { key:'telefone', label:'Telefone / WhatsApp', type:'input', placeholder:'(61) 9xxxx-xxxx' },
    { key:'cidade', label:'Cidade / Localização', type:'input'},
    { key:'linkedin', label:'LinkedIn', type:'input', placeholder:'https://linkedin.com/in/...' },
    { key:'portfolio', label:'Portfólio / GitHub', type:'input', placeholder:'https://...' },
    { key:'curriculo', label:'Link do currículo (PDF)', type:'input', placeholder:'https://drive.google.com/...' },
    { key:'pretensao', label:'Pretensão salarial', type:'input', placeholder:'Ex: R$ 4.500 ou a combinar' },
    { key:'disponibilidade', label:'Disponibilidade', type:'input', placeholder:'Ex: imediata / 30 dias' },
    { key:'habilidades', label:'Principais habilidades', type:'textarea', placeholder:'React, Node.js, edição de vídeo...' },
    { key:'resumo', label:'Resumo / objetivo profissional', type:'textarea', placeholder:'Texto curto para carta de apresentação...' }
  ];

  let apps = load(STORAGE_KEY, []);
  let links = load(LINKS_KEY, null);
  if(!links){ links = DEFAULT_LINKS.slice(); save(LINKS_KEY, links); }
  let vault = load(VAULT_KEY, {});
  let vaultFields = load(FIELDS_KEY, null);
  if(!vaultFields){ vaultFields = VAULT_FIELDS.slice(); save(FIELDS_KEY, vaultFields); }
  let openAddSlot = null;

  let filter = 'todas';
  let confirmCallback = null;

  function load(key, fallback){
    try{
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    }catch(e){ return fallback; }
  }
  function save(key, value){
    localStorage.setItem(key, JSON.stringify(value));
  }
  function nextNumero(){
    let n = parseInt(localStorage.getItem(COUNTER_KEY) || '0', 10) + 1;
    localStorage.setItem(COUNTER_KEY, String(n));
    return n;
  }
  function bumpRejected(){
    let n = parseInt(localStorage.getItem(REJECTED_KEY) || '0', 10) + 1;
    localStorage.setItem(REJECTED_KEY, String(n));
    return n;
  }
  function getRejectedCount(){
    return parseInt(localStorage.getItem(REJECTED_KEY) || '0', 10);
  }

  function fmtDate(iso){
    if(!iso) return '';
    const [y,m,d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
  function escapeHtml(str){
    const div = document.createElement('div');
    div.textContent = str || '';
    return div.innerHTML;
  }
  function normalizeUrl(url){
    if(!url) return '';
    if(!/^https?:\/\//i.test(url)) return 'https://' + url;
    return url;
  }

  const grid = document.getElementById('grid');
  const emptyState = document.getElementById('empty-state');

  function render(){
    let list = apps.slice().sort((a,b)=> b.stage - a.stage || b.createdAt - a.createdAt);
    if(filter === 'ativa') list = list.filter(a=>a.status==='ativa');
    if(filter === 'aprovada') list = list.filter(a=>a.status==='aprovada');

    grid.innerHTML = '';
    emptyState.style.display = apps.length === 0 ? 'block' : 'none';

    if(apps.length > 0 && list.length === 0){
      grid.innerHTML = `<div class="empty" style="grid-column:1/-1;"><div class="icon">🔍</div><h3>Nada aqui ainda</h3><p>Nenhuma candidatura nesse filtro.</p></div>`;
    }

    list.forEach(app => grid.appendChild(renderCard(app)));
    renderStats();
  }

  function renderStats(){
    const ativas = apps.filter(a=>a.status==='ativa').length;
    const aprovadas = apps.filter(a=>a.status==='aprovada').length;
    const rejeitadas = getRejectedCount();
    const total = aprovadas + rejeitadas;
    document.getElementById('stat-ativas').textContent = ativas;
    document.getElementById('stat-aprovadas').textContent = aprovadas;
    document.getElementById('stat-taxa').textContent = total > 0 ? Math.round((aprovadas/total)*100) + '%' : '—';
  }

  function renderCard(app){
    const el = document.createElement('div');
    el.className = 'card status-' + app.status;
    el.dataset.id = app.id;

    const isAprovada = app.status === 'aprovada';
    const stageIndex = isAprovada ? STAGES.length - 1 : app.stage;

    let stepsHtml = '';
    STAGES.forEach((label, i)=>{
      const done = isAprovada;
      const filled = i <= stageIndex;
      let lineClass = '';
      if(i < STAGES.length - 1){
        if(done && i < stageIndex + 1) lineClass = 'line-done';
        else if(filled && i < stageIndex) lineClass = 'line-filled';
      }
      const dotClass = done ? 'done' : (filled ? 'filled' : '');
      const current = (!done && i === app.stage) ? 'current' : '';
      stepsHtml += `
        <div class="step ${lineClass} ${current}">
          <div class="dot ${dotClass}" data-stage="${i}" title="${label}"></div>
          <div class="step-label">${label}</div>
        </div>`;
    });

    const stampHtml = isAprovada ? `<div class="stamp">Aprovada</div>` : '';
    const notesId = 'notes-' + app.id;
    const linkHtml = app.link ? `· <a href="${escapeHtml(normalizeUrl(app.link))}" target="_blank" rel="noopener">ver vaga ↗</a>` : '';

    const actionsHtml = isAprovada ? '' : `
      <div class="card-actions">
        <button class="pill-btn pill-approve" data-action="approve">✓ Marcar aprovada</button>
        <button class="pill-btn pill-reject" data-action="reject">✕ Resposta negativa</button>
      </div>`;

    el.innerHTML = `
      ${stampHtml}
      <div class="card-top">
        <span class="numero">Processo Nº ${String(app.numero).padStart(3,'0')}</span>
        <button class="trash" data-action="delete" title="Excluir">🗑</button>
      </div>
      <h3 class="empresa">${escapeHtml(app.empresa)}</h3>
      <div class="meta">${escapeHtml(app.cargo || 'Cargo não informado')}</div>
      <div class="meta">${fmtDate(app.data)} ${linkHtml}</div>

      <div class="stepper">${stepsHtml}</div>
      <div class="stage-current">Etapa atual: <b>${isAprovada ? 'Processo aprovado' : STAGES[app.stage]}</b></div>

      <button class="notes-toggle" data-action="toggle-notes">${app.notas ? 'ver / editar notas' : '+ adicionar notas'}</button>
      <div class="notes-area" id="${notesId}">
        <textarea placeholder="Anotações sobre esse processo...">${escapeHtml(app.notas || '')}</textarea>
      </div>

      ${actionsHtml}
    `;

    el.querySelectorAll('.dot').forEach(dot=>{
      dot.addEventListener('click', ()=>{
        if(app.status !== 'ativa') return;
        app.stage = parseInt(dot.dataset.stage, 10);
        save(STORAGE_KEY, apps);
        render();
      });
    });

    el.querySelector('[data-action="delete"]').addEventListener('click', ()=>{
      openModal('Excluir candidatura?', `Isso vai remover "${app.empresa}" do seu dossiê permanentemente.`, ()=> removeApp(app.id, false));
    });

    el.querySelector('[data-action="toggle-notes"]').addEventListener('click', ()=>{
      document.getElementById(notesId).classList.toggle('open');
    });

    el.querySelector(`#${notesId} textarea`).addEventListener('change', (e)=>{
      app.notas = e.target.value;
      save(STORAGE_KEY, apps);
    });

    const approveBtn = el.querySelector('[data-action="approve"]');
    if(approveBtn){
      approveBtn.addEventListener('click', ()=>{
        app.status = 'aprovada';
        app.stage = STAGES.length - 1;
        save(STORAGE_KEY, apps);
        render();
      });
    }

    const rejectBtn = el.querySelector('[data-action="reject"]');
    if(rejectBtn){
      rejectBtn.addEventListener('click', ()=>{
        openModal('Registrar resposta negativa?', `O processo com "${app.empresa}" será arquivado e removido do dossiê.`, ()=> removeApp(app.id, true));
      });
    }

    return el;
  }

  function removeApp(id, wasRejected){
    const cardEl = grid.querySelector(`[data-id="${id}"]`);
    const finish = ()=>{
      apps = apps.filter(a=>a.id !== id);
      save(STORAGE_KEY, apps);
      if(wasRejected) bumpRejected();
      render();
    };
    if(cardEl){
      cardEl.classList.add('removing');
      setTimeout(finish, 320);
    } else {
      finish();
    }
  }

  const formPanel = document.getElementById('form-panel');
  const toggleFormBtn = document.getElementById('toggle-form');
  const cancelFormBtn = document.getElementById('cancel-form');
  const saveFormBtn = document.getElementById('save-form');

  toggleFormBtn.addEventListener('click', ()=>{
    formPanel.classList.toggle('open');
    if(formPanel.classList.contains('open')){
      document.getElementById('f-data').valueAsDate = new Date();
      document.getElementById('f-empresa').focus();
    }
  });
  cancelFormBtn.addEventListener('click', closeForm);

  function closeForm(){
    formPanel.classList.remove('open');
    ['f-empresa','f-cargo','f-link','f-notas'].forEach(id=> document.getElementById(id).value = '');
  }

  saveFormBtn.addEventListener('click', ()=>{
    const empresa = document.getElementById('f-empresa').value.trim();
    if(!empresa){
      document.getElementById('f-empresa').focus();
      document.getElementById('f-empresa').style.borderColor = 'var(--negative)';
      return;
    }
    const app = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2,7),
      numero: nextNumero(),
      empresa,
      cargo: document.getElementById('f-cargo').value.trim(),
      link: document.getElementById('f-link').value.trim(),
      data: document.getElementById('f-data').value || new Date().toISOString().slice(0,10),
      notas: document.getElementById('f-notas').value.trim(),
      stage: 0,
      status: 'ativa',
      createdAt: Date.now()
    };
    apps.push(app);
    save(STORAGE_KEY, apps);
    closeForm();
    render();
  });

  document.querySelectorAll('.tab').forEach(tab=>{
    tab.addEventListener('click', ()=>{
      document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
      tab.classList.add('active');
      filter = tab.dataset.filter;
      render();
    });
  });

  const chipsEl = document.getElementById('chips');
  const addLinkPanel = document.getElementById('add-link-panel');

  function renderChips(){
    chipsEl.innerHTML = '';
    links.forEach(link=>{
      const a = document.createElement('a');
      a.className = 'chip';
      a.href = normalizeUrl(link.url);
      a.target = '_blank';
      a.rel = 'noopener';
      a.innerHTML = `<span>${escapeHtml(link.label)}</span><span class="arrow">↗</span><span class="chip-x" data-id="${link.id}" title="Remover">✕</span>`;
      a.querySelector('.chip-x').addEventListener('click', (e)=>{
        e.preventDefault();
        e.stopPropagation();
        openModal('Remover site?', `"${link.label}" será removido da sua barra de busca de vagas.`, ()=>{
          links = links.filter(l=>l.id !== link.id);
          save(LINKS_KEY, links);
          renderChips();
        });
      });
      chipsEl.appendChild(a);
    });

    const addBtn = document.createElement('button');
    addBtn.className = 'chip chip-add';
    addBtn.type = 'button';
    addBtn.innerHTML = '<span>+ Adicionar site</span>';
    addBtn.addEventListener('click', ()=>{
      addLinkPanel.classList.toggle('open');
      if(addLinkPanel.classList.contains('open')) document.getElementById('link-nome').focus();
    });
    chipsEl.appendChild(addBtn);
  }

  document.getElementById('link-cancel').addEventListener('click', ()=>{
    addLinkPanel.classList.remove('open');
    document.getElementById('link-nome').value = '';
    document.getElementById('link-url').value = '';
  });

  document.getElementById('link-save').addEventListener('click', ()=>{
    const nome = document.getElementById('link-nome').value.trim();
    const url = document.getElementById('link-url').value.trim();
    if(!nome || !url){
      if(!nome) document.getElementById('link-nome').style.borderColor = 'var(--negative)';
      if(!url) document.getElementById('link-url').style.borderColor = 'var(--negative)';
      return;
    }
    links.push({ id:'custom-' + Date.now().toString(36), label:nome, url });
    save(LINKS_KEY, links);
    renderChips();
    document.getElementById('link-nome').value = '';
    document.getElementById('link-url').value = '';
    document.getElementById('link-nome').style.borderColor = '';
    document.getElementById('link-url').style.borderColor = '';
    addLinkPanel.classList.remove('open');
  });

  const vaultFieldsEl = document.getElementById('vault-fields');
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(msg){
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(()=> toastEl.classList.remove('show'), 1600);
  }

  function renderVault(){
    vaultFieldsEl.innerHTML = '';

    vaultFieldsEl.appendChild(renderDivider(0));

    vaultFields.forEach((f, idx)=>{
      const wrap = document.createElement('div');
      wrap.className = 'vault-field';
      const value = vault[f.id] || '';
      const control = f.type === 'textarea'
        ? `<textarea data-key="${f.id}" placeholder="${escapeHtml(f.placeholder || '')}">${escapeHtml(value)}</textarea>`
        : `<input data-key="${f.id}" type="text" placeholder="${escapeHtml(f.placeholder || '')}" value="${escapeHtml(value)}">`;
      wrap.innerHTML = `
        <div class="vault-field-label">
          <label>${escapeHtml(f.label)}</label>
          <button class="field-x" type="button" data-remove="${f.id}" title="Remover campo">✕</button>
        </div>
        <div class="vault-input-row">
          ${control}
          <button class="copy-btn" type="button" data-copy="${f.id}" title="Copiar">⧉</button>
        </div>`;
      vaultFieldsEl.appendChild(wrap);
      vaultFieldsEl.appendChild(renderDivider(idx + 1));
    });

    vaultFieldsEl.querySelectorAll('input,textarea').forEach(inp=>{
      inp.addEventListener('input', ()=>{
        vault[inp.dataset.key] = inp.value;
        save(VAULT_KEY, vault);
      });
    });

    vaultFieldsEl.querySelectorAll('.copy-btn').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const key = btn.dataset.copy;
        const val = vault[key] || '';
        if(!val){ showToast('Nada para copiar'); return; }
        navigator.clipboard.writeText(val).then(()=>{
          btn.classList.add('copied');
          showToast('Copiado!');
          setTimeout(()=> btn.classList.remove('copied'), 1000);
        }).catch(()=> showToast('Não foi possível copiar'));
      });
    });

    vaultFieldsEl.querySelectorAll('.field-x').forEach(btn=>{
      btn.addEventListener('click', ()=>{
        const id = btn.dataset.remove;
        const field = vaultFields.find(f=>f.id === id);
        if(!field) return;
        openModal('Remover campo?', `"${field.label}" e o valor salvo nele serão removidos do painel.`, ()=>{
          vaultFields = vaultFields.filter(f=>f.id !== id);
          delete vault[id];
          save(FIELDS_KEY, vaultFields);
          save(VAULT_KEY, vault);
          renderVault();
        });
      });
    });
  }

  function renderDivider(position){
    const div = document.createElement('div');
    div.className = 'field-divider';
    const isOpen = openAddSlot === position;
    div.innerHTML = `
      <button class="field-add-btn" type="button" title="Adicionar campo">+</button>
      <div class="field-add-form ${isOpen ? 'open' : ''}">
        <input type="text" class="new-field-label" placeholder="Nome da informação (ex: Idiomas)">
        <div class="field-type-toggle">
          <button type="button" class="type-opt active" data-type="input">Texto curto</button>
          <button type="button" class="type-opt" data-type="textarea">Texto longo</button>
        </div>
        <div class="field-add-actions">
          <button type="button" class="btn-secondary field-add-cancel">Cancelar</button>
          <button type="button" class="btn-primary field-add-confirm">Adicionar</button>
        </div>
      </div>`;

    const form = div.querySelector('.field-add-form');
    let chosenType = 'input';

    div.querySelector('.field-add-btn').addEventListener('click', ()=>{
      openAddSlot = (openAddSlot === position) ? null : position;
      renderVault();
      if(openAddSlot === position){
        const newDivider = vaultFieldsEl.children[position * 2];
        const input = newDivider ? newDivider.querySelector('.new-field-label') : null;
        if(input) input.focus();
      }
    });

    form.querySelectorAll('.type-opt').forEach(opt=>{
      opt.addEventListener('click', ()=>{
        form.querySelectorAll('.type-opt').forEach(o=>o.classList.remove('active'));
        opt.classList.add('active');
        chosenType = opt.dataset.type;
      });
    });

    form.querySelector('.field-add-cancel').addEventListener('click', ()=>{
      openAddSlot = null;
      renderVault();
    });

    form.querySelector('.field-add-confirm').addEventListener('click', ()=>{
      const labelInput = form.querySelector('.new-field-label');
      const label = labelInput.value.trim();
      if(!label){
        labelInput.style.borderColor = 'var(--negative)';
        return;
      }
      const newField = {
        id: 'custom-' + Date.now().toString(36),
        label,
        type: chosenType,
        placeholder: ''
      };
      vaultFields.splice(position, 0, newField);
      save(FIELDS_KEY, vaultFields);
      openAddSlot = null;
      renderVault();
    });

    return div;
  }

  const modalOverlay = document.getElementById('modal-overlay');
  const modalTitle = document.getElementById('modal-title');
  const modalBody = document.getElementById('modal-body');
  const modalConfirm = document.getElementById('modal-confirm');
  const modalCancel = document.getElementById('modal-cancel');

  function openModal(title, body, onConfirm){
    modalTitle.textContent = title;
    modalBody.textContent = body;
    confirmCallback = onConfirm;
    modalOverlay.classList.add('open');
  }
  function closeModal(){
    modalOverlay.classList.remove('open');
    confirmCallback = null;
  }
  modalCancel.addEventListener('click', closeModal);
  modalOverlay.addEventListener('click', (e)=>{ if(e.target === modalOverlay) closeModal(); });
  modalConfirm.addEventListener('click', ()=>{
    if(confirmCallback) confirmCallback();
    closeModal();
  });

  render();
  renderChips();
  renderVault();
})();
