(() => {
  "use strict";

  const CURRENT_PLAYER_KEY = "terror-gran-vita:current-player:v1";
  const ADMIN_AUTH_KEY = "terror-gran-vita:admin-auth:v1";
  const ADMIN_LAST_SEEN_KEY = "terror-gran-vita:admin-last-seen-chat:v1";
  const PLAYER_LAST_SEEN_KEY = "terror-gran-vita:player-last-seen-chat:v1";
  const FIREBASE_VERSION = "10.14.1";
  const firebaseConfig = {
    apiKey: "AIzaSyCOJ_Fsy70b8RuHfag58AgZKfYCPWJ5GF0",
    authDomain: "terrorgranvita.firebaseapp.com",
    projectId: "terrorgranvita",
    storageBucket: "terrorgranvitafirebasestorage.app",
    messagingSenderId: "369060031745",
    appId: "1:369060031745:web:e95e413f791fee2e8abf00",
  };
  const ADMIN_NAME = "haahha";
  const ADMIN_PASSWORD = "ola12345";
  const MAX_NAME_LENGTH = 24;
  const MAX_CHAT_LENGTH = 320;
  const MAX_CHAT_MESSAGES = 100;
  const LAST_STAGE = 12;
  const TENSION_DURATION_MS = 5200;

  // O briefing traz um prólogo e 12 QR Codes para 12 URLs. O Portão é tratado
  // como abertura não numerada; QR 01 até QR 12 permanecem no roteiro oficial.
  const PROLOGUE_RIDDLE = Object.freeze({
    label: "Charada inicial",
    location: "Portão dentro da quadra",
    text:
      "Há um limite entre o jogo e a quadra, mas não é nenhuma linha pintada no chão. Procurem a passagem que se abre e se fecha para proteger esse espaço. O primeiro segredo espera perto do portão que faz parte desse lugar.",
  });

  const QR_RIDDLES = Object.freeze([
    {
      phase: 1,
      label: "QR Code 01",
      location: "Mercadinho do prédio (produtos)",
      text:
        "Entre tantas escolhas que ajudam no dia a dia, existe um pequeno comércio onde sempre encontramos algo de que precisamos. Não procure no caixa: observe com atenção os produtos nas prateleiras. Um deles guarda o próximo passo.",
    },
    {
      phase: 2,
      label: "QR Code 02",
      location: "Escorregador coberto (parte interna superior)",
      text:
        "No parquinho existe um caminho de descida que não fica totalmente exposto ao céu. A diversão passa por dentro dele, mas desta vez não olhe para onde todos costumam olhar. O próximo segredo está na parte superior desse caminho.",
    },
    {
      phase: 3,
      label: "QR Code 03",
      location: "Fundo do prédio (entre as plantas, galho ou tronco)",
      text:
        "Quando todos seguem para a frente, talvez o segredo esteja na direção contrária. No fundo do prédio, entre folhas e diferentes tons de verde, procure com atenção. Um galho ou tronco pode guardar a próxima pista.",
    },
    {
      phase: 4,
      label: "QR Code 04",
      location: "Garagem / Armário de depósito",
      text:
        "A garagem que faz parte das nossas partidas de esconde-esconde será o cenário desta etapa. Por ali existem armários, mas nem todos guardam as mesmas coisas. Procure aquele que tem uma função especial de armazenamento. Será que você consegue descobrir qual é?",
    },
    {
      phase: 5,
      label: "QR Code 05",
      location: "Andar 17 (elevador de serviço)",
      text:
        "Resolva a conta e descubra onde a próxima pista espera:\n40 - 23 = ?\nDepois de encontrar o resultado, procure o respectivo andar de serviço.",
    },
    {
      phase: 6,
      label: "QR Code 06",
      location: "Rampa da piscina",
      text:
        "Subir ou descer, o caminho muda de inclinação. Existem passagens assim espalhadas por aqui, mas uma delas guarda o próximo segredo. Observe as rampas e descubra onde a pista está escondida.",
    },
    {
      phase: 7,
      label: "QR Code 07",
      location: "Árvore de Natal",
      text:
        "Quando chega a época de enfeitar o prédio, duas grandes árvores aparecem para representar a mesma celebração. As duas parecem guardar o mesmo espírito, mas o próximo sinal está próximo de apenas uma delas. Observe com atenção.",
    },
    {
      phase: 8,
      label: "QR Code 08",
      location: "Sauna",
      text:
        "Para descobrir o próximo local, primeiro você precisará organizar as letras abaixo.\nA N A U S\nDesembaralhe as letras e descubra qual palavra elas formam. A resposta revelará o destino da próxima etapa.",
    },
    {
      phase: 9,
      label: "QR Code 09",
      location: "Vegetação próxima à portaria",
      text:
        "Existe um lugar no prédio que acompanha quem chega e quem vai embora. Ali, muitas pessoas passam todos os dias, mas nem todas percebem o que existe ao redor. Onde o concreto encontra o verde, talvez esteja escondida a próxima pista.",
    },
    {
      phase: 10,
      label: "QR Code 10",
      location: "Gaiola, andar T",
      text:
        "Uma única letra identifica o andar onde você precisa procurar. Nesse lugar existe um espaço conhecido por um nome que lembra proteção, grades e limites. Chegando ao andar correto, procure pela conhecida gaiola.",
    },
    {
      phase: 11,
      label: "QR Code 11",
      location: "Parte externa da brinquedoteca",
      text:
        "Existe um espaço no prédio feito especialmente para brincadeiras, diversão e imaginação. Mas atenção: desta vez, não procure dentro dele. O próximo segredo está do lado de fora do lugar onde as brincadeiras acontecem.",
    },
    {
      phase: 12,
      label: "QR Code 12 · Final",
      location: "Enfeite de Natal com luzes",
      text:
        "Não sou uma estrela, mas brilho. Não sou uma constelação, mas apareço em conjunto. Não ilumino para guiar os passos, pois minha função é vestir o ambiente de beleza. Entre tantos pontos luminosos e enfeites espalhados, procure aquele em que a luz também faz parte da decoração. O último segredo está próximo de um desses brilhos.",
    },
  ]);

  const CHECKLIST_LOCATIONS = Object.freeze([
    "Portão da quadra",
    "Mercadinho",
    "Escorregador coberto",
    "Fundo do prédio",
    "Garagem / Armário",
    "Andar 17",
    "Rampa da piscina",
    "Árvore de Natal",
    "Sauna",
    "Vegetação da portaria",
    "Gaiola, andar T",
    "Enfeite de Natal com luzes",
  ]);

  const QR_STATUS_OPTIONS = Object.freeze([
    ["pending", "Pendente de instalação"],
    ["printed", "Impresso"],
    ["installed", "Escondido e instalado"],
    ["removed", "Retirado após o término"],
  ]);

  const VICTORY_MESSAGE =
    "Parabéns! Para receber o seu prêmio, venha até mim sem medo algum e diga: 'Arthur, já sei que é você, quero meu prêmio'";

  let adminRequested = new URLSearchParams(window.location.search).get("admin") === "true";
  let currentPlayerId = readCurrentPlayerId();
  let tensionTimer = null;
  let tensionShownFor = null;
  let riddleAvailable = false;
  let firebaseApi = null;
  let db = null;
  let refs = null;
  let cloudReady = false;
  let cloudFailed = false;
  let pendingPlayer = null;
  const cloud = {
    players: [],
    gameState: { status: "lobby", startedAt: null, startedBy: null },
    checklist: {},
    chat: [],
  };

  const welcomeScreen = document.querySelector("#welcome-screen");
  const lobbyScreen = document.querySelector("#lobby-screen");
  const tensionScreen = document.querySelector("#tension-screen");
  const entryClosedScreen = document.querySelector("#entry-closed-screen");
  const leaderboardScreen = document.querySelector("#leaderboard-screen");
  const adminLoginScreen = document.querySelector("#admin-login-screen");
  const adminScreen = document.querySelector("#admin-screen");
  const screens = [
    welcomeScreen,
    lobbyScreen,
    tensionScreen,
    entryClosedScreen,
    leaderboardScreen,
    adminLoginScreen,
    adminScreen,
  ];

  const playerForm = document.querySelector("#player-form");
  const playerNameInput = document.querySelector("#player-name");
  const nameError = document.querySelector("#name-error");
  const cloudStatus = document.querySelector("#cloud-status");
  const openAdminButton = document.querySelector("#open-admin");
  const lobbyTitle = document.querySelector("#lobby-title");
  const lobbyPlayer = document.querySelector("#lobby-player");
  const lobbyCount = document.querySelector("#lobby-count");
  const leaveLobbyButton = document.querySelector("#leave-lobby");
  const tensionTitle = document.querySelector("#tension-title");
  const tensionStatus = document.querySelector("#tension-status");
  const entryClosedTitle = document.querySelector("#entry-closed-title");

  const leaderboardList = document.querySelector("#leaderboard-list");
  const emptyState = document.querySelector("#empty-state");
  const currentPlayerLabel = document.querySelector("#current-player");
  const leaderboardTitle = document.querySelector("#leaderboard-title");

  const adminLoginTitle = document.querySelector("#admin-login-title");
  const adminLoginForm = document.querySelector("#admin-login-form");
  const adminPasswordInput = document.querySelector("#admin-password");
  const adminLoginError = document.querySelector("#admin-login-error");
  const backToGameButton = document.querySelector("#back-to-game");
  const adminTitle = document.querySelector("#admin-title");
  const adminStatus = document.querySelector("#admin-status");
  const adminPlayerList = document.querySelector("#admin-player-list");
  const adminEmptyState = document.querySelector("#admin-empty-state");
  const startSurvivalButton = document.querySelector("#start-survival");
  const adminFeedback = document.querySelector("#admin-feedback");
  const logoutAdminButton = document.querySelector("#logout-admin");
  const qrChecklistBody = document.querySelector("#qr-checklist-body");
  const adminChatList = document.querySelector("#admin-chat-list");
  const adminChatEmpty = document.querySelector("#admin-chat-empty");
  const adminChatForm = document.querySelector("#admin-chat-form");
  const adminChatInput = document.querySelector("#admin-chat-input");
  const adminChatError = document.querySelector("#admin-chat-error");
  const adminChatBadge = document.querySelector("#admin-chat-badge");
  const markChatReadButton = document.querySelector("#mark-chat-read");

  const floatingActions = document.querySelector("#floating-actions");
  const chatToggle = document.querySelector("#chat-toggle");
  const rulesToggle = document.querySelector("#rules-toggle");
  const riddleToggle = document.querySelector("#riddle-toggle");
  const playerChatBadge = document.querySelector("#player-chat-badge");

  const phaseModal = document.querySelector("#phase-modal");
  const closePhaseModalButton = document.querySelector("#close-phase-modal");
  const phaseKicker = document.querySelector("#phase-kicker");
  const phaseTitle = document.querySelector("#phase-title");
  const phaseLocation = document.querySelector("#phase-location");
  const videoWrap = document.querySelector("#video-wrap");
  const phaseVideo = document.querySelector("#phase-video");
  const videoStatus = document.querySelector("#video-status");
  const playVideoButton = document.querySelector("#play-video");
  const hintCard = document.querySelector("#hint-card");
  const hintLabel = document.querySelector("#hint-label");
  const phaseHint = document.querySelector("#phase-hint");
  const victoryCard = document.querySelector("#victory-card");
  const victoryMessage = document.querySelector("#victory-message");

  const qrErrorModal = document.querySelector("#qr-error-modal");
  const qrErrorTitle = document.querySelector("#qr-error-title");
  const qrErrorMessage = document.querySelector("#qr-error-message");
  const closeErrorModalButton = document.querySelector("#close-error-modal");

  const chatModal = document.querySelector("#chat-modal");
  const closeChatModalButton = document.querySelector("#close-chat-modal");
  const chatTitle = document.querySelector("#chat-title");
  const playerChatList = document.querySelector("#player-chat-list");
  const playerChatEmpty = document.querySelector("#player-chat-empty");
  const playerChatForm = document.querySelector("#player-chat-form");
  const playerChatInput = document.querySelector("#player-chat-input");
  const playerChatError = document.querySelector("#player-chat-error");

  const rulesModal = document.querySelector("#rules-modal");
  const closeRulesModalButton = document.querySelector("#close-rules-modal");
  const rulesTitle = document.querySelector("#rules-title");

  const riddleModal = document.querySelector("#riddle-modal");
  const closeRiddleModalButton = document.querySelector("#close-riddle-modal");
  const riddleKicker = document.querySelector("#riddle-kicker");
  const riddleTitle = document.querySelector("#riddle-title");
  const riddleLocation = document.querySelector("#riddle-location");
  const riddleText = document.querySelector("#riddle-text");

  function setCloudStatus(message, state = "") {
    cloudStatus.textContent = message;
    cloudStatus.classList.toggle("cloud-status--ready", state === "ready");
    cloudStatus.classList.toggle("cloud-status--error", state === "error");
  }

  function setEntryFormEnabled(enabled) {
    playerNameInput.disabled = !enabled;
    const submit = playerForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = !enabled;
  }

  function timestampToMillis(value) {
    if (typeof value?.toMillis === "function") return value.toMillis();
    const timestamp = Number(value);
    return Number.isFinite(timestamp) ? timestamp : 0;
  }

  function normalizeGameState(data = {}) {
    return {
      status: data.status === "started" ? "started" : "lobby",
      startedAt: timestampToMillis(data.startedAt) || null,
      startedBy: data.startedBy === ADMIN_NAME ? ADMIN_NAME : null,
      waitingPlayerCount: Math.max(0, Number(data.waitingPlayerCount) || 0),
    };
  }

  function normalizeCloudPlayer(id, data = {}) {
    const name = normalizeName(data.name);
    if (!name) return null;
    const stage = safeStage(data.stage);
    return {
      id: String(id),
      name,
      nameKey: nameKey(data.nameKey || name),
      stage,
      completed: Boolean(data.completed) || stage === LAST_STAGE,
      joinedAt: timestampToMillis(data.joinedAt),
      updatedAt: timestampToMillis(data.updatedAt),
    };
  }

  function normalizeCloudMessage(id, data = {}) {
    const text = normalizeChatText(data.text);
    if (!text) return null;
    const role = data.role === "admin" ? "admin" : "player";
    return {
      id: String(id),
      authorName: role === "admin" ? ADMIN_NAME : normalizeName(data.authorName) || "Sobrevivente",
      role,
      text,
      createdAt: timestampToMillis(data.createdAt),
    };
  }

  function setPlayersFromSnapshot(snapshot) {
    cloud.players = snapshot.docs
      .map((item) => normalizeCloudPlayer(item.id, item.data()))
      .filter(Boolean);
    if (pendingPlayer && cloud.players.some((player) => player.id === pendingPlayer.id)) {
      pendingPlayer = null;
    }
  }

  function setChecklistFromSnapshot(snapshot) {
    cloud.checklist = snapshot.exists() ? { ...snapshot.data() } : {};
  }

  function setChatFromSnapshot(snapshot) {
    cloud.chat = snapshot.docs
      .map((item) => normalizeCloudMessage(item.id, item.data()))
      .filter(Boolean)
      .reverse();
  }

  function playerQuery() {
    return firebaseApi.query(refs.players, firebaseApi.orderBy("updatedAt", "desc"));
  }

  function chatQuery() {
    return firebaseApi.query(
      refs.chat,
      firebaseApi.orderBy("createdAt", "desc"),
      firebaseApi.limit(MAX_CHAT_MESSAGES)
    );
  }

  function reportCloudError(error) {
    console.error("Terror Gran Vita: erro do Firestore", error);
    cloudFailed = true;
    cloudReady = false;
    setEntryFormEnabled(false);
    setCloudStatus("Não foi possível conectar à sala em nuvem. Verifique a internet e as regras do Firestore.", "error");
    if (!adminRequested) {
      nameError.textContent = "A sala em nuvem está indisponível. Tente novamente quando a conexão voltar.";
    }
  }

  function configureFirestoreReferences() {
    const gamePath = ["terrorGranVita", "salaPrincipal"];
    refs = {
      game: firebaseApi.doc(db, ...gamePath),
      players: firebaseApi.collection(db, ...gamePath, "players"),
      names: firebaseApi.collection(db, ...gamePath, "names"),
      checklist: firebaseApi.doc(db, ...gamePath, "admin", "checklist"),
      chat: firebaseApi.collection(db, ...gamePath, "chat"),
    };
    refs.player = (playerId) => firebaseApi.doc(refs.players, String(playerId));
    refs.name = (normalizedName) =>
      firebaseApi.doc(refs.names, encodeURIComponent(String(normalizedName)));
  }

  async function ensureCloudDocuments() {
    const created = await firebaseApi.runTransaction(db, async (transaction) => {
      const gameSnapshot = await transaction.get(refs.game);
      const checklistSnapshot = await transaction.get(refs.checklist);
      const now = Date.now();

      if (!gameSnapshot.exists()) {
        transaction.set(refs.game, {
          status: "lobby",
          startedAt: null,
          startedBy: null,
          waitingPlayerCount: 0,
          updatedAt: now,
        });
      }
      if (!checklistSnapshot.exists()) {
        transaction.set(refs.checklist, defaultQrChecklist());
      }
      return { game: !gameSnapshot.exists(), checklist: !checklistSnapshot.exists() };
    });

    // Registra a versão do formato da sala sem sobrescrever uma partida já existente.
    if (created.game) {
      await firebaseApi.setDoc(refs.game, { schemaVersion: 1 }, { merge: true });
    }
  }

  async function hydrateCloudCaches() {
    const [gameSnapshot, playersSnapshot, checklistSnapshot, chatSnapshot] = await Promise.all([
      firebaseApi.getDoc(refs.game),
      firebaseApi.getDocs(playerQuery()),
      firebaseApi.getDoc(refs.checklist),
      firebaseApi.getDocs(chatQuery()),
    ]);
    cloud.gameState = normalizeGameState(gameSnapshot.data());
    setPlayersFromSnapshot(playersSnapshot);
    setChecklistFromSnapshot(checklistSnapshot);
    setChatFromSnapshot(chatSnapshot);
  }

  function subscribeToCloudState() {
    firebaseApi.onSnapshot(
      refs.game,
      (snapshot) => {
        cloud.gameState = normalizeGameState(snapshot.data());
        if (!cloudReady) return;
        renderDataViews();
        handleGameStateChange();
      },
      reportCloudError
    );

    firebaseApi.onSnapshot(
      playerQuery(),
      (snapshot) => {
        setPlayersFromSnapshot(snapshot);
        if (!cloudReady) return;
        renderDataViews();
        if (!adminRequested && currentPlayerId && !getActivePlayer()) handleMissingPlayer();
      },
      reportCloudError
    );

    firebaseApi.onSnapshot(
      refs.checklist,
      (snapshot) => {
        setChecklistFromSnapshot(snapshot);
        if (cloudReady && adminRequested && isAdminAuthenticated()) renderQrChecklist();
      },
      reportCloudError
    );

    firebaseApi.onSnapshot(
      chatQuery(),
      (snapshot) => {
        setChatFromSnapshot(snapshot);
        if (cloudReady) renderChatViews();
      },
      reportCloudError
    );
  }

  async function waitForFirebaseSdk() {
    if (window.TerrorGranVitaFirebaseReady) {
      return window.TerrorGranVitaFirebaseReady;
    }

    return new Promise((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        window.removeEventListener("terrorgranvita:firebase-ready", handleReady);
        reject(new Error("O carregamento do SDK Firebase excedeu o tempo limite."));
      }, 15000);
      const handleReady = () => {
        window.clearTimeout(timeout);
        resolve(window.TerrorGranVitaFirebaseReady);
      };
      window.addEventListener("terrorgranvita:firebase-ready", handleReady, { once: true });
    });
  }

  async function bootstrapFirestore() {
    setEntryFormEnabled(false);
    setCloudStatus(`Conectando à sala em nuvem (Firebase ${FIREBASE_VERSION})…`);
    try {
      firebaseApi = await waitForFirebaseSdk();
      const requiredApi = [
        "initializeApp",
        "getFirestore",
        "collection",
        "doc",
        "setDoc",
        "getDoc",
        "getDocs",
        "onSnapshot",
        "query",
        "orderBy",
        "limit",
        "addDoc",
        "updateDoc",
        "runTransaction",
      ];
      if (!requiredApi.every((method) => typeof firebaseApi[method] === "function")) {
        throw new Error("O SDK modular do Firebase não contém todas as APIs necessárias.");
      }

      const { initializeApp, getFirestore } = firebaseApi;
      const app = initializeApp(firebaseConfig);
      db = getFirestore(app);
      configureFirestoreReferences();
      await ensureCloudDocuments();
      await hydrateCloudCaches();
      subscribeToCloudState();
      cloudReady = true;
      cloudFailed = false;
      setEntryFormEnabled(true);
      setCloudStatus("Sala em nuvem conectada em tempo real.", "ready");
      await initializePlayerFlow();
    } catch (error) {
      reportCloudError(error);
    }
  }

  function normalizeName(value) {
    return String(value ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, MAX_NAME_LENGTH);
  }

  function normalizeChatText(value) {
    return String(value ?? "")
      .trim()
      .replace(/\s+/g, " ")
      .slice(0, MAX_CHAT_LENGTH);
  }

  function nameKey(value) {
    return normalizeName(value).toLocaleLowerCase("pt-BR");
  }

  function safeStage(value) {
    const stage = Number(value);
    return Number.isInteger(stage) && stage >= 0 && stage <= LAST_STAGE ? stage : 0;
  }

  function createId() {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function readLeaderboard() {
    const players = cloud.players.map((player) => ({ ...player }));
    if (pendingPlayer && !players.some((player) => player.id === pendingPlayer.id)) {
      players.push({ ...pendingPlayer });
    }
    return players;
  }

  function readGameState() {
    return { ...cloud.gameState };
  }

  function defaultQrChecklist() {
    return Object.fromEntries(CHECKLIST_LOCATIONS.map((_, index) => [index + 1, "pending"]));
  }

  function readQrChecklist() {
    const fallback = defaultQrChecklist();
    CHECKLIST_LOCATIONS.forEach((_, index) => {
      const phase = index + 1;
      const value = cloud.checklist[phase];
      fallback[phase] = QR_STATUS_OPTIONS.some(([key]) => key === value) ? value : "pending";
    });
    return fallback;
  }

  function readChat() {
    return cloud.chat.map((message) => ({ ...message }));
  }

  function readCurrentPlayerId() {
    try {
      return sessionStorage.getItem(CURRENT_PLAYER_KEY);
    } catch {
      return null;
    }
  }

  function saveCurrentPlayerId(playerId) {
    currentPlayerId = playerId;
    try {
      sessionStorage.setItem(CURRENT_PLAYER_KEY, playerId);
      return true;
    } catch {
      return false;
    }
  }

  function clearCurrentPlayer() {
    currentPlayerId = null;
    try {
      sessionStorage.removeItem(CURRENT_PLAYER_KEY);
    } catch {
      // Não há sessão persistida para remover.
    }
  }

  function isAdminAuthenticated() {
    try {
      return sessionStorage.getItem(ADMIN_AUTH_KEY) === "granted";
    } catch {
      return false;
    }
  }

  function setAdminAuthenticated(value) {
    try {
      if (value) sessionStorage.setItem(ADMIN_AUTH_KEY, "granted");
      else sessionStorage.removeItem(ADMIN_AUTH_KEY);
      return true;
    } catch {
      return false;
    }
  }

  function getActivePlayer(entries = readLeaderboard()) {
    return entries.find((entry) => entry.id === currentPlayerId) ?? null;
  }

  function sortedEntries(entries) {
    return [...entries].sort((first, second) => {
      if (Boolean(second.completed) !== Boolean(first.completed)) {
        return Number(second.completed) - Number(first.completed);
      }
      if (second.stage !== first.stage) return second.stage - first.stage;
      if (second.updatedAt !== first.updatedAt) return second.updatedAt - first.updatedAt;
      return first.name.localeCompare(second.name, "pt-BR");
    });
  }

  function progressText(player) {
    return player.completed ? "Concluído" : `Fase ${player.stage} de ${LAST_STAGE}`;
  }

  function showOnlyScreen(activeScreen) {
    screens.forEach((screen) => {
      screen.hidden = screen !== activeScreen;
    });
  }

  function focusElement(element) {
    requestAnimationFrame(() => element.focus());
  }

  function renderLeaderboard() {
    const entries = sortedEntries(readLeaderboard());
    leaderboardList.replaceChildren();
    emptyState.hidden = entries.length > 0;

    const content = document.createDocumentFragment();
    entries.forEach((entry, index) => {
      const item = document.createElement("li");
      item.className = entry.completed
        ? "leaderboard-item leaderboard-item--completed"
        : "leaderboard-item";

      const rank = document.createElement("span");
      rank.className = "leaderboard-rank";
      rank.textContent = String(index + 1).padStart(2, "0");

      const name = document.createElement("span");
      name.className = "leaderboard-name";
      name.textContent = entry.name;

      const stage = document.createElement("span");
      stage.className = "leaderboard-stage";
      stage.setAttribute(
        "aria-label",
        entry.completed ? "Jogo concluído na fase 12" : `Fase ${entry.stage}`
      );

      const stageLabel = document.createElement("span");
      stageLabel.textContent = entry.completed ? "Concluído" : "Fase";
      const stageNumber = document.createElement("strong");
      stageNumber.textContent = String(entry.stage).padStart(2, "0");

      stage.append(stageLabel, stageNumber);
      item.append(rank, name, stage);
      content.append(item);
    });

    leaderboardList.append(content);
    const currentPlayer = entries.find((entry) => entry.id === currentPlayerId);
    currentPlayerLabel.textContent = currentPlayer
      ? `Jogando como ${currentPlayer.name} · ${progressText(currentPlayer)}`
      : "Acompanhe quem chegou mais longe.";
  }

  function renderLobby() {
    const entries = readLeaderboard();
    const player = getActivePlayer(entries);
    const total = entries.length;

    lobbyPlayer.textContent = player ? `Você é ${player.name}.` : "Jogador não identificado.";
    lobbyCount.textContent =
      total === 1
        ? "1 sobrevivente aguarda na sala."
        : `${total} sobreviventes aguardam na sala.`;
    leaveLobbyButton.hidden = readGameState().status !== "lobby";
  }

  function renderAdminPlayers() {
    const gameState = readGameState();
    const entries = sortedEntries(readLeaderboard());
    adminPlayerList.replaceChildren();
    adminEmptyState.hidden = entries.length > 0;
    startSurvivalButton.hidden = gameState.status === "started";
    startSurvivalButton.disabled = gameState.status === "lobby" && entries.length === 0;

    adminStatus.textContent =
      gameState.status === "started"
        ? "Sobrevivência iniciada · entradas e saídas encerradas."
        : `Sala aberta · ${entries.length} ${entries.length === 1 ? "jogador" : "jogadores"} aguardando.`;

    if (gameState.status === "started") {
      adminFeedback.textContent = "A sala foi fechada. O jogo está em andamento.";
    } else if (entries.length === 0) {
      adminFeedback.textContent = "Aguardando ao menos um jogador para iniciar.";
    } else {
      adminFeedback.textContent = "";
    }

    const content = document.createDocumentFragment();
    entries.forEach((entry, index) => {
      const item = document.createElement("li");
      item.className = entry.completed
        ? "leaderboard-item leaderboard-item--completed"
        : "leaderboard-item";

      const rank = document.createElement("span");
      rank.className = "leaderboard-rank";
      rank.textContent = String(index + 1).padStart(2, "0");
      const name = document.createElement("span");
      name.className = "leaderboard-name";
      name.textContent = entry.name;
      const status = document.createElement("span");
      status.className = "leaderboard-stage";
      const statusLabel = document.createElement("span");
      const statusValue = document.createElement("strong");

      if (gameState.status === "lobby") {
        statusLabel.textContent = "Status";
        statusValue.textContent = "Aguardando";
      } else if (entry.completed) {
        statusLabel.textContent = "Status";
        statusValue.textContent = "Concluído";
      } else {
        statusLabel.textContent = "Fase";
        statusValue.textContent = String(entry.stage).padStart(2, "0");
      }

      status.append(statusLabel, statusValue);
      item.append(rank, name, status);
      content.append(item);
    });
    adminPlayerList.append(content);
  }

  function renderQrChecklist() {
    if (!isAdminAuthenticated()) return;
    const checklist = readQrChecklist();
    qrChecklistBody.replaceChildren();
    const content = document.createDocumentFragment();

    CHECKLIST_LOCATIONS.forEach((location, index) => {
      const phase = index + 1;
      const row = document.createElement("tr");
      const qrCell = document.createElement("td");
      qrCell.textContent = String(phase).padStart(2, "0");
      const locationCell = document.createElement("td");
      locationCell.textContent = location;
      const statusCell = document.createElement("td");
      const select = document.createElement("select");
      select.setAttribute("aria-label", `Status do QR ${phase}`);

      QR_STATUS_OPTIONS.forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        select.append(option);
      });

      select.value = checklist[phase];

      select.addEventListener("change", () => updateQrStatus(phase, select.value));
      statusCell.append(select);
      row.append(qrCell, locationCell, statusCell);
      content.append(row);
    });

    qrChecklistBody.append(content);
  }

  function formatMessageTime(timestamp) {
    if (!timestamp) return "agora";
    try {
      return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" }).format(
        new Date(timestamp)
      );
    } catch {
      return "agora";
    }
  }

  function renderChatList(list, emptyStateElement, messages) {
    list.replaceChildren();
    emptyStateElement.hidden = messages.length > 0;
    const content = document.createDocumentFragment();

    messages.forEach((message) => {
      const item = document.createElement("li");
      item.className =
        message.role === "admin" ? "chat-message chat-message--admin" : "chat-message";
      const meta = document.createElement("div");
      meta.className = "chat-message-meta";
      const author = document.createElement("span");
      author.textContent = message.role === "admin" ? `${ADMIN_NAME} · Mestre` : message.authorName;
      const time = document.createElement("span");
      time.className = "chat-message-time";
      time.textContent = formatMessageTime(message.createdAt);
      const text = document.createElement("p");
      text.textContent = message.text;
      meta.append(author, time);
      item.append(meta, text);
      content.append(item);
    });

    list.append(content);
  }

  function readSeenTimestamp(key) {
    try {
      return Number(sessionStorage.getItem(key)) || 0;
    } catch {
      return 0;
    }
  }

  function markChatSeen(key) {
    const newest = readChat().at(-1)?.createdAt ?? Date.now();
    try {
      sessionStorage.setItem(key, String(newest));
    } catch {
      // O chat segue visível mesmo sem memória de leitura.
    }
  }

  function unreadChatCount(role, seenKey) {
    const lastSeen = readSeenTimestamp(seenKey);
    return readChat().filter((message) => message.role === role && message.createdAt > lastSeen).length;
  }

  function renderPlayerChat() {
    if (!getActivePlayer()) return;
    const messages = readChat();
    renderChatList(playerChatList, playerChatEmpty, messages);
    const unread = unreadChatCount("admin", PLAYER_LAST_SEEN_KEY);
    playerChatBadge.hidden = unread === 0;
    playerChatBadge.textContent = unread > 9 ? "9+" : String(unread);
  }

  function renderAdminChat() {
    if (!isAdminAuthenticated()) return;
    const messages = readChat();
    renderChatList(adminChatList, adminChatEmpty, messages);
    const unread = unreadChatCount("player", ADMIN_LAST_SEEN_KEY);
    adminChatBadge.hidden = unread === 0;
    adminChatBadge.textContent = unread > 9 ? "9+" : `${unread} nova${unread === 1 ? "" : "s"}`;
  }

  function renderChatViews() {
    renderPlayerChat();
    if (adminRequested && isAdminAuthenticated()) renderAdminChat();
  }

  function renderAdmin() {
    if (!isAdminAuthenticated()) return;
    renderAdminPlayers();
    renderQrChecklist();
    renderAdminChat();
  }

  function renderDataViews() {
    renderLeaderboard();
    renderLobby();
    renderChatViews();
    if (adminRequested && isAdminAuthenticated()) renderAdmin();
    updateFloatingActions();
  }

  function updateFloatingActions() {
    const player = getActivePlayer();
    const gameState = readGameState();
    const canChat = !adminRequested && Boolean(player);
    const canUseGameTools = canChat && gameState.status === "started";

    chatToggle.hidden = !canChat;
    rulesToggle.hidden = !canUseGameTools;
    riddleToggle.hidden = !canUseGameTools || !riddleAvailable;
    floatingActions.hidden = !canChat;
  }

  function showWelcome(message = "") {
    clearTensionTimer();
    riddleAvailable = false;
    if (readGameState().status === "started") {
      showEntryClosed();
      return;
    }
    showOnlyScreen(welcomeScreen);
    playerNameInput.value = "";
    nameError.textContent = message;
    updateFloatingActions();
    focusElement(playerNameInput);
  }

  function showLobby({ focus = true } = {}) {
    if (readGameState().status === "started") {
      handleGameStateChange();
      return;
    }
    if (!getActivePlayer()) {
      showWelcome();
      return;
    }
    showOnlyScreen(lobbyScreen);
    renderLobby();
    updateFloatingActions();
    if (focus) focusElement(lobbyTitle);
  }

  function showLeaderboard({ focus = true } = {}) {
    showOnlyScreen(leaderboardScreen);
    renderLeaderboard();
    updateFloatingActions();
    if (focus) focusElement(leaderboardTitle);
  }

  function showEntryClosed({ focus = true } = {}) {
    clearTensionTimer();
    leaveLobbyButton.hidden = true;
    showOnlyScreen(entryClosedScreen);
    updateFloatingActions();
    if (focus) focusElement(entryClosedTitle);
  }

  function showAdminLogin({ focus = true } = {}) {
    clearTensionTimer();
    dismissOpenModals();
    showOnlyScreen(adminLoginScreen);
    adminPasswordInput.value = "";
    adminLoginError.textContent = "";
    updateFloatingActions();
    if (focus) focusElement(adminPasswordInput);
  }

  function showAdmin({ focus = true } = {}) {
    if (!isAdminAuthenticated()) {
      showAdminLogin({ focus });
      return;
    }
    showOnlyScreen(adminScreen);
    renderAdmin();
    updateFloatingActions();
    if (focus) focusElement(adminTitle);
  }

  function clearTensionTimer() {
    if (tensionTimer !== null) {
      clearTimeout(tensionTimer);
      tensionTimer = null;
    }
  }

  function startTensionSequence(gameState = readGameState()) {
    if (adminRequested || gameState.status !== "started") return;

    const player = getActivePlayer();
    if (!player) {
      showEntryClosed();
      return;
    }
    if (player.stage > 0 || player.completed) {
      riddleAvailable = true;
      showLeaderboard({ focus: false });
      return;
    }

    const startToken = String(gameState.startedAt || "started");
    if (tensionShownFor === startToken) return;

    tensionShownFor = startToken;
    riddleAvailable = false;
    clearTensionTimer();
    dismissOpenModals();
    leaveLobbyButton.hidden = true;
    showOnlyScreen(tensionScreen);
    tensionStatus.textContent = "A primeira pista será liberada em instantes…";
    updateFloatingActions();
    focusElement(tensionTitle);

    tensionTimer = setTimeout(() => {
      tensionTimer = null;
      const latestState = readGameState();
      const latestPlayer = getActivePlayer();
      if (
        latestState.status !== "started" ||
        !latestPlayer ||
        latestPlayer.stage !== 0 ||
        latestPlayer.completed
      ) {
        if (latestPlayer) showLeaderboard({ focus: false });
        else showEntryClosed({ focus: false });
        return;
      }

      riddleAvailable = true;
      showLeaderboard({ focus: false });
      showInitialHint();
    }, TENSION_DURATION_MS);
  }

  function modalList() {
    return [phaseModal, qrErrorModal, chatModal, rulesModal, riddleModal];
  }

  function openModal(modal, title) {
    modal.hidden = false;
    document.body.classList.add("is-modal-open");
    focusElement(title);
  }

  function updateModalPageLock() {
    if (modalList().every((modal) => modal.hidden)) {
      document.body.classList.remove("is-modal-open");
    }
  }

  function restorePageFocus() {
    if (!leaderboardScreen.hidden) focusElement(leaderboardTitle);
    else if (!lobbyScreen.hidden) focusElement(lobbyTitle);
    else if (!tensionScreen.hidden) focusElement(tensionTitle);
    else if (!entryClosedScreen.hidden) focusElement(entryClosedTitle);
    else if (!adminScreen.hidden) focusElement(adminTitle);
    else if (!adminLoginScreen.hidden) focusElement(adminPasswordInput);
    else focusElement(playerNameInput);
  }

  function resetVideo() {
    try {
      phaseVideo.pause();
    } catch {
      // Alguns navegadores não permitem pausar um vídeo ainda não carregado.
    }
    phaseVideo.removeAttribute("src");
    try {
      phaseVideo.load();
    } catch {
      // O próximo vídeo ainda pode ser carregado normalmente.
    }
    videoStatus.hidden = true;
    videoStatus.textContent = "";
  }

  function closePhaseModal() {
    if (phaseModal.hidden) return;
    resetVideo();
    phaseModal.hidden = true;
    updateModalPageLock();
    restorePageFocus();
  }

  function closeErrorModal() {
    if (qrErrorModal.hidden) return;
    qrErrorModal.hidden = true;
    updateModalPageLock();
    restorePageFocus();
  }

  function closeChatModal() {
    if (chatModal.hidden) return;
    markChatSeen(PLAYER_LAST_SEEN_KEY);
    renderPlayerChat();
    chatModal.hidden = true;
    updateModalPageLock();
    restorePageFocus();
  }

  function closeRulesModal() {
    if (rulesModal.hidden) return;
    rulesModal.hidden = true;
    updateModalPageLock();
    restorePageFocus();
  }

  function closeRiddleModal() {
    if (riddleModal.hidden) return;
    riddleModal.hidden = true;
    updateModalPageLock();
    restorePageFocus();
  }

  function dismissOpenModals() {
    if (!phaseModal.hidden) resetVideo();
    modalList().forEach((modal) => {
      modal.hidden = true;
    });
    updateModalPageLock();
  }

  function showQrError(title, message) {
    qrErrorTitle.textContent = title;
    qrErrorMessage.textContent = message;
    openModal(qrErrorModal, qrErrorTitle);
  }

  function showVideoStatus(message) {
    videoStatus.textContent = message;
    videoStatus.hidden = false;
  }

  function playVideoWithSound() {
    if (!phaseVideo.getAttribute("src")) return;
    phaseVideo.muted = false;
    phaseVideo.volume = 1;

    try {
      const playback = phaseVideo.play();
      if (playback?.then) {
        playback
          .then(() => {
            videoStatus.hidden = true;
          })
          .catch(() => {
            showVideoStatus(
              "O navegador bloqueou a reprodução automática. Toque em “Reproduzir vídeo com som”."
            );
          });
      }
    } catch {
      showVideoStatus("Toque em “Reproduzir vídeo com som” para iniciar o vídeo.");
    }
  }

  function prepareVideo(videoPath) {
    resetVideo();
    videoWrap.hidden = false;
    playVideoButton.hidden = false;
    phaseVideo.setAttribute("src", videoPath);
    showVideoStatus("Carregando vídeo com som…");
    try {
      phaseVideo.load();
    } catch {
      // A tentativa de reprodução abaixo também lida com navegadores mais simples.
    }
    playVideoWithSound();
  }

  function currentRiddleForStage(stage) {
    if (stage <= 0) return PROLOGUE_RIDDLE;
    const index = Math.min(stage, QR_RIDDLES.length) - 1;
    return QR_RIDDLES[index];
  }

  function showInitialHint() {
    const riddle = PROLOGUE_RIDDLE;
    resetVideo();
    videoWrap.hidden = true;
    playVideoButton.hidden = true;
    phaseModal.setAttribute("aria-describedby", "phase-hint");
    phaseKicker.textContent = riddle.label;
    phaseTitle.textContent = "A primeira pista está solta";
    phaseLocation.textContent = `Local: ${riddle.location}`;
    hintLabel.textContent = riddle.label;
    phaseHint.textContent = riddle.text;
    hintCard.hidden = false;
    victoryCard.hidden = true;
    openModal(phaseModal, phaseTitle);
  }

  function showPhaseExperience(stage) {
    const riddle = currentRiddleForStage(stage);
    clearTensionTimer();
    riddleAvailable = true;
    phaseKicker.textContent =
      stage === LAST_STAGE ? "Fase 12 · Missão concluída" : `Fase ${stage} concluída`;
    phaseModal.setAttribute(
      "aria-describedby",
      stage === LAST_STAGE ? "victory-message" : "phase-hint"
    );
    phaseTitle.textContent = stage === LAST_STAGE ? "Você sobreviveu" : "Próxima charada liberada";
    phaseLocation.textContent = `Local: ${riddle.location}`;
    hintLabel.textContent = stage === LAST_STAGE ? "Rota final" : riddle.label;
    phaseHint.textContent = riddle.text;
    hintCard.hidden = false;
    victoryCard.hidden = stage !== LAST_STAGE;
    victoryMessage.textContent = stage === LAST_STAGE ? VICTORY_MESSAGE : "";
    openModal(phaseModal, phaseTitle);
    prepareVideo(`videos/fase${stage}.mp4`);
    updateFloatingActions();
  }

  function showCurrentRiddle() {
    const player = getActivePlayer();
    if (!player || !riddleAvailable) return;
    const riddle = currentRiddleForStage(player.stage);
    riddleKicker.textContent = riddle.label;
    riddleTitle.textContent = player.completed ? "Rota final confirmada" : "Charada atual";
    riddleLocation.textContent = `Local: ${riddle.location}`;
    riddleText.textContent = riddle.text;
    openModal(riddleModal, riddleTitle);
  }

  function showRules() {
    openModal(rulesModal, rulesTitle);
  }

  function openPlayerChat() {
    if (!getActivePlayer()) return;
    renderPlayerChat();
    markChatSeen(PLAYER_LAST_SEEN_KEY);
    renderPlayerChat();
    playerChatError.textContent = "";
    openModal(chatModal, chatTitle);
  }

  function readQrPhase() {
    const phases = new URLSearchParams(window.location.search).getAll("fase");
    if (phases.length === 0) return { type: "none" };
    if (phases.length !== 1 || !/^(?:[1-9]|1[0-2])$/.test(phases[0])) {
      return { type: "invalid" };
    }
    return { type: "valid", stage: Number(phases[0]) };
  }

  function clearQrParameter() {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("fase");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // A conclusão da fase continua válida se não for possível alterar a URL.
    }
  }

  function updateAdminUrl(enabled) {
    try {
      const url = new URL(window.location.href);
      if (enabled) url.searchParams.set("admin", "true");
      else url.searchParams.delete("admin");
      window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // O estado visual do painel continua funcionando na sessão atual.
    }
  }

  async function advancePlayerToStage(nextStage) {
    if (!cloudReady || cloudFailed) return { status: "cloud-unavailable" };
    if (!currentPlayerId) return { status: "no-player" };

    try {
      return await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        const gameState = normalizeGameState(gameSnapshot.data());
        if (gameState.status !== "started") return { status: "not-started" };

        const playerReference = refs.player(currentPlayerId);
        const playerSnapshot = await transaction.get(playerReference);
        if (!playerSnapshot.exists()) return { status: "no-player" };

        const player = normalizeCloudPlayer(playerSnapshot.id, playerSnapshot.data());
        if (!player) return { status: "no-player" };
        if (player.completed || player.stage >= LAST_STAGE) {
          return { status: "already-completed", player };
        }

        const expectedStage = player.stage + 1;
        if (nextStage !== expectedStage) {
          return { status: "out-of-order", player, expectedStage };
        }

        const updatedAt = Date.now();
        const update = {
          stage: nextStage,
          completed: nextStage === LAST_STAGE,
          updatedAt,
        };
        transaction.update(playerReference, update);
        return { status: "advanced", player: { ...player, ...update } };
      });
    } catch (error) {
      reportCloudError(error);
      return { status: "save-error" };
    }
  }

  function orderErrorMessage(player, expectedStage) {
    const currentProgress =
      player.stage === 0
        ? "Você ainda está na fase 0."
        : `Você está na fase ${player.stage}.`;
    return `${currentProgress} Encontre o QR Code da fase ${expectedStage} antes de continuar.`;
  }

  async function processScannedPhase(stage) {
    const result = await advancePlayerToStage(stage);

    if (result.status === "advanced") {
      clearQrParameter();
      clearTensionTimer();
      showLeaderboard({ focus: false });
      showPhaseExperience(stage);
      return true;
    }

    if (result.status === "not-started") {
      clearQrParameter();
      if (getActivePlayer()) showLobby({ focus: false });
      else showWelcome();
      showQrError(
        "A Sobrevivência ainda não começou",
        "Aguarde o Mestre iniciar a sala antes de procurar o QR Code da fase 1."
      );
      return false;
    }

    if (result.status === "no-player") {
      clearQrParameter();
      showEntryClosed({ focus: false });
      return false;
    }

    if (result.status === "already-completed") {
      clearQrParameter();
      showLeaderboard({ focus: false });
      showQrError(
        "Jogo já concluído",
        "Você já chegou ao fim. O seu placar permanece marcado como concluído."
      );
      return false;
    }

    if (result.status === "out-of-order") {
      clearQrParameter();
      clearTensionTimer();
      showLeaderboard({ focus: false });
      showQrError("QR Code fora de ordem", orderErrorMessage(result.player, result.expectedStage));
      return false;
    }

    showQrError(
      "Progresso não salvo",
      result.status === "cloud-unavailable"
        ? "A conexão com a sala em nuvem ainda não está pronta. Tente ler o QR Code novamente em instantes."
        : "Não foi possível salvar a fase na sala em nuvem. Verifique a conexão e tente novamente."
    );
    return false;
  }

  async function enterGame(name) {
    if (!cloudReady || cloudFailed) {
      nameError.textContent = "A sala em nuvem ainda não está disponível. Aguarde a conexão.";
      return;
    }
    if (readGameState().status !== "lobby") {
      showEntryClosed();
      return;
    }

    const existingId = currentPlayerId;
    const playerId = existingId || createId();
    if (!existingId && !saveCurrentPlayerId(playerId)) {
      nameError.textContent = "Não foi possível manter este jogador ativo nesta aba.";
      return;
    }

    const normalizedKey = nameKey(name);
    try {
      const result = await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        const gameState = normalizeGameState(gameSnapshot.data());
        if (gameState.status !== "lobby") {
          return { status: "closed" };
        }

        const nameReference = refs.name(normalizedKey);
        const nameSnapshot = await transaction.get(nameReference);
        if (nameSnapshot.exists() && nameSnapshot.data().playerId !== playerId) {
          return { status: "duplicate" };
        }

        const playerReference = refs.player(playerId);
        const playerSnapshot = await transaction.get(playerReference);
        const storedPlayer = playerSnapshot.exists()
          ? normalizeCloudPlayer(playerSnapshot.id, playerSnapshot.data())
          : null;

        if (storedPlayer && storedPlayer.nameKey !== normalizedKey) {
          transaction.delete(refs.name(storedPlayer.nameKey));
        }

        const now = Date.now();
        const player = {
          id: playerId,
          name,
          nameKey: normalizedKey,
          stage: 0,
          completed: false,
          joinedAt: storedPlayer?.joinedAt || now,
          updatedAt: now,
        };
        transaction.set(playerReference, player);
        transaction.set(nameReference, {
          playerId,
          name,
          nameKey: normalizedKey,
          updatedAt: now,
        });
        if (!playerSnapshot.exists()) {
          transaction.set(
            refs.game,
            { waitingPlayerCount: gameState.waitingPlayerCount + 1, updatedAt: now },
            { merge: true }
          );
        }
        return { status: "entered", player };
      });

      if (result.status === "closed") {
        if (!existingId) clearCurrentPlayer();
        showEntryClosed();
        return;
      }
      if (result.status === "duplicate") {
        if (!existingId) clearCurrentPlayer();
        nameError.textContent = "Esse nome já está na sala. Escolha outro para evitar jogadores duplicados.";
        playerNameInput.focus();
        return;
      }

      pendingPlayer = result.player;
      nameError.textContent = "";
      renderDataViews();
      showLobby();
    } catch (error) {
      if (!existingId) clearCurrentPlayer();
      reportCloudError(error);
    }
  }

  async function leaveLobby() {
    if (!cloudReady || cloudFailed) {
      showQrError("Sala em nuvem indisponível", "Não foi possível remover seu nome enquanto a conexão está indisponível.");
      return;
    }
    if (readGameState().status !== "lobby") {
      handleGameStateChange();
      return;
    }
    if (!currentPlayerId) {
      showWelcome();
      return;
    }

    try {
      const result = await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        const gameState = normalizeGameState(gameSnapshot.data());
        if (gameState.status !== "lobby") {
          return { status: "locked" };
        }

        const playerReference = refs.player(currentPlayerId);
        const playerSnapshot = await transaction.get(playerReference);
        if (!playerSnapshot.exists()) return { status: "missing" };
        const player = normalizeCloudPlayer(playerSnapshot.id, playerSnapshot.data());
        if (!player) return { status: "missing" };

        const nameReference = refs.name(player.nameKey || nameKey(player.name));
        const nameSnapshot = await transaction.get(nameReference);
        transaction.delete(playerReference);
        if (!nameSnapshot.exists() || nameSnapshot.data().playerId === currentPlayerId) {
          transaction.delete(nameReference);
        }
        transaction.set(
          refs.game,
          {
            waitingPlayerCount: Math.max(0, gameState.waitingPlayerCount - 1),
            updatedAt: Date.now(),
          },
          { merge: true }
        );
        return { status: "removed" };
      });

      if (result.status === "locked") {
        handleGameStateChange();
        return;
      }
      pendingPlayer = null;
      clearCurrentPlayer();
      dismissOpenModals();
      showWelcome();
    } catch (error) {
      reportCloudError(error);
      showQrError(
        "Não foi possível sair",
        "O seu nome continua na sala porque a alteração não foi salva na nuvem. Tente novamente."
      );
    }
  }

  async function startSurvival() {
    if (!isAdminAuthenticated()) {
      showAdminLogin();
      return;
    }
    if (!cloudReady || cloudFailed) {
      adminFeedback.textContent = "A conexão com a sala em nuvem não está disponível.";
      return;
    }

    try {
      const result = await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        const gameState = normalizeGameState(gameSnapshot.data());
        if (gameState.status === "started") return { status: "already-started", gameState };

        if (gameState.waitingPlayerCount <= 0) return { status: "empty" };

        const started = { status: "started", startedAt: Date.now(), startedBy: ADMIN_NAME };
        transaction.set(refs.game, { ...started, updatedAt: started.startedAt }, { merge: true });
        return { status: "started", started };
      });

      if (result.status === "empty") {
        adminFeedback.textContent = "É preciso ter ao menos um jogador na sala para iniciar.";
        renderAdminPlayers();
        return;
      }
      if (result.status === "started") tensionShownFor = String(result.started.startedAt);
      showAdmin({ focus: false });
    } catch (error) {
      reportCloudError(error);
      adminFeedback.textContent = "Não foi possível fechar a sala na nuvem. Tente novamente.";
    }
  }

  async function updateQrStatus(phase, status) {
    if (!isAdminAuthenticated() || !cloudReady || cloudFailed) return;
    if (!QR_STATUS_OPTIONS.some(([key]) => key === status)) return;
    try {
      await firebaseApi.updateDoc(refs.checklist, { [String(phase)]: status });
    } catch (error) {
      reportCloudError(error);
      adminFeedback.textContent = "Não foi possível salvar o status do QR Code na nuvem.";
    }
  }

  async function sendChatMessage(role, input, errorElement) {
    const text = normalizeChatText(input.value);
    if (!text) {
      errorElement.textContent = "Escreva uma mensagem antes de enviar.";
      input.focus();
      return false;
    }

    const player = getActivePlayer();
    if (role === "player" && !player) {
      errorElement.textContent = "Entre como jogador para usar o chat.";
      return false;
    }
    if (role === "admin" && !isAdminAuthenticated()) {
      errorElement.textContent = "Acesso do Mestre necessário para responder.";
      return false;
    }

    if (!cloudReady || cloudFailed) {
      errorElement.textContent = "O chat está indisponível até a sala em nuvem reconectar.";
      return false;
    }

    try {
      await firebaseApi.addDoc(refs.chat, {
      authorName: role === "admin" ? ADMIN_NAME : player.name,
      role,
      text,
      createdAt: Date.now(),
    });
    } catch (error) {
      reportCloudError(error);
      errorElement.textContent = "Não foi possível enviar a mensagem para a sala em nuvem.";
      return false;
    }

    input.value = "";
    errorElement.textContent = "";
    if (role === "admin") markChatSeen(ADMIN_LAST_SEEN_KEY);
    else markChatSeen(PLAYER_LAST_SEEN_KEY);
    renderChatViews();
    return true;
  }

  function handleMissingPlayer() {
    if (adminRequested) return;
    dismissOpenModals();
    if (readGameState().status === "started") showEntryClosed({ focus: false });
    else showWelcome();
  }

  function handleGameStateChange() {
    if (adminRequested) {
      if (isAdminAuthenticated()) showAdmin({ focus: false });
      else showAdminLogin({ focus: false });
      return;
    }

    const gameState = readGameState();
    if (gameState.status === "lobby") {
      tensionShownFor = null;
      riddleAvailable = false;
      if (getActivePlayer()) showLobby({ focus: false });
      else showWelcome();
      return;
    }

    const player = getActivePlayer();
    if (!player) {
      dismissOpenModals();
      showEntryClosed({ focus: false });
      return;
    }
    startTensionSequence(gameState);
  }

  async function initializePlayerFlow() {
    if (!cloudReady || cloudFailed) return;
    if (adminRequested) {
      if (isAdminAuthenticated()) showAdmin();
      else showAdminLogin();
      return;
    }

    const scannedQr = readQrPhase();
    const gameState = readGameState();
    const player = getActivePlayer();

    if (scannedQr.type === "invalid") {
      clearQrParameter();
      if (gameState.status === "started" && !player) showEntryClosed({ focus: false });
      else if (gameState.status === "lobby" && player) showLobby({ focus: false });
      else if (gameState.status === "started" && player) showLeaderboard({ focus: false });
      else showWelcome();
      showQrError(
        "QR Code inválido",
        "Este link não corresponde a uma fase válida. Use um QR Code de fase 1 até 12."
      );
      return;
    }

    if (scannedQr.type === "valid") {
      if (player) {
        await processScannedPhase(scannedQr.stage);
      } else if (gameState.status === "started") {
        clearQrParameter();
        showEntryClosed();
      } else {
        clearQrParameter();
        showWelcome();
        showQrError(
          "A Sobrevivência ainda não começou",
          "Cadastre-se e aguarde o Mestre iniciar a sala antes de procurar QR Codes."
        );
      }
      return;
    }

    if (gameState.status === "started") {
      if (player) startTensionSequence(gameState);
      else showEntryClosed();
      return;
    }

    if (player) showLobby();
    else showWelcome();
  }

  playerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = normalizeName(playerNameInput.value);
    if (!name) {
      nameError.textContent = "Digite seu nome para entrar.";
      playerNameInput.focus();
      return;
    }
    nameError.textContent = "";
    await enterGame(name);
  });

  adminLoginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (adminPasswordInput.value !== ADMIN_PASSWORD) {
      adminLoginError.textContent = "Senha incorreta.";
      adminPasswordInput.select();
      return;
    }
    if (!setAdminAuthenticated(true)) {
      adminLoginError.textContent = "Não foi possível registrar este acesso nesta aba.";
      return;
    }
    adminLoginError.textContent = "";
    showAdmin();
  });

  openAdminButton.addEventListener("click", () => {
    adminRequested = true;
    updateAdminUrl(true);
    if (isAdminAuthenticated()) showAdmin();
    else showAdminLogin();
  });

  backToGameButton.addEventListener("click", () => {
    adminRequested = false;
    updateAdminUrl(false);
    void initializePlayerFlow();
  });

  logoutAdminButton.addEventListener("click", () => {
    setAdminAuthenticated(false);
    showAdminLogin();
  });

  leaveLobbyButton.addEventListener("click", () => void leaveLobby());
  startSurvivalButton.addEventListener("click", () => void startSurvival());
  closePhaseModalButton.addEventListener("click", closePhaseModal);
  closeErrorModalButton.addEventListener("click", closeErrorModal);
  closeChatModalButton.addEventListener("click", closeChatModal);
  closeRulesModalButton.addEventListener("click", closeRulesModal);
  closeRiddleModalButton.addEventListener("click", closeRiddleModal);
  playVideoButton.addEventListener("click", playVideoWithSound);
  chatToggle.addEventListener("click", openPlayerChat);
  rulesToggle.addEventListener("click", showRules);
  riddleToggle.addEventListener("click", showCurrentRiddle);
  markChatReadButton.addEventListener("click", () => {
    markChatSeen(ADMIN_LAST_SEEN_KEY);
    renderAdminChat();
  });

  playerChatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void sendChatMessage("player", playerChatInput, playerChatError);
  });

  adminChatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    void sendChatMessage("admin", adminChatInput, adminChatError);
  });

  phaseVideo.addEventListener("playing", () => {
    videoStatus.hidden = true;
  });

  phaseVideo.addEventListener("error", () => {
    showVideoStatus(
      "O vídeo desta fase não foi encontrado. Adicione o arquivo indicado em videos/ para reproduzi-lo."
    );
  });

  document.addEventListener("keydown", (event) => {
    const openModal = modalList().find((modal) => !modal.hidden) ?? null;
    if (event.key === "Escape") {
      if (openModal === phaseModal) closePhaseModal();
      else if (openModal === qrErrorModal) closeErrorModal();
      else if (openModal === chatModal) closeChatModal();
      else if (openModal === rulesModal) closeRulesModal();
      else if (openModal === riddleModal) closeRiddleModal();
      return;
    }

    if (event.key !== "Tab" || !openModal || !openModal.querySelectorAll) return;
    const focusable = [...openModal.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), video[controls], [href], [tabindex]:not([tabindex="-1"])'
    )].filter((element) => !element.hidden);
    if (focusable.length === 0) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener("terrorgranvita:stagechange", (event) => {
    const stage = Number(event.detail?.stage);
    if (Number.isInteger(stage) && stage >= 1 && stage <= LAST_STAGE) {
      void processScannedPhase(stage);
    }
  });

  window.TerrorGranVita = Object.freeze({
    updateStage: async (stage) => {
      const nextStage = Number(stage);
      if (!Number.isInteger(nextStage)) return false;
      const result = await advancePlayerToStage(nextStage);
      return result.status === "advanced";
    },
    refresh: renderDataViews,
    getCurrentStage: () => getActivePlayer()?.stage ?? null,
    getGameState: readGameState,
  });

  void bootstrapFirestore();
})();
