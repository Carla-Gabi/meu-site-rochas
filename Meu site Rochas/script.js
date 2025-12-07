script.js
// Helpers
const qs = s => document.querySelector(s);
const getStorage = () => JSON.parse(localStorage.getItem('samples_rochas') || '[]');
const setStorage = v => localStorage.setItem('samples_rochas', JSON.stringify(v));

// Elements
const form = qs('#sampleForm');
const nameEl = qs('#name');
const typeEl = qs('#type');
const locationEl = qs('#location');
const descriptionEl = qs('#description');
const imageInput = qs('#imageInput');
const previewWrap = qs('#previewWrap');
const samplesGrid = qs('#samplesGrid');
const searchEl = qs('#search');
const filterType = qs('#filterType');
const clearBtn = qs('#clearBtn');
const clearStorageBtn = qs('#clearStorage');
const exportBtn = qs('#exportBtn');
const importBtn = qs('#importBtn');
const importFile = qs('#importFile');
const formMode = qs('#formMode');

let editId = null;
let currentImageBase64 = null;

// Render samples
function render(filterText = '', filterTypeVal = ''){
  const data = getStorage();
  samplesGrid.innerHTML = '';
  const q = filterText.trim().toLowerCase();

  const list = data.filter(s => {
    if(filterTypeVal && s.type !== filterTypeVal) return false;
    if(!q) return true;
    return (s.name + ' ' + (s.location||'') + ' ' + (s.description||''))
      .toLowerCase()
      .includes(q);
  });

  if(list.length === 0){
    samplesGrid.innerHTML = '<div class="small" style="padding:12px">Nenhuma amostra encontrada.</div>';
    return;
  }

  list.reverse().forEach(s => {
    const el = document.createElement('div');
    el.className='sample';

    el.innerHTML = `
      ${s.image ? `<img src="${s.image}" alt="${s.name}"/>` :
        '<div style="height:140px;display:flex;align-items:center;justify-content:center;color:var(--muted)">Sem imagem</div>'}
      <div class="meta">
        <strong>${escapeHtml(s.name)}</strong>
        <div class="small">${escapeHtml(s.type)} • ${escapeHtml(s.location||'')}</div>
        <div style="margin-top:6px">${escapeHtml(s.description||'')}</div>
      </div>
      <div class="actions">
        <button data-id="${s.id}" class="editBtn">Editar</button>
        <button data-id="${s.id}" class="delBtn ghost">Excluir</button>
      </div>`;

    samplesGrid.appendChild(el);
  });

  samplesGrid.querySelectorAll('.delBtn').forEach(b =>
    b.addEventListener('click', e => {
      if(confirm('Excluir essa amostra?')) deleteSample(e.target.dataset.id);
    })
  );

  samplesGrid.querySelectorAll('.editBtn').forEach(b =>
    b.addEventListener('click', e => startEdit(e.target.dataset.id))
  );
}

function escapeHtml(str){
  return (str||'')
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;');
}

function saveSample(obj){
  const data = getStorage();

  if(obj.id){
    const idx = data.findIndex(x=>x.id===obj.id);
    if(idx>-1) data[idx] = obj;
  } else {
    obj.id = Date.now().toString();
    data.push(obj);
  }

  setStorage(data);
  render(searchEl.value, filterType.value);
}

function deleteSample(id){
  let data = getStorage();
  data = data.filter(x=>x.id!==id);
  setStorage(data);
  render(searchEl.value, filterType.value);
}

function startEdit(id){
  const data = getStorage();
  const s = data.find(x=>x.id===id);
  if(!s) return;

  editId = s.id;
  nameEl.value = s.name;
  typeEl.value = s.type;
  locationEl.value = s.location || '';
  descriptionEl.value = s.description || '';
  currentImageBase64 = s.image || null;

  previewWrap.innerHTML = currentImageBase64
    ? `<img src="${currentImageBase64}" style="width:100%;height:140px;object-fit:cover;border-radius:6px"/>`
    : 'Nenhuma imagem';

  formMode.textContent = 'Editando';
  window.scrollTo({top:0,behavior:'smooth'});
}

form.addEventListener('submit', e=>{
  e.preventDefault();

  const obj = {
    id: editId || null,
    name: nameEl.value.trim(),
    type: typeEl.value,
    location: locationEl.value.trim(),
    description: descriptionEl.value.trim(),
    image: currentImageBase64
  };

  if(!obj.name){
    alert('Digite um nome para a amostra.');
    return;
  }

  saveSample(obj);
  resetForm();
});

clearBtn.addEventListener('click', resetForm);

function resetForm(){
  editId=null;
  nameEl.value='';
  locationEl.value='';
  descriptionEl.value='';
  typeEl.value='Ígnea';
  imageInput.value='';
  currentImageBase64=null;
  previewWrap.innerHTML='Nenhuma imagem';
  formMode.textContent='Novo';
}

imageInput.addEventListener('change', ()=>{
  const file = imageInput.files[0];
  if(!file) return;

  const fr = new FileReader();
  fr.onload = ()=>{
    currentImageBase64 = fr.result;
    previewWrap.innerHTML =
      `<img src="${currentImageBase64}" style="width:100%;height:140px;object-fit:cover;border-radius:6px"/>`;
  };
  fr.readAsDataURL(file);
});

searchEl.addEventListener('input', ()=> render(searchEl.value, filterType.value));
filterType.addEventListener('change', ()=> render(searchEl.value, filterType.value));

clearStorageBtn.addEventListener('click', ()=>{
  if(confirm('Apagar todas as amostras? Esta ação não pode ser desfeita.')){
    localStorage.removeItem('samples_rochas');
    render();
  }
});

exportBtn.addEventListener('click', ()=>{
  const data = getStorage();
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = 'amostras_rochas.json';
  a.click();

  URL.revokeObjectURL(url);
});

importBtn.addEventListener('click', ()=> importFile.click());

importFile.addEventListener('change', ()=>{
  const f = importFile.files[0];
  if(!f) return;

  const fr = new FileReader();
  fr.onload = ()=>{
    try{
      const parsed = JSON.parse(fr.result);
      if(!Array.isArray(parsed)) throw new Error('Formato inválido');
      setStorage(parsed);
      render();
      alert('Importação concluída.');
    } catch(err){
      alert('Erro ao importar: ' + err.message);
    }
  };
  fr.readAsText(f);
});

// init
render();