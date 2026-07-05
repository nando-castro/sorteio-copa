const STORAGE_KEY = 'bolaoSelecao_v1';

const defaultPlayers = [
  'Alisson', 'Bento', 'Ederson', 'Danilo', 'Éder Militão', 'Gabriel Magalhães',
  'Guilherme Arana', 'Marquinhos', 'Vanderson', 'Wendell', 'André', 'Andreas Pereira',
  'Bruno Guimarães', 'Douglas Luiz', 'Gerson', 'Lucas Paquetá', 'Endrick',
  'Gabriel Martinelli', 'Raphinha', 'Rodrygo', 'Savinho', 'Vinicius Júnior'
];

const countries = {
  'África do Sul': '🇿🇦', 'Alemanha': '🇩🇪', 'Arábia Saudita': '🇸🇦', 'Argentina': '🇦🇷',
  'Austrália': '🇦🇺', 'Áustria': '🇦🇹', 'Bélgica': '🇧🇪', 'Bolívia': '🇧🇴', 'Canadá': '🇨🇦',
  'Chile': '🇨🇱', 'China': '🇨🇳', 'Colômbia': '🇨🇴', 'Coreia do Sul': '🇰🇷', 'Costa Rica': '🇨🇷',
  'Croácia': '🇭🇷', 'Dinamarca': '🇩🇰', 'Egito': '🇪🇬', 'Equador': '🇪🇨', 'Espanha': '🇪🇸',
  'Estados Unidos': '🇺🇸', 'França': '🇫🇷', 'Gana': '🇬🇭', 'Holanda': '🇳🇱', 'Inglaterra': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'Irã': '🇮🇷', 'Itália': '🇮🇹', 'Japão': '🇯🇵', 'Marrocos': '🇲🇦', 'México': '🇲🇽',
  'Nigéria': '🇳🇬', 'Noruega': '🇳🇴', 'Nova Zelândia': '🇳🇿', 'Panamá': '🇵🇦', 'Paraguai': '🇵🇾',
  'Peru': '🇵🇪', 'Polônia': '🇵🇱', 'Portugal': '🇵🇹', 'Qatar': '🇶🇦', 'Senegal': '🇸🇳',
  'Sérvia': '🇷🇸', 'Suécia': '🇸🇪', 'Suíça': '🇨🇭', 'Tunísia': '🇹🇳', 'Turquia': '🇹🇷',
  'Ucrânia': '🇺🇦', 'Uruguai': '🇺🇾', 'Venezuela': '🇻🇪'
};

let state = loadState();
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const form = $('#participantForm');
const nameInput = $('#personName');
const brazilInput = $('#brazilScore');
const opponentInput = $('#opponentScore');
const editingInput = $('#editingId');
const playersInput = $('#playerNames');
const opponentNameInput = $('#opponentName');

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.participants)) {
      return {
        participants: saved.participants,
        playersText: typeof saved.playersText === 'string' ? saved.playersText : defaultPlayers.join('\n'),
        assignments: saved.assignments && typeof saved.assignments === 'object' ? saved.assignments : {},
        opponentName: typeof saved.opponentName === 'string' ? saved.opponentName : '',
        scorePrize: Number(saved.scorePrize) || 0,
        firstGoalPrize: Number(saved.firstGoalPrize) || 0,
        gameResult: saved.gameResult && typeof saved.gameResult === 'object' ? saved.gameResult : null
      };
    }
  } catch (error) {
    console.warn('Não foi possível ler os dados salvos.', error);
  }
  return { participants: [], playersText: defaultPlayers.join('\n'), assignments: {}, opponentName: '', scorePrize: 0, firstGoalPrize: 0, gameResult: null };
}

function normalized(value) {
  return String(value || '').trim().toLocaleLowerCase('pt-BR');
}

function getOpponentFlag() {
  const country = Object.keys(countries).find(name => normalized(name) === normalized(state.opponentName));
  return country ? countries[country] : '🏳️';
}

function opponentLabel() {
  return state.opponentName.trim() || 'Adversário';
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function renderOpponent() {
  opponentNameInput.value = state.opponentName;
  $('#opponentFlag').textContent = getOpponentFlag();
}

function renderPrizes() {
  $('#scorePrize').value = state.scorePrize || '';
  $('#firstGoalPrize').value = state.firstGoalPrize || '';
}

function renderGameResult() {
  const result = state.gameResult;
  $('#finalBrazilScore').value = result ? result.brazilScore : '';
  $('#finalOpponentScore').value = result ? result.opponentScore : '';
  $('#officialFirstScorer').value = result ? result.firstScorer : '';
  $('#scorerList').innerHTML = getPlayers().map(name => `<option value="${escapeHTML(name)}"></option>`).join('');
  renderWinners();
}

function renderWinnerNames(element, people, emptyMessage) {
  element.innerHTML = people.length
    ? people.map(person => `<span class="winner-name">${escapeHTML(person.name)}</span>`).join('')
    : `<span class="no-winner">${emptyMessage}</span>`;
}

function renderWinners() {
  const section = $('#winnersSection');
  if (!state.gameResult) {
    section.classList.add('hidden');
    return;
  }
  section.classList.remove('hidden');
  const result = state.gameResult;
  const scoreWinners = state.participants.filter(person =>
    person.brazilScore === result.brazilScore && person.opponentScore === result.opponentScore
  );
  const goalWinners = result.firstScorer ? state.participants.filter(person =>
    (state.assignments[person.id] || []).some(player => normalized(player) === normalized(result.firstScorer))
  ) : [];
  $('#scorePrizeDisplay').textContent = formatMoney(state.scorePrize);
  $('#goalPrizeDisplay').textContent = formatMoney(state.firstGoalPrize);
  renderWinnerNames($('#scoreWinners'), scoreWinners, 'Ninguém acertou o placar.');
  renderWinnerNames($('#goalWinners'), goalWinners, result.firstScorer ? 'O jogador do primeiro gol não foi sorteado.' : 'O Brasil não marcou gol.');
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getPlayers() {
  const seen = new Set();
  return playersInput.value.split(/\r?\n/).map(name => name.trim()).filter(name => {
    const normalized = name.toLocaleLowerCase('pt-BR');
    if (!name || seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
}

function escapeHTML(value) {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

function renderParticipants() {
  const list = $('#participantList');
  const isEmpty = state.participants.length === 0;
  $('#emptyParticipants').classList.toggle('hidden', !isEmpty);
  $('#participantTotal').textContent = state.participants.length;
  list.innerHTML = state.participants.map((person, index) => `
    <article class="participant-row">
      <div class="participant-index">${String(index + 1).padStart(2, '0')}</div>
      <div class="participant-info"><strong>${escapeHTML(person.name)}</strong><span>Palpite registrado</span></div>
      <div class="score-pill">🇧🇷 ${person.brazilScore} × ${person.opponentScore} ${getOpponentFlag()}</div>
      <div class="icon-actions">
        <button class="icon-button" type="button" data-action="edit" data-id="${person.id}" title="Editar ${escapeHTML(person.name)}" aria-label="Editar">✎</button>
        <button class="icon-button" type="button" data-action="remove" data-id="${person.id}" title="Excluir ${escapeHTML(person.name)}" aria-label="Excluir">×</button>
      </div>
    </article>`).join('');
  updateCapacity();
  renderResults();
}

function updateCapacity() {
  const count = getPlayers().length;
  const needed = state.participants.length * 2;
  const enough = count >= needed;
  $('#playerCount').textContent = `${count} jogador${count === 1 ? '' : 'es'}`;
  const capacity = $('#capacityMessage');
  capacity.classList.toggle('error', !enough && needed > 0);
  capacity.textContent = needed === 0
    ? 'Cadastre participantes para calcular a quantidade necessária.'
    : enough ? `Tudo certo: ${needed} nomes serão usados e ${count - needed} ficarão de fora.`
      : `Faltam ${needed - count} jogador(es): são necessários ${needed} para este sorteio.`;
  $('#drawButton').disabled = !state.participants.length || !enough;
}

function renderResults() {
  const validAssignments = state.participants.filter(person => Array.isArray(state.assignments[person.id]));
  const hasResults = validAssignments.length > 0;
  $('#resultsSection').classList.toggle('hidden', !hasResults);
  $('#clearDraw').disabled = !hasResults;
  $('#resultsGrid').innerHTML = validAssignments.map((person, index) => {
    const names = state.assignments[person.id];
    return `<article class="result-card" data-number="${index + 1}">
      <div class="result-person">${escapeHTML(person.name)}</div>
      <div class="result-score">Palpite: 🇧🇷 Brasil ${person.brazilScore} × ${person.opponentScore} ${getOpponentFlag()} ${escapeHTML(opponentLabel())}</div>
      <div class="players"><div class="player">${escapeHTML(names[0])}</div><div class="player">${escapeHTML(names[1])}</div></div>
    </article>`;
  }).join('');
  renderWinners();
}

function resetForm() {
  form.reset();
  editingInput.value = '';
  $('#submitButton').textContent = 'Adicionar ao bolão';
  $('#cancelEdit').classList.add('hidden');
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) return;
  const duplicate = state.participants.some(p => p.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR') && p.id !== editingInput.value);
  if (duplicate) return showToast('Esse nome já está participando do bolão.');
  const person = {
    id: editingInput.value || (crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`),
    name,
    brazilScore: Number(brazilInput.value),
    opponentScore: Number(opponentInput.value)
  };
  if (editingInput.value) {
    const index = state.participants.findIndex(p => p.id === editingInput.value);
    state.participants[index] = person;
    showToast('Palpite atualizado.');
  } else {
    state.participants.push(person);
    showToast(`${name} entrou no bolão!`);
  }
  state.assignments = {};
  saveState(); resetForm(); renderParticipants();
});

$('#participantList').addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const person = state.participants.find(p => p.id === button.dataset.id);
  if (!person) return;
  if (button.dataset.action === 'edit') {
    editingInput.value = person.id; nameInput.value = person.name;
    brazilInput.value = person.brazilScore; opponentInput.value = person.opponentScore;
    $('#submitButton').textContent = 'Salvar alterações'; $('#cancelEdit').classList.remove('hidden');
    nameInput.focus(); window.scrollTo({ top: 180, behavior: 'smooth' });
  } else {
    state.participants = state.participants.filter(p => p.id !== person.id);
    delete state.assignments[person.id];
    saveState(); renderParticipants(); showToast(`${person.name} foi removido(a).`);
  }
});

$('#cancelEdit').addEventListener('click', resetForm);
$('#clearParticipants').addEventListener('click', () => {
  if (!state.participants.length || !confirm('Remover todos os participantes e o resultado do sorteio?')) return;
  state.participants = []; state.assignments = {}; saveState(); resetForm(); renderParticipants(); showToast('Lista de participantes limpa.');
});

playersInput.addEventListener('input', () => {
  state.playersText = playersInput.value;
  state.assignments = {};
  saveState(); updateCapacity(); renderResults();
});

function savePrizes() {
  state.scorePrize = Math.max(0, Number($('#scorePrize').value) || 0);
  state.firstGoalPrize = Math.max(0, Number($('#firstGoalPrize').value) || 0);
  saveState();
  renderWinners();
}

$('#scorePrize').addEventListener('input', savePrizes);
$('#firstGoalPrize').addEventListener('input', savePrizes);

$('#gameResultForm').addEventListener('submit', event => {
  event.preventDefault();
  const brazilScore = Number($('#finalBrazilScore').value);
  const opponentScore = Number($('#finalOpponentScore').value);
  const enteredScorer = $('#officialFirstScorer').value.trim();
  const firstScorer = getPlayers().find(player => normalized(player) === normalized(enteredScorer)) || '';
  if (brazilScore > 0 && !firstScorer) return showToast('Informe quem marcou o primeiro gol do Brasil.');
  state.gameResult = { brazilScore, opponentScore, firstScorer: brazilScore > 0 ? firstScorer : '' };
  saveState();
  renderWinners();
  $('#winnersSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('Vencedores apurados!');
});

opponentNameInput.addEventListener('input', () => {
  state.opponentName = opponentNameInput.value.trim();
  state.assignments = {};
  saveState();
  $('#opponentFlag').textContent = getOpponentFlag();
  renderParticipants();
});

$('#drawButton').addEventListener('click', () => {
  const players = getPlayers();
  const needed = state.participants.length * 2;
  if (players.length < needed) return showToast(`Adicione mais ${needed - players.length} jogador(es) à lista.`);
  if (Object.keys(state.assignments).length && !confirm('Já existe um resultado. Deseja sortear novamente?')) return;
  for (let i = players.length - 1; i > 0; i--) {
    const randomIndex = Math.floor(Math.random() * (i + 1));
    [players[i], players[randomIndex]] = [players[randomIndex], players[i]];
  }
  state.assignments = {};
  state.participants.forEach((person, index) => { state.assignments[person.id] = [players[index * 2], players[index * 2 + 1]]; });
  saveState(); renderResults();
  $('#resultsSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('Sorteio realizado! Boa sorte a todos.');
});

$('#clearDraw').addEventListener('click', () => {
  if (!Object.keys(state.assignments).length) return;
  state.assignments = {}; saveState(); renderResults(); showToast('O sorteio foi desfeito.');
});

$('#copyResults').addEventListener('click', async () => {
  const lines = ['🇧🇷 BOLÃO DA SELEÇÃO 🇧🇷', `🏆 Placar exato: ${formatMoney(state.scorePrize)}`, `⚽ Primeiro gol: ${formatMoney(state.firstGoalPrize)}`, ''];
  state.participants.forEach(person => {
    const names = state.assignments[person.id];
    if (names) lines.push(`${person.name} — 🇧🇷 Brasil ${person.brazilScore} x ${person.opponentScore} ${getOpponentFlag()} ${opponentLabel()}\n⭐ ${names[0]} e ${names[1]}`);
  });
  try { await navigator.clipboard.writeText(lines.join('\n\n')); showToast('Resultado copiado!'); }
  catch { showToast('Não foi possível copiar automaticamente.'); }
});

playersInput.value = state.playersText;
$('#countryList').innerHTML = Object.entries(countries).map(([name, flag]) => `<option value="${name}">${flag}</option>`).join('');
renderOpponent();
renderPrizes();
renderParticipants();
renderGameResult();
