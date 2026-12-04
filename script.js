(() => {
  "use strict";

  // O único dado persistido no navegador é o identificador desta aba, usado para
  // reconectar o jogador já registrado. Todo estado de partida permanece no Firestore.
  const CURRENT_PLAYER_KEY = "terror-gran-vita:current-player:v1";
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
  const MUTE_DURATION_OPTIONS = Object.freeze([1, 3, 5]);
  const LAST_STAGE = 12;
  const START_WARNING_DURATION_MS = 5 * 1000;
  const VIDEO_IMPACT_DURATION_MS = 3 * 1000;
  const FINALE_DURATION_MS = 90 * 1000;
  const VICTORY_IMPACT_DURATION_MS = 5 * 1000;

  // O briefing traz um prólogo e 12 QR Codes para 12 URLs. O Portão é tratado
  // como abertura não numerada; QR 01 até QR 12 permanecem no roteiro oficial.
  const PROLOGUE_RIDDLE = Object.freeze({
    label: "Charada inicial",
    text:
      "Há um limite entre o jogo e a quadra, mas não é nenhuma linha pintada no chão. Procurem a passagem que se abre e se fecha para proteger esse espaço. O primeiro segredo espera perto do portão que faz parte desse lugar.",
  });

  const QR_RIDDLES = Object.freeze([
    {
      phase: 1,
      label: "QR Code 01",
      text:
        "Entre tantas escolhas que ajudam no dia a dia, existe um pequeno comércio onde sempre encontramos algo de que precisamos. Não procure no caixa: observe com atenção os produtos nas prateleiras. Um deles guarda o próximo passo.",
    },
    {
      phase: 2,
      label: "QR Code 02",
      text:
        "No parquinho existe um caminho de descida que não fica totalmente exposto ao céu. A diversão passa por dentro dele, mas desta vez não olhe para onde todos costumam olhar. O próximo segredo está na parte superior desse caminho.",
    },
    {
      phase: 3,
      label: "QR Code 03",
      text:
        "Quando todos seguem para a frente, talvez o segredo esteja na direção contrária. No fundo do prédio, entre folhas e diferentes tons de verde, procure com atenção. Um galho ou tronco pode guardar a próxima pista.",
    },
    {
      phase: 4,
      label: "QR Code 04",
      text:
        "A garagem que faz parte das nossas partidas de esconde-esconde será o cenário desta etapa. Por ali existem armários, mas nem todos guardam as mesmas coisas. Procure aquele que tem uma função especial de armazenamento. Será que você consegue descobrir qual é?",
    },
    {
      phase: 5,
      label: "QR Code 05",
      text:
        "Resolva a conta e descubra onde a próxima pista espera:\n40 - 23 = ?\nDepois de encontrar o resultado, procure o respectivo andar de serviço.",
    },
    {
      phase: 6,
      label: "QR Code 06",
      text:
        "Subir ou descer, o caminho muda de inclinação. Existem passagens assim espalhadas por aqui, mas uma delas guarda o próximo segredo. Observe as rampas e descubra onde a pista está escondida.",
    },
    {
      phase: 7,
      label: "QR Code 07",
      text:
        "Quando chega a época de enfeitar o prédio, duas grandes árvores aparecem para representar a mesma celebração. As duas parecem guardar o mesmo espírito, mas o próximo sinal está próximo de apenas uma delas. Observe com atenção.",
    },
    {
      phase: 8,
      label: "QR Code 08",
      text: "presentes🎁",
    },
    {
      phase: 9,
      label: "QR Code 09",
      text: "lugar que serve para sentar sua bunda",
    },
    {
      phase: 10,
      label: "QR Code 10",
      text: "coqueiros",
    },
    {
      phase: 11,
      label: "QR Code 11",
      text:
        "Existe um espaço no prédio feito especialmente para brincadeiras, diversão e imaginação. Mas atenção: desta vez, não procure dentro dele. O próximo segredo está do lado de fora do lugar onde as brincadeiras acontecem.",
    },
    {
      phase: 12,
      label: "QR Code 12 · Final",
      text: "luzes piscantes",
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
    "saco de presente hall 1",
    "banco hall",
    "coqueiro (memoria)",
    "Gaiola, andar T",
    "pisca pisca",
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
  let adminAuthenticated = false;
  let currentPlayerId = readCurrentPlayerId();
  let tensionTimer = null;
  let tensionShownFor = null;
  let winnerExperienceShownFor = null;
  let phaseImpactTimer = null;
  let phaseImpactToken = null;
  let phaseImpactRelease = null;
  let phaseImpactLocked = false;
  let phaseImpactFullscreenRequested = false;
  let victoryRevealTimer = null;
  let victoryRevealToken = null;
  let victoryImpactLocked = false;
  let finaleTimer = null;
  let finaleTimerDeadline = null;
  let finaleFinalizationRequested = false;
  let finaleFinalizationTimer = null;
  let finaleFinalizationDeadline = null;
  let resetInProgress = false;
  let muteExpiryTimer = null;
  let pendingChatModeration = null;
  let chatModerationInProgress = false;
  let qrScannerStream = null;
  let qrScannerFrame = null;
  let qrScannerSession = 0;
  let qrBarcodeDetector = null;
  let qrBarcodeDetectorChecked = false;
  let riddleAvailable = false;
  let firebaseApi = null;
  let db = null;
  let refs = null;
  let cloudReady = false;
  let cloudFailed = false;
  let pendingPlayer = null;
  const cloud = {
    players: [],
    gameState: {
      status: "waiting",
      startedAt: null,
      startedBy: null,
      winnerId: null,
      winnerName: null,
      winnerAt: null,
      countdownEndsAt: null,
      finishedAt: null,
    },
    checklist: {},
    chat: [],
    adminChatReadAt: 0,
  };

  const welcomeScreen = document.querySelector("#welcome-screen");
  const lobbyScreen = document.querySelector("#lobby-screen");
  const tensionScreen = document.querySelector("#tension-screen");
  const entryClosedScreen = document.querySelector("#entry-closed-screen");
  const finaleScreen = document.querySelector("#finale-screen");
  const leaderboardScreen = document.querySelector("#leaderboard-screen");
  const adminLoginScreen = document.querySelector("#admin-login-screen");
  const adminScreen = document.querySelector("#admin-screen");
  const screens = [
    welcomeScreen,
    lobbyScreen,
    tensionScreen,
    entryClosedScreen,
    finaleScreen,
    leaderboardScreen,
    adminLoginScreen,
    adminScreen,
  ];

  const playerForm = document.querySelector("#player-form");
  const playerNameInput = document.querySelector("#player-name");
  const nameError = document.querySelector("#name-error");
  const cloudStatus = document.querySelector("#cloud-status");
  const welcomePlayerList = document.querySelector("#welcome-player-list");
  const welcomePlayerCount = document.querySelector("#welcome-player-count");
  const welcomePlayerEmpty = document.querySelector("#welcome-player-empty");
  const openAdminButton = document.querySelector("#open-admin");
  const lobbyTitle = document.querySelector("#lobby-title");
  const lobbyPlayer = document.querySelector("#lobby-player");
  const lobbyPlayerList = document.querySelector("#lobby-player-list");
  const lobbyPlayerEmpty = document.querySelector("#lobby-player-empty");
  const leaveLobbyButton = document.querySelector("#leave-lobby");
  const tensionTitle = document.querySelector("#tension-title");
  const tensionStatus = document.querySelector("#tension-status");
  const entryClosedTitle = document.querySelector("#entry-closed-title");
  const finaleTitle = document.querySelector("#finale-title");
  const finaleWinner = document.querySelector("#finale-winner");
  const finaleCountdown = document.querySelector("#finale-countdown");
  const finaleStatus = document.querySelector("#finale-status");

  const leaderboardList = document.querySelector("#leaderboard-list");
  const emptyState = document.querySelector("#empty-state");
  const currentPlayerLabel = document.querySelector("#current-player");
  const leaderboardTitle = document.querySelector("#leaderboard-title");
  const returnToVictoryButton = document.querySelector("#return-to-victory");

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
  const resetSurvivalButton = document.querySelector("#reset-survival");
  const adminFeedback = document.querySelector("#admin-feedback");
  const logoutAdminButton = document.querySelector("#logout-admin");
  const qrChecklistBody = document.querySelector("#qr-checklist-body");
  const adminChatList = document.querySelector("#admin-chat-list");
  const adminChatEmpty = document.querySelector("#admin-chat-empty");
  const adminChatForm = document.querySelector("#admin-chat-form");
  const adminChatInput = document.querySelector("#admin-chat-input");
  const adminChatError = document.querySelector("#admin-chat-error");
  const adminChatBadges = document.querySelector("#admin-chat-badges");
  const adminPlayerChatBadge = document.querySelector("#admin-player-chat-badge");
  const adminHaahhaChatBadge = document.querySelector("#admin-haahha-chat-badge");
  const markChatReadButton = document.querySelector("#mark-chat-read");

  const floatingActions = document.querySelector("#floating-actions");
  const openQrScannerButton = document.querySelector("#open-qr-scanner");
  const chatToggle = document.querySelector("#chat-toggle");
  const rulesToggle = document.querySelector("#rules-toggle");
  const riddleToggle = document.querySelector("#riddle-toggle");
  const playerChatBadges = document.querySelector("#player-chat-badges");
  const playerChatPlayerBadge = document.querySelector("#player-chat-player-badge");
  const playerChatAdminBadge = document.querySelector("#player-chat-admin-badge");

  const startRulesModal = document.querySelector("#start-rules-modal");
  const startRulesTitle = document.querySelector("#start-rules-title");
  const confirmStartRulesButton = document.querySelector("#confirm-start-rules");
  const survivalWarningModal = document.querySelector("#survival-warning-modal");
  const survivalWarningTitle = document.querySelector("#survival-warning-title");

  const phaseModal = document.querySelector("#phase-modal");
  const closePhaseModalButton = document.querySelector("#close-phase-modal");
  const phaseKicker = document.querySelector("#phase-kicker");
  const phaseTitle = document.querySelector("#phase-title");
  const victoryImpactCopy = document.querySelector("#victory-impact-copy");
  const videoWrap = document.querySelector("#video-wrap");
  const phaseVideo = document.querySelector("#phase-video");
  const videoStatus = document.querySelector("#video-status");
  const openQrScannerFromPhaseButton = document.querySelector("#open-qr-scanner-from-phase");
  const hintCard = document.querySelector("#hint-card");
  const hintLabel = document.querySelector("#hint-label");
  const phaseHint = document.querySelector("#phase-hint");
  const victoryCard = document.querySelector("#victory-card");
  const victoryArthurCallout = document.querySelector("#victory-arthur-callout");
  const victoryMessage = document.querySelector("#victory-message");
  const victoryCountdownNote = document.querySelector("#victory-countdown-note");

  const qrErrorModal = document.querySelector("#qr-error-modal");
  const qrErrorTitle = document.querySelector("#qr-error-title");
  const qrErrorMessage = document.querySelector("#qr-error-message");
  const closeErrorModalButton = document.querySelector("#close-error-modal");

  const qrScannerModal = document.querySelector("#qr-scanner-modal");
  const qrScannerTitle = document.querySelector("#qr-scanner-title");
  const qrScannerVideo = document.querySelector("#qr-scanner-video");
  const qrScannerCanvas = document.querySelector("#qr-scanner-canvas");
  const qrScannerStatus = document.querySelector("#qr-scanner-status");
  const closeQrScannerButton = document.querySelector("#close-qr-scanner");
  const closeQrScannerSecondaryButton = document.querySelector("#close-qr-scanner-secondary");
  const retryQrScannerButton = document.querySelector("#retry-qr-scanner");

  const chatModal = document.querySelector("#chat-modal");
  const closeChatModalButton = document.querySelector("#close-chat-modal");
  const chatTitle = document.querySelector("#chat-title");
  const playerChatList = document.querySelector("#player-chat-list");
  const playerChatEmpty = document.querySelector("#player-chat-empty");
  const playerChatForm = document.querySelector("#player-chat-form");
  const playerChatInput = document.querySelector("#player-chat-input");
  const playerChatError = document.querySelector("#player-chat-error");
  const playerChatMuteNotice = document.querySelector("#player-chat-mute-notice");

  const chatModerationModal = document.querySelector("#chat-moderation-modal");
  const closeChatModerationButton = document.querySelector("#close-chat-moderation");
  const chatModerationTitle = document.querySelector("#chat-moderation-title");
  const chatModerationTarget = document.querySelector("#chat-moderation-target");
  const chatModerationDuration = document.querySelector("#chat-moderation-duration");
  const cancelChatModerationButton = document.querySelector("#cancel-chat-moderation");
  const confirmChatModerationButton = document.querySelector("#confirm-chat-moderation");
  const chatModerationError = document.querySelector("#chat-moderation-error");

  const rulesModal = document.querySelector("#rules-modal");
  const closeRulesModalButton = document.querySelector("#close-rules-modal");
  const rulesTitle = document.querySelector("#rules-title");

  const riddleModal = document.querySelector("#riddle-modal");
  const closeRiddleModalButton = document.querySelector("#close-riddle-modal");
  const riddleKicker = document.querySelector("#riddle-kicker");
  const riddleTitle = document.querySelector("#riddle-title");
  const riddleText = document.querySelector("#riddle-text");
  const openQrScannerFromRiddleButton = document.querySelector("#open-qr-scanner-from-riddle");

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
    const rawStatus = String(data.status || "waiting");
    const status =
      rawStatus === "started"
        ? "started"
        : rawStatus === "resetting"
          ? "resetting"
        : rawStatus === "final-countdown" || rawStatus === "finale"
          ? "final-countdown"
          : rawStatus === "finished"
            ? "finished"
            : "waiting";
    const winnerAt = timestampToMillis(data.winnerAt) || null;
    const countdownEndsAt =
      timestampToMillis(data.countdownEndsAt) ||
      (winnerAt ? winnerAt + FINALE_DURATION_MS : null);
    return {
      status,
      startedAt: timestampToMillis(data.startedAt) || null,
      startedBy: data.startedBy === ADMIN_NAME ? ADMIN_NAME : null,
      waitingPlayerCount: Math.max(0, Number(data.waitingPlayerCount) || 0),
      winnerId: data.winnerId ? String(data.winnerId) : null,
      winnerName: normalizeName(data.winnerName) || null,
      winnerAt,
      countdownEndsAt,
      finishedAt: timestampToMillis(data.finishedAt) || null,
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
      eliminated: Boolean(data.eliminated),
      joinedAt: timestampToMillis(data.joinedAt),
      updatedAt: timestampToMillis(data.updatedAt),
      chatReadAt: timestampToMillis(data.chatReadAt),
      mutedUntil: Math.max(0, timestampToMillis(data.mutedUntil)),
      rulesConfirmedFor: data.rulesConfirmedFor ? String(data.rulesConfirmedFor) : null,
      rulesConfirmedAt: timestampToMillis(data.rulesConfirmedAt),
    };
  }

  function isWaitingGame(gameState = readGameState()) {
    return gameState.status === "waiting";
  }

  function isFinaleGame(gameState = readGameState()) {
    return gameState.status === "final-countdown" || gameState.status === "finished";
  }

  function isWinner(player, gameState = readGameState()) {
    return Boolean(player && gameState.winnerId && player.id === gameState.winnerId);
  }

  function normalizeCloudMessage(id, data = {}) {
    const text = normalizeChatText(data.text);
    if (!text) return null;
    const role = data.role === "admin" ? "admin" : "player";
    const authorId = String(data.authorId ?? "").trim();
    return {
      id: String(id),
      authorName: role === "admin" ? ADMIN_NAME : normalizeName(data.authorName) || "Sobrevivente",
      authorId: role === "player" && authorId ? authorId : null,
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

  function updateCachedPlayer(playerId, changes) {
    const id = String(playerId);
    cloud.players = cloud.players.map((player) =>
      player.id === id ? { ...player, ...changes } : player
    );
    if (pendingPlayer?.id === id) pendingPlayer = { ...pendingPlayer, ...changes };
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

  function setAdminChatStateFromSnapshot(snapshot) {
    cloud.adminChatReadAt = snapshot.exists() ? timestampToMillis(snapshot.data()?.chatReadAt) : 0;
  }

  function playerQuery() {
    return firebaseApi.query(refs.players, firebaseApi.orderBy("updatedAt", "desc"));
  }

  function chatQuery() {
    return firebaseApi.query(refs.chat, firebaseApi.orderBy("createdAt", "desc"));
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
      adminChatState: firebaseApi.doc(db, ...gamePath, "admin", "chatState"),
      chat: firebaseApi.collection(db, ...gamePath, "chat"),
    };
    refs.player = (playerId) => firebaseApi.doc(refs.players, String(playerId));
    refs.chatMessage = (messageId) => firebaseApi.doc(refs.chat, String(messageId));
    refs.name = (normalizedName) =>
      firebaseApi.doc(refs.names, encodeURIComponent(String(normalizedName)));
  }

  async function ensureCloudDocuments() {
    const created = await firebaseApi.runTransaction(db, async (transaction) => {
      const gameSnapshot = await transaction.get(refs.game);
      const checklistSnapshot = await transaction.get(refs.checklist);
      const adminChatStateSnapshot = await transaction.get(refs.adminChatState);
      const now = Date.now();

      if (!gameSnapshot.exists()) {
        transaction.set(refs.game, {
          status: "waiting",
          startedAt: null,
          startedBy: null,
          waitingPlayerCount: 0,
          winnerId: null,
          winnerName: null,
          winnerAt: null,
          countdownEndsAt: null,
          finishedAt: null,
          updatedAt: now,
        });
      }
      if (!checklistSnapshot.exists()) {
        transaction.set(refs.checklist, defaultQrChecklist());
      }
      if (!adminChatStateSnapshot.exists()) {
        transaction.set(refs.adminChatState, { chatReadAt: 0, updatedAt: now });
      }
      return {
        game: !gameSnapshot.exists(),
        checklist: !checklistSnapshot.exists(),
        adminChatState: !adminChatStateSnapshot.exists(),
      };
    });

    // Registra a versão do formato da sala sem sobrescrever uma partida já existente.
    if (created.game) {
      await firebaseApi.setDoc(refs.game, { schemaVersion: 1 }, { merge: true });
    }
  }

  async function hydrateCloudCaches() {
    const [gameSnapshot, playersSnapshot, checklistSnapshot, chatSnapshot, adminChatStateSnapshot] = await Promise.all([
      firebaseApi.getDoc(refs.game),
      firebaseApi.getDocs(playerQuery()),
      firebaseApi.getDoc(refs.checklist),
      firebaseApi.getDocs(chatQuery()),
      firebaseApi.getDoc(refs.adminChatState),
    ]);
    cloud.gameState = normalizeGameState(gameSnapshot.data());
    setPlayersFromSnapshot(playersSnapshot);
    setChecklistFromSnapshot(checklistSnapshot);
    setChatFromSnapshot(chatSnapshot);
    setAdminChatStateFromSnapshot(adminChatStateSnapshot);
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

    firebaseApi.onSnapshot(
      refs.adminChatState,
      (snapshot) => {
        setAdminChatStateFromSnapshot(snapshot);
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
        "writeBatch",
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
    const gameState = readGameState();
    const players = cloud.players.map((player) => ({
      ...player,
      eliminated: isPlayerEliminated(player, gameState),
    }));
    if (pendingPlayer && !players.some((player) => player.id === pendingPlayer.id)) {
      players.push({
        ...pendingPlayer,
        eliminated: isPlayerEliminated(pendingPlayer, gameState),
      });
    }
    return players;
  }

  function readGameState() {
    return { ...cloud.gameState };
  }

  function isPlayerEliminated(player, gameState = readGameState()) {
    if (!player || isWinner(player, gameState)) return false;
    return Boolean(player.eliminated || (gameState.status === "finished" && gameState.winnerId));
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
    return adminAuthenticated;
  }

  function setAdminAuthenticated(value) {
    adminAuthenticated = Boolean(value);
    return true;
  }

  function startRulesToken(gameState = readGameState(), player = getActivePlayer()) {
    if (!player || !gameState.startedAt) return null;
    return `${player.id}:${gameState.startedAt}`;
  }

  function readStartRulesAcknowledgement(gameState = readGameState(), player = getActivePlayer()) {
    const token = startRulesToken(gameState, player);
    if (!token) return null;
    const confirmedAt = Number(player?.rulesConfirmedAt);
    return player?.rulesConfirmedFor === token && Number.isFinite(confirmedAt) && confirmedAt > 0
      ? { token, confirmedAt }
      : null;
  }

  function rollbackStartRulesAcknowledgement(acknowledgement, playerId) {
    const gameState = readGameState();
    const player = getActivePlayer();
    if (player?.id !== playerId || player.rulesConfirmedFor !== acknowledgement.token) return;

    updateCachedPlayer(playerId, { rulesConfirmedFor: null, rulesConfirmedAt: 0 });
    if (
      gameState.status === "started" &&
      player.stage === 0 &&
      startRulesToken(gameState, player) === acknowledgement.token
    ) {
      clearTensionTimer();
      dismissOpenModals();
      riddleAvailable = false;
      showStartRules(gameState, getActivePlayer());
    }
  }

  function persistStartRulesAcknowledgement(acknowledgement, playerId) {
    if (!cloudReady || cloudFailed || !acknowledgement || !playerId) return;
    void firebaseApi
      .runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        const gameState = normalizeGameState(gameSnapshot.data());
        const playerReference = refs.player(playerId);
        const playerSnapshot = await transaction.get(playerReference);
        if (
          !playerSnapshot.exists() ||
          gameState.status !== "started" ||
          startRulesToken(gameState, { id: playerId }) !== acknowledgement.token
        ) {
          return false;
        }
        transaction.set(
          playerReference,
          {
            rulesConfirmedFor: acknowledgement.token,
            rulesConfirmedAt: acknowledgement.confirmedAt,
          },
          { merge: true }
        );
        return true;
      })
      .then((saved) => {
        if (saved) return;
        rollbackStartRulesAcknowledgement(acknowledgement, playerId);
      })
      .catch((error) => {
        console.error("Terror Gran Vita: não foi possível salvar a confirmação das regras", error);
        rollbackStartRulesAcknowledgement(acknowledgement, playerId);
      });
  }

  function saveStartRulesAcknowledgement(gameState = readGameState(), player = getActivePlayer()) {
    if (!cloudReady || cloudFailed) return null;
    const token = startRulesToken(gameState, player);
    if (!token) return null;
    const acknowledgement = { token, confirmedAt: Date.now() };
    updateCachedPlayer(player.id, {
      rulesConfirmedFor: acknowledgement.token,
      rulesConfirmedAt: acknowledgement.confirmedAt,
    });
    persistStartRulesAcknowledgement(acknowledgement, player.id);
    return acknowledgement;
  }

  function remainingStartWarning(gameState = readGameState(), player = getActivePlayer()) {
    const acknowledgement = readStartRulesAcknowledgement(gameState, player);
    if (!acknowledgement) return null;
    return Math.max(0, acknowledgement.confirmedAt + START_WARNING_DURATION_MS - Date.now());
  }

  function isStartFlowPending(gameState = readGameState(), player = getActivePlayer()) {
    if (gameState.status !== "started" || !player || player.stage > 0 || player.completed) return false;
    return remainingStartWarning(gameState, player) === null || remainingStartWarning(gameState, player) > 0;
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
    if (player.completed) return "Venceu a morte";
    if (player.eliminated) return "Eliminado pelo tempo";
    return `Fase ${player.stage} de ${LAST_STAGE}`;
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
    const gameState = readGameState();
    leaderboardList.replaceChildren();
    emptyState.hidden = entries.length > 0;

    const content = document.createDocumentFragment();
    entries.forEach((entry, index) => {
      const item = document.createElement("li");
      item.className = entry.completed
        ? "leaderboard-item leaderboard-item--completed"
        : entry.eliminated
          ? "leaderboard-item leaderboard-item--eliminated"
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
        entry.completed
          ? "Venceu a morte na fase 12"
          : entry.eliminated
            ? "Eliminado pelo tempo"
            : `Fase ${entry.stage}`
      );

      const stageLabel = document.createElement("span");
      stageLabel.textContent = entry.completed ? "Venceu" : entry.eliminated ? "Fim" : "Fase";
      const stageNumber = document.createElement("strong");
      stageNumber.textContent = entry.completed ? "✓" : entry.eliminated ? "00" : String(entry.stage).padStart(2, "0");

      stage.append(stageLabel, stageNumber);
      item.append(rank, name, stage);
      content.append(item);
    });

    leaderboardList.append(content);
    const currentPlayer = entries.find((entry) => entry.id === currentPlayerId);
    currentPlayerLabel.textContent = currentPlayer
      ? `Jogando como ${currentPlayer.name} · ${progressText(currentPlayer)}`
      : "Acompanhe quem chegou mais longe.";
    returnToVictoryButton.hidden = !(
      currentPlayer &&
      isWinner(currentPlayer, gameState) &&
      isFinaleGame(gameState)
    );
  }

  function renderWelcomeRoster() {
    const entries = sortedEntries(readLeaderboard());
    welcomePlayerList.replaceChildren();
    welcomePlayerEmpty.hidden = entries.length > 0;
    welcomePlayerCount.textContent =
      entries.length === 1 ? "1 presente" : `${entries.length} presentes`;

    const content = document.createDocumentFragment();
    entries.forEach((entry) => {
      const item = document.createElement("li");
      item.className = entry.completed
        ? "welcome-player welcome-player--winner"
        : entry.eliminated
          ? "welcome-player welcome-player--eliminated"
          : "welcome-player";
      const name = document.createElement("span");
      name.textContent = entry.name;
      const state = document.createElement("span");
      state.textContent = entry.completed ? "Venceu" : entry.eliminated ? "Eliminado" : "Na sala";
      item.append(name, state);
      content.append(item);
    });
    welcomePlayerList.append(content);
  }

  function renderLobby() {
    const entries = sortedEntries(readLeaderboard());
    const player = getActivePlayer(entries);

    lobbyPlayer.textContent = player ? `Você é ${player.name}.` : "Jogador não identificado.";
    lobbyPlayerList.replaceChildren();
    lobbyPlayerEmpty.hidden = entries.length > 0;

    const content = document.createDocumentFragment();
    entries.forEach((entry) => {
      const item = document.createElement("li");
      item.className = entry.id === currentPlayerId
        ? "waiting-player-list__item waiting-player-list__item--current"
        : "waiting-player-list__item";

      const name = document.createElement("span");
      name.className = "waiting-player-list__name";
      name.textContent = entry.name;

      const state = document.createElement("span");
      state.className = "waiting-player-list__state";
      state.textContent = entry.id === currentPlayerId ? "Você" : "Aguardando";
      item.append(name, state);
      content.append(item);
    });
    lobbyPlayerList.append(content);
    leaveLobbyButton.hidden = !isWaitingGame();
  }

  function renderAdminPlayers() {
    const gameState = readGameState();
    const entries = sortedEntries(readLeaderboard());
    adminPlayerList.replaceChildren();
    adminEmptyState.hidden = entries.length > 0;
    startSurvivalButton.hidden = !isWaitingGame(gameState);
    startSurvivalButton.disabled = isWaitingGame(gameState) && entries.length === 0;
    resetSurvivalButton.disabled =
      !cloudReady || cloudFailed || resetInProgress || gameState.status === "resetting";

    if (isWaitingGame(gameState)) {
      adminStatus.textContent = `Sala aberta · ${entries.length} ${entries.length === 1 ? "jogador" : "jogadores"} aguardando.`;
      adminFeedback.textContent =
        entries.length === 0 ? "Aguardando ao menos um jogador para iniciar." : "";
    } else if (gameState.status === "started") {
      adminStatus.textContent = "Sobrevivência iniciada · entradas e saídas encerradas.";
      adminFeedback.textContent = "A sala foi fechada. O jogo está em andamento.";
    } else if (gameState.status === "resetting") {
      adminStatus.textContent = "Reset em andamento · a sala permanece fechada durante a limpeza.";
      adminFeedback.textContent = "Removendo jogadores e reservas de nomes da sala…";
    } else if (gameState.status === "final-countdown") {
      adminStatus.textContent = `${gameState.winnerName || "Um sobrevivente"} venceu a morte. A contagem final está ativa.`;
      adminFeedback.textContent = "Use o reset apenas quando a experiência tiver terminado.";
    } else {
      adminStatus.textContent = `${gameState.winnerName || "Um sobrevivente"} escapou. O pesadelo foi encerrado.`;
      adminFeedback.textContent = "A sala pode ser aberta novamente pelo botão de reset.";
    }

    const content = document.createDocumentFragment();
    entries.forEach((entry, index) => {
      const item = document.createElement("li");
      item.className = entry.completed
        ? "leaderboard-item leaderboard-item--completed"
        : entry.eliminated
          ? "leaderboard-item leaderboard-item--eliminated"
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

      if (isWaitingGame(gameState)) {
        statusLabel.textContent = "Status";
        statusValue.textContent = "Aguardando";
      } else if (entry.completed) {
        statusLabel.textContent = "Status";
        statusValue.textContent = "Venceu";
      } else if (entry.eliminated) {
        statusLabel.textContent = "Status";
        statusValue.textContent = "Eliminado";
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
      qrCell.dataset.label = "QR";
      qrCell.textContent = String(phase).padStart(2, "0");
      const locationCell = document.createElement("td");
      locationCell.dataset.label = "Local";
      locationCell.textContent = location;
      const statusCell = document.createElement("td");
      statusCell.dataset.label = "Status";
      const select = document.createElement("select");
      select.setAttribute("aria-label", `Status do QR ${phase}`);

      QR_STATUS_OPTIONS.forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        select.append(option);
      });

      select.value = checklist[phase];

      select.addEventListener("change", () => void updateQrStatus(phase, select.value, select));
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

  function renderChatList(list, emptyStateElement, messages, { moderationEnabled = false } = {}) {
    list.replaceChildren();
    emptyStateElement.hidden = messages.length > 0;
    const content = document.createDocumentFragment();

    messages.forEach((message) => {
      const item = document.createElement("li");
      item.className =
        message.role === "admin" ? "chat-message chat-message--admin" : "chat-message chat-message--player";
      const meta = document.createElement("div");
      meta.className = "chat-message-meta";
      const author = document.createElement("span");
      author.className = "chat-message-author";
      author.textContent = message.role === "admin" ? ADMIN_NAME : message.authorName;
      const time = document.createElement("span");
      time.className = "chat-message-time";
      time.textContent = formatMessageTime(message.createdAt);
      const text = document.createElement("p");
      text.textContent = message.text;
      meta.append(author, time);
      item.append(meta, text);

      if (moderationEnabled && message.role === "player") {
        const actions = document.createElement("div");
        actions.className = "chat-message-actions";
        const deleteButton = document.createElement("button");
        deleteButton.className = "chat-delete-button";
        deleteButton.type = "button";
        deleteButton.textContent = "🗑 Apagar";
        deleteButton.setAttribute(
          "aria-label",
          `Apagar a mensagem de ${message.authorName} e escolher o silenciamento`
        );
        deleteButton.addEventListener("click", () => openChatModeration(message));
        actions.append(deleteButton);
        item.append(actions);
      }

      content.append(item);
    });

    list.append(content);
  }

  function latestChatTimestamp() {
    return readChat().at(-1)?.createdAt || 0;
  }

  function chatReadAtFor(viewerRole) {
    if (viewerRole === "admin") return cloud.adminChatReadAt || 0;
    return getActivePlayer()?.chatReadAt || 0;
  }

  function updateChatReadCache(viewerRole, readAt, playerId = currentPlayerId) {
    if (viewerRole === "admin") {
      cloud.adminChatReadAt = readAt;
      return;
    }
    if (playerId) updateCachedPlayer(playerId, { chatReadAt: readAt });
  }

  function persistChatReadAt(viewerRole, readAt, playerId, previousReadAt) {
    if (!cloudReady || cloudFailed) return;
    const reference = viewerRole === "admin" ? refs.adminChatState : refs.player(playerId);
    if (!reference) return;

    void firebaseApi
      .runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        if (normalizeGameState(gameSnapshot.data()).status === "resetting") return false;

        const receiptSnapshot = await transaction.get(reference);
        if (viewerRole === "player" && !receiptSnapshot.exists()) return false;
        const storedReadAt = receiptSnapshot.exists()
          ? timestampToMillis(receiptSnapshot.data()?.chatReadAt)
          : 0;
        if (storedReadAt >= readAt) return true;

        transaction.set(
          reference,
          { chatReadAt: readAt, chatReadUpdatedAt: Date.now() },
          { merge: true }
        );
        return true;
      })
      .then((saved) => {
        if (saved) return;
        if (chatReadAtFor(viewerRole) === readAt) {
          updateChatReadCache(viewerRole, previousReadAt, playerId);
        }
      })
      .catch((error) => {
        console.error("Terror Gran Vita: não foi possível salvar o recibo de leitura do chat", error);
        if (chatReadAtFor(viewerRole) === readAt) {
          updateChatReadCache(viewerRole, previousReadAt, playerId);
        }
      });
  }

  function markChatSeen(viewerRole) {
    if (!cloudReady || cloudFailed) return false;
    const newest = latestChatTimestamp();
    const previousReadAt = chatReadAtFor(viewerRole);
    const playerId = viewerRole === "player" ? currentPlayerId : null;
    if (!newest || newest <= previousReadAt || (viewerRole === "player" && !playerId)) return false;

    updateChatReadCache(viewerRole, newest, playerId);
    persistChatReadAt(viewerRole, newest, playerId, previousReadAt);
    return true;
  }

  function unreadChatCount(role, lastSeenAt) {
    const normalizedLastSeenAt = Number(lastSeenAt) || 0;
    return readChat().filter(
      (message) => message.role === role && message.createdAt > normalizedLastSeenAt
    ).length;
  }

  function badgeLabel(count, role) {
    const source = role === "admin" ? "de haahha" : "de jogador";
    return count === 1 ? `1 mensagem nova ${source}` : `${count} mensagens novas ${source}`;
  }

  function renderChatBadges(stack, playerBadge, adminBadge, playerUnread, adminUnread) {
    const totalUnread = playerUnread + adminUnread;
    stack.hidden = totalUnread === 0;

    playerBadge.hidden = playerUnread === 0;
    playerBadge.textContent = playerUnread > 9 ? "9+" : String(playerUnread);
    playerBadge.setAttribute("aria-label", badgeLabel(playerUnread, "player"));

    adminBadge.hidden = adminUnread === 0;
    adminBadge.textContent = adminUnread > 9 ? "9+" : String(adminUnread);
    adminBadge.setAttribute("aria-label", badgeLabel(adminUnread, "admin"));
  }

  function updatePlayerChatToggle(playerUnread, adminUnread) {
    const totalUnread = playerUnread + adminUnread;
    renderChatBadges(
      playerChatBadges,
      playerChatPlayerBadge,
      playerChatAdminBadge,
      playerUnread,
      adminUnread
    );
    chatToggle.classList.toggle("floating-action--unread", totalUnread > 0);
    chatToggle.classList.toggle("floating-action--unread-player", playerUnread > 0);
    chatToggle.classList.toggle("floating-action--unread-admin", adminUnread > 0);

    const labels = [];
    if (playerUnread) labels.push(badgeLabel(playerUnread, "player"));
    if (adminUnread) labels.push(badgeLabel(adminUnread, "admin"));
    chatToggle.setAttribute(
      "aria-label",
      labels.length ? `Abrir chat: ${labels.join(", ")}` : "Abrir chat"
    );
  }

  function clearMuteExpiryTimer() {
    if (muteExpiryTimer !== null) {
      window.clearTimeout(muteExpiryTimer);
      muteExpiryTimer = null;
    }
  }

  function remainingMuteMilliseconds(player, now = Date.now()) {
    return Math.max(0, Number(player?.mutedUntil) - now);
  }

  function isPlayerMuted(player, now = Date.now()) {
    return remainingMuteMilliseconds(player, now) > 0;
  }

  function formatMuteRemaining(remainingMilliseconds) {
    const totalSeconds = Math.max(1, Math.ceil(remainingMilliseconds / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (minutes > 0 && seconds > 0) {
      return `${minutes} min e ${seconds} s`;
    }
    if (minutes > 0) return `${minutes} min`;
    return `${seconds} s`;
  }

  function mutedChatMessage(mutedUntil) {
    const remaining = Math.max(0, Number(mutedUntil) - Date.now());
    return `Você está silenciado por haahha. Tempo restante: ${formatMuteRemaining(remaining)}.`;
  }

  function renderPlayerChatMuteState(player = getActivePlayer()) {
    clearMuteExpiryTimer();
    const muted = isPlayerMuted(player);
    const submitButton = playerChatForm.querySelector('button[type="submit"]');

    playerChatMuteNotice.hidden = !muted;
    playerChatMuteNotice.textContent = muted ? mutedChatMessage(player.mutedUntil) : "";
    playerChatInput.disabled = muted;
    if (submitButton) submitButton.disabled = muted;

    if (!muted) return;

    const remaining = remainingMuteMilliseconds(player);
    muteExpiryTimer = window.setTimeout(() => {
      muteExpiryTimer = null;
      renderPlayerChat();
    }, Math.min(remaining + 100, 60 * 1000));
  }

  function renderPlayerChat() {
    const player = getActivePlayer();
    if (!player) {
      clearMuteExpiryTimer();
      playerChatMuteNotice.hidden = true;
      playerChatMuteNotice.textContent = "";
      playerChatInput.disabled = false;
      const submitButton = playerChatForm.querySelector('button[type="submit"]');
      if (submitButton) submitButton.disabled = false;
      updatePlayerChatToggle(0, 0);
      return;
    }
    renderPlayerChatMuteState(player);
    const messages = readChat();
    const chatReadAt = chatReadAtFor("player");
    renderChatList(playerChatList, playerChatEmpty, messages);
    updatePlayerChatToggle(
      unreadChatCount("player", chatReadAt),
      unreadChatCount("admin", chatReadAt)
    );
  }

  function renderAdminChat() {
    if (!isAdminAuthenticated()) return;
    const messages = readChat();
    const chatReadAt = chatReadAtFor("admin");
    renderChatList(adminChatList, adminChatEmpty, messages, { moderationEnabled: true });
    renderChatBadges(
      adminChatBadges,
      adminPlayerChatBadge,
      adminHaahhaChatBadge,
      unreadChatCount("player", chatReadAt),
      unreadChatCount("admin", chatReadAt)
    );
  }

  function renderChatViews() {
    if (!chatModal.hidden) markChatSeen("player");
    if (adminRequested && isAdminAuthenticated() && !adminScreen.hidden) markChatSeen("admin");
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
    renderWelcomeRoster();
    renderLobby();
    renderChatViews();
    if (adminRequested && isAdminAuthenticated()) renderAdmin();
    updateFloatingActions();
  }

  function updateFloatingActions() {
    const player = getActivePlayer();
    const gameState = readGameState();
    const canChat =
      !adminRequested &&
      Boolean(player) &&
      riddleAvailable &&
      !isFinaleGame(gameState) &&
      gameState.status !== "resetting";
    const canUseGameTools = canChat && gameState.status === "started";
    const canScan = canUseGameTools && !player.completed && !player.eliminated;

    chatToggle.hidden = !canChat;
    rulesToggle.hidden = !canUseGameTools;
    riddleToggle.hidden = !canUseGameTools || !riddleAvailable;
    openQrScannerButton.hidden = !canScan;
    openQrScannerFromPhaseButton.hidden = !canScan;
    openQrScannerFromRiddleButton.hidden = !canScan;
    floatingActions.hidden = !canChat;
  }

  function showWelcome(message = "") {
    clearTensionTimer();
    clearFinaleTimer();
    riddleAvailable = false;
    if (!isWaitingGame()) {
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
    if (!isWaitingGame()) {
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
    clearFinaleTimer();
    stopQrScanner();
    leaveLobbyButton.hidden = true;
    showOnlyScreen(entryClosedScreen);
    updateFloatingActions();
    if (focus) focusElement(entryClosedTitle);
  }

  function showAdminLogin({ focus = true } = {}) {
    clearTensionTimer();
    clearFinaleTimer();
    stopQrScanner();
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

  function showStartRules(gameState = readGameState(), player = getActivePlayer()) {
    const token = startRulesToken(gameState, player);
    if (!token) return;

    riddleAvailable = false;
    startRulesModal.hidden = false;
    survivalWarningModal.hidden = true;
    document.body.classList.add("is-modal-open");
    focusElement(startRulesTitle);
    updateFloatingActions();
  }

  function releaseInitialHint(token) {
    const gameState = readGameState();
    const player = getActivePlayer();
    if (
      token !== startRulesToken(gameState, player) ||
      gameState.status !== "started" ||
      !player ||
      player.stage > 0 ||
      player.completed ||
      player.eliminated
    ) {
      return;
    }

    clearTensionTimer();
    survivalWarningModal.hidden = true;
    startRulesModal.hidden = true;
    updateModalPageLock();
    riddleAvailable = true;
    showInitialHint();
  }

  function showSurvivalWarning(token, duration = START_WARNING_DURATION_MS) {
    const gameState = readGameState();
    const player = getActivePlayer();
    if (token !== startRulesToken(gameState, player)) return;

    clearTensionTimer();
    riddleAvailable = false;
    startRulesModal.hidden = true;
    survivalWarningModal.hidden = false;
    document.body.classList.add("is-modal-open");
    focusElement(survivalWarningTitle);
    updateFloatingActions();

    tensionTimer = window.setTimeout(() => {
      tensionTimer = null;
      releaseInitialHint(token);
    }, Math.max(0, duration));
  }

  function confirmStartRules() {
    const gameState = readGameState();
    const player = getActivePlayer();
    if (gameState.status !== "started" || !player || player.stage > 0 || player.completed) return;

    const acknowledgement = saveStartRulesAcknowledgement(gameState, player);
    if (!acknowledgement) return;
    showSurvivalWarning(acknowledgement.token, START_WARNING_DURATION_MS);
  }

  function startTensionSequence(gameState = readGameState()) {
    if (adminRequested || gameState.status !== "started") return;

    const player = getActivePlayer();
    if (!player) {
      showEntryClosed();
      return;
    }
    if (player.stage > 0 || player.completed || player.eliminated) {
      riddleAvailable = true;
      showLeaderboard({ focus: false });
      return;
    }

    const startToken = startRulesToken(gameState, player) || String(gameState.startedAt || "started");
    if (tensionShownFor === startToken) return;

    tensionShownFor = startToken;
    riddleAvailable = false;
    clearTensionTimer();
    dismissOpenModals();
    leaveLobbyButton.hidden = true;
    showLeaderboard({ focus: false });

    const remainingWarning = remainingStartWarning(gameState, player);
    if (remainingWarning === null) {
      showStartRules(gameState, player);
    } else if (remainingWarning > 0) {
      showSurvivalWarning(startToken, remainingWarning);
    } else {
      releaseInitialHint(startToken);
    }
  }

  function clearFinaleTimer() {
    if (finaleTimer !== null) {
      clearInterval(finaleTimer);
      finaleTimer = null;
    }
    if (finaleFinalizationTimer !== null) {
      clearTimeout(finaleFinalizationTimer);
      finaleFinalizationTimer = null;
    }
    finaleTimerDeadline = null;
    finaleFinalizationDeadline = null;
    finaleFinalizationRequested = false;
  }

  function formatCountdown(milliseconds) {
    const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  async function finalizeFinaleWhenDue(deadline) {
    if (finaleFinalizationRequested || !cloudReady || cloudFailed) return;
    finaleFinalizationRequested = true;
    try {
      await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        const gameState = normalizeGameState(gameSnapshot.data());
        if (gameState.status !== "final-countdown") return;
        if (gameState.countdownEndsAt && Date.now() < gameState.countdownEndsAt) return;

        const finishedAt = Date.now();
        transaction.set(
          refs.game,
          {
            status: "finished",
            finishedAt,
            countdownEndsAt: deadline || gameState.countdownEndsAt || finishedAt,
            updatedAt: finishedAt,
          },
          { merge: true }
        );
      });
    } catch (error) {
      finaleFinalizationRequested = false;
      reportCloudError(error);
    }
  }

  function scheduleFinaleFinalization(gameState = readGameState()) {
    if (gameState.status !== "final-countdown") return;
    const deadline = gameState.countdownEndsAt || Date.now();
    if (finaleFinalizationDeadline === deadline) return;
    if (finaleFinalizationTimer !== null) clearTimeout(finaleFinalizationTimer);
    finaleFinalizationDeadline = deadline;
    finaleFinalizationTimer = setTimeout(() => {
      finaleFinalizationTimer = null;
      void finalizeFinaleWhenDue(deadline);
    }, Math.max(0, deadline - Date.now()) + 50);
  }

  function showFinaleScreen(gameState = readGameState()) {
    const deadline = gameState.countdownEndsAt || Date.now();
    clearTensionTimer();
    dismissOpenModals();
    stopQrScanner();
    riddleAvailable = false;
    finaleWinner.textContent = `${gameState.winnerName || "Um sobrevivente"} venceu a morte e escapou.`;
    showOnlyScreen(finaleScreen);
    updateFloatingActions();
    focusElement(finaleTitle);

    const tick = () => {
      const remaining = Math.max(0, deadline - Date.now());
      finaleCountdown.textContent = formatCountdown(remaining);
      if (remaining > 0 && gameState.status === "final-countdown") {
        finaleStatus.textContent = "A escuridão está se aproximando…";
        return;
      }

      finaleCountdown.textContent = "00:00";
      finaleStatus.textContent = "O tempo acabou. A morte levou os sobreviventes restantes.";
      if (finaleTimer !== null) {
        clearInterval(finaleTimer);
        finaleTimer = null;
      }
      if (gameState.status === "final-countdown") void finalizeFinaleWhenDue(deadline);
    };

    const shouldRunTimer = gameState.status === "final-countdown" && deadline > Date.now();
    if (!shouldRunTimer) {
      clearFinaleTimer();
      finaleTimerDeadline = deadline;
      tick();
      return;
    }

    if (finaleTimerDeadline !== deadline) {
      clearFinaleTimer();
      finaleTimerDeadline = deadline;
      tick();
      finaleTimer = setInterval(tick, 250);
    } else {
      tick();
    }
  }

  function showWinnerOutcome(gameState = readGameState()) {
    clearFinaleTimer();
    scheduleFinaleFinalization(gameState);
    const winnerToken = String(gameState.winnerAt || gameState.countdownEndsAt || "winner");
    riddleAvailable = true;
    showLeaderboard({ focus: false });
    if (winnerExperienceShownFor === winnerToken) return;
    winnerExperienceShownFor = winnerToken;
    showPhaseExperience(LAST_STAGE, gameState);
  }

  function modalList() {
    return [
      startRulesModal,
      survivalWarningModal,
      phaseModal,
      qrScannerModal,
      qrErrorModal,
      chatModal,
      chatModerationModal,
      rulesModal,
      riddleModal,
    ];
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
    else if (!finaleScreen.hidden) focusElement(finaleTitle);
    else if (!entryClosedScreen.hidden) focusElement(entryClosedTitle);
    else if (!adminScreen.hidden) focusElement(adminTitle);
    else if (!adminLoginScreen.hidden) focusElement(adminPasswordInput);
    else focusElement(playerNameInput);
  }

  function clearPhaseImpactTimer() {
    if (phaseImpactTimer !== null) {
      clearTimeout(phaseImpactTimer);
      phaseImpactTimer = null;
    }
    phaseImpactToken = null;
    phaseImpactRelease = null;
    phaseImpactLocked = false;
  }

  function clearVictoryRevealTimer() {
    if (victoryRevealTimer !== null) {
      clearTimeout(victoryRevealTimer);
      victoryRevealTimer = null;
    }
    victoryRevealToken = null;
    victoryImpactLocked = false;
  }

  function exitPhaseFullscreen() {
    if (!phaseImpactFullscreenRequested) return;
    phaseImpactFullscreenRequested = false;
    try {
      if (
        document.fullscreenElement &&
        (document.fullscreenElement === phaseModal || document.fullscreenElement === phaseVideo) &&
        typeof document.exitFullscreen === "function"
      ) {
        const leavingFullscreen = document.exitFullscreen();
        if (leavingFullscreen?.catch) leavingFullscreen.catch(() => {});
      } else if (phaseVideo.webkitDisplayingFullscreen && typeof phaseVideo.webkitExitFullscreen === "function") {
        phaseVideo.webkitExitFullscreen();
      }
    } catch {
      // O overlay CSS ainda ocupa toda a tela quando a API nativa não está disponível.
    }
  }

  function requestPhaseFullscreen() {
    phaseImpactFullscreenRequested = true;
    try {
      if (typeof phaseModal.requestFullscreen === "function") {
        const enteringFullscreen = phaseModal.requestFullscreen();
        if (enteringFullscreen?.catch) {
          enteringFullscreen.catch(() => {
            phaseImpactFullscreenRequested = false;
          });
        }
      } else if (typeof phaseVideo.webkitEnterFullscreen === "function") {
        phaseVideo.webkitEnterFullscreen();
      } else {
        phaseImpactFullscreenRequested = false;
      }
    } catch {
      phaseImpactFullscreenRequested = false;
    }
  }

  function resetVideo() {
    clearPhaseImpactTimer();
    exitPhaseFullscreen();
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
    phaseVideo.loop = false;
    phaseVideo.muted = false;
    videoStatus.hidden = true;
    videoStatus.textContent = "";
  }

  function closePhaseModal() {
    if (phaseModal.hidden || phaseImpactLocked || victoryImpactLocked) return;
    clearVictoryRevealTimer();
    resetVideo();
    phaseModal.classList.remove("phase-modal--impact", "phase-modal--victory", "phase-modal--victory-reveal");
    phaseModal.hidden = true;
    updateModalPageLock();
    restorePageFocus();
  }

  function stopQrScanner() {
    qrScannerSession += 1;
    if (qrScannerFrame !== null) {
      cancelAnimationFrame(qrScannerFrame);
      qrScannerFrame = null;
    }
    if (qrScannerStream) {
      qrScannerStream.getTracks().forEach((track) => track.stop());
      qrScannerStream = null;
    }
    try {
      qrScannerVideo.pause();
    } catch {
      // Alguns navegadores não permitem pausar um vídeo antes do primeiro frame.
    }
    qrScannerVideo.srcObject = null;
  }

  function closeQrScanner({ restoreFocus = true } = {}) {
    stopQrScanner();
    if (qrScannerModal.hidden) return;
    qrScannerModal.hidden = true;
    updateModalPageLock();
    if (restoreFocus) restorePageFocus();
  }

  function closeErrorModal() {
    if (qrErrorModal.hidden) return;
    qrErrorModal.hidden = true;
    updateModalPageLock();
    restorePageFocus();
  }

  function closeChatModal() {
    if (chatModal.hidden) return;
    markChatSeen("player");
    renderPlayerChat();
    chatModal.hidden = true;
    updateModalPageLock();
    restorePageFocus();
  }

  function closeChatModeration() {
    if (chatModerationModal.hidden || chatModerationInProgress) return;
    pendingChatModeration = null;
    chatModerationError.textContent = "";
    chatModerationModal.hidden = true;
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
    clearTensionTimer();
    clearVictoryRevealTimer();
    pendingChatModeration = null;
    chatModerationError.textContent = "";
    if (!phaseModal.hidden || phaseImpactLocked) resetVideo();
    if (!qrScannerModal.hidden || qrScannerStream) stopQrScanner();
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

  function getQrBarcodeDetector() {
    if (qrBarcodeDetectorChecked) return qrBarcodeDetector;
    qrBarcodeDetectorChecked = true;
    if (typeof window.BarcodeDetector !== "function") return null;
    try {
      qrBarcodeDetector = new window.BarcodeDetector({ formats: ["qr_code"] });
    } catch (error) {
      console.warn("Terror Gran Vita: BarcodeDetector não disponível", error);
      qrBarcodeDetector = null;
    }
    return qrBarcodeDetector;
  }

  function stageFromQrPayload(payload) {
    const rawPayload = String(payload ?? "").trim();
    if (!rawPayload) return null;

    try {
      const url = new URL(rawPayload, window.location.href);
      const phases = url.searchParams.getAll("fase");
      if (phases.length === 1 && /^(?:[1-9]|1[0-2])$/.test(phases[0])) {
        return Number(phases[0]);
      }
    } catch {
      // Conteúdos curtos como "fase=1" são tratados abaixo.
    }

    const directMatch = rawPayload.match(/^\s*(?:fase\s*[:=\-]?\s*)?([1-9]|1[0-2])\s*$/i);
    return directMatch ? Number(directMatch[1]) : null;
  }

  function canScanCurrentQr() {
    const player = getActivePlayer();
    const gameState = readGameState();
    return Boolean(
      player &&
        gameState.status === "started" &&
        riddleAvailable &&
        !isStartFlowPending(gameState, player) &&
        !player.completed &&
        !player.eliminated
    );
  }

  async function scanQrCameraFrame(session) {
    if (session !== qrScannerSession || qrScannerModal.hidden || !qrScannerStream) return;

    let payload = "";
    try {
      if (qrScannerVideo.readyState >= 2) {
        const detector = getQrBarcodeDetector();
        if (detector) {
          try {
            const codes = await detector.detect(qrScannerVideo);
            payload = codes[0]?.rawValue || "";
          } catch (error) {
            console.warn("Terror Gran Vita: fallback do leitor QR ativado", error);
            qrBarcodeDetector = null;
          }
        }
        if (!payload && typeof window.jsQR === "function") {
          const width = qrScannerVideo.videoWidth;
          const height = qrScannerVideo.videoHeight;
          if (width && height) {
            qrScannerCanvas.width = width;
            qrScannerCanvas.height = height;
            const context = qrScannerCanvas.getContext("2d", { willReadFrequently: true });
            if (context) {
              context.drawImage(qrScannerVideo, 0, 0, width, height);
              const imageData = context.getImageData(0, 0, width, height);
              payload = window.jsQR(imageData.data, width, height, {
                inversionAttempts: "dontInvert",
              })?.data || "";
            }
          }
        }
      }
    } catch (error) {
      console.warn("Terror Gran Vita: falha ao ler frame do QR", error);
    }

    if (session !== qrScannerSession || qrScannerModal.hidden) return;
    if (payload) {
      const stage = stageFromQrPayload(payload);
      if (!stage) {
        qrScannerStatus.textContent = "Este QR Code não pertence a uma fase válida. Procure um código de 1 a 12.";
        window.setTimeout(() => void scanQrCameraFrame(session), 700);
        return;
      }

      qrScannerStatus.textContent = `QR da fase ${stage} reconhecido. Validando…`;
      closeQrScanner({ restoreFocus: false });
      await processScannedPhase(stage);
      return;
    }

    qrScannerFrame = requestAnimationFrame(() => void scanQrCameraFrame(session));
  }

  async function startQrScanner() {
    stopQrScanner();
    const session = ++qrScannerSession;
    const detector = getQrBarcodeDetector();
    if (!detector && typeof window.jsQR !== "function") {
      qrScannerStatus.textContent =
        "Este navegador ainda não carregou um leitor de QR. Verifique a internet e toque em “Tentar novamente”.";
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      qrScannerStatus.textContent =
        "A câmera não é compatível com este navegador. Abra o jogo em HTTPS em um celular atualizado.";
      return;
    }

    qrScannerStatus.textContent = "Solicitando acesso à câmera traseira…";
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      if (session !== qrScannerSession || qrScannerModal.hidden) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      qrScannerStream = stream;
      qrScannerVideo.srcObject = stream;
      await qrScannerVideo.play();
      if (session !== qrScannerSession || qrScannerModal.hidden) return;
      qrScannerStatus.textContent = "Câmera ativa. Centralize o QR Code dentro da imagem.";
      void scanQrCameraFrame(session);
    } catch (error) {
      console.error("Terror Gran Vita: não foi possível abrir a câmera", error);
      if (session !== qrScannerSession) return;
      stopQrScanner();
      const denied = error?.name === "NotAllowedError" || error?.name === "SecurityError";
      qrScannerStatus.textContent = denied
        ? "Permissão de câmera negada. Libere a câmera nas configurações do navegador e tente novamente."
        : "Não foi possível abrir a câmera traseira. Feche outros aplicativos que a estejam usando e tente novamente.";
    }
  }

  async function openQrScanner() {
    if (!canScanCurrentQr()) {
      showQrError(
        "Leitor indisponível",
        "O leitor funciona apenas durante uma fase ativa, antes de alguém vencer a morte."
      );
      return;
    }
    dismissOpenModals();
    qrScannerStatus.textContent = "Preparando a câmera…";
    openModal(qrScannerModal, qrScannerTitle);
    await startQrScanner();
  }

  function showVideoStatus(message) {
    videoStatus.textContent = message;
    videoStatus.hidden = false;
  }

  function finishPhaseImpact(token) {
    if (token !== phaseImpactToken) return;
    const release = phaseImpactRelease;
    phaseImpactTimer = null;
    phaseImpactToken = null;
    phaseImpactRelease = null;
    phaseImpactLocked = false;
    phaseModal.classList.remove("phase-modal--impact");
    exitPhaseFullscreen();
    try {
      phaseVideo.pause();
    } catch {
      // O painel seguinte continua disponível mesmo se o navegador ainda estiver abrindo o vídeo.
    }
    phaseVideo.loop = false;
    if (typeof release === "function") release();
  }

  function startTransitionVideo(stage, release) {
    clearVictoryRevealTimer();
    resetVideo();

    const token = createId();
    phaseImpactToken = token;
    phaseImpactRelease = release;
    phaseImpactLocked = true;
    phaseModal.classList.remove("phase-modal--victory", "phase-modal--victory-reveal");
    phaseModal.classList.add("phase-modal--impact");
    phaseModal.setAttribute("aria-describedby", "video-status");
    closePhaseModalButton.hidden = true;
    phaseKicker.textContent = "";
    phaseTitle.textContent = "A morte está observando.";
    victoryImpactCopy.hidden = true;
    hintCard.hidden = true;
    victoryCard.hidden = true;
    victoryArthurCallout.hidden = true;
    victoryCountdownNote.hidden = true;
    videoWrap.hidden = false;
    phaseVideo.loop = true;
    phaseVideo.muted = false;
    phaseVideo.volume = 1;
    phaseVideo.setAttribute("src", `videos/fase${stage}.mp4`);

    openModal(phaseModal, phaseTitle);
    try {
      phaseVideo.load();
    } catch {
      // O play abaixo ainda tenta iniciar o susto em navegadores mais simples.
    }

    requestPhaseFullscreen();
    try {
      const playback = phaseVideo.play();
      if (playback?.catch) {
        playback.catch((error) => {
          console.warn("Terror Gran Vita: autoplay do vídeo de transição foi bloqueado", error);
        });
      }
    } catch (error) {
      console.warn("Terror Gran Vita: não foi possível iniciar o vídeo de transição", error);
    }

    phaseImpactTimer = window.setTimeout(() => finishPhaseImpact(token), VIDEO_IMPACT_DURATION_MS);
  }

  function currentRiddleForStage(stage) {
    if (stage <= 0) return PROLOGUE_RIDDLE;
    const index = Math.min(stage, QR_RIDDLES.length) - 1;
    return QR_RIDDLES[index];
  }

  function currentRiddleForProgress(completedStage) {
    if (completedStage <= 0) return PROLOGUE_RIDDLE;
    return currentRiddleForStage(Math.min(completedStage + 1, LAST_STAGE));
  }

  function showInitialHint() {
    const riddle = PROLOGUE_RIDDLE;
    clearVictoryRevealTimer();
    resetVideo();
    phaseModal.classList.remove("phase-modal--impact", "phase-modal--victory", "phase-modal--victory-reveal");
    closePhaseModalButton.hidden = false;
    closePhaseModalButton.textContent = "Fechar";
    videoWrap.hidden = true;
    phaseModal.setAttribute("aria-describedby", "phase-hint");
    phaseKicker.textContent = "Fase 1 · Charada inicial";
    phaseTitle.textContent = "Charada da Fase 1";
    victoryImpactCopy.hidden = true;
    hintLabel.textContent = "QR Code 01";
    phaseHint.textContent = riddle.text;
    hintCard.hidden = false;
    victoryCard.hidden = true;
    victoryArthurCallout.hidden = true;
    victoryCountdownNote.hidden = true;
    victoryCountdownNote.textContent = "";
    openModal(phaseModal, phaseTitle);
    updateFloatingActions();
  }

  function showNextRiddle(completedStage) {
    const nextStage = completedStage + 1;
    const riddle = currentRiddleForStage(nextStage);
    clearVictoryRevealTimer();
    resetVideo();
    phaseModal.classList.remove("phase-modal--impact", "phase-modal--victory", "phase-modal--victory-reveal");
    closePhaseModalButton.hidden = false;
    closePhaseModalButton.textContent = "Fechar";
    phaseKicker.textContent = `Fase ${completedStage} concluída · Fase ${nextStage} liberada`;
    phaseModal.setAttribute("aria-describedby", "phase-hint");
    phaseTitle.textContent = "Próxima charada liberada";
    victoryImpactCopy.hidden = true;
    videoWrap.hidden = true;
    hintLabel.textContent = riddle.label;
    phaseHint.textContent = riddle.text;
    hintCard.hidden = false;
    victoryCard.hidden = true;
    victoryArthurCallout.hidden = true;
    victoryCountdownNote.hidden = true;
    victoryCountdownNote.textContent = "";
    openModal(phaseModal, phaseTitle);
    updateFloatingActions();
  }

  function showVictoryInstructions(victoryGameState = readGameState()) {
    clearVictoryRevealTimer();
    resetVideo();
    phaseModal.classList.remove("phase-modal--impact");
    phaseModal.classList.add("phase-modal--victory", "phase-modal--victory-reveal");
    closePhaseModalButton.hidden = false;
    closePhaseModalButton.textContent = "Ver placar";
    victoryImpactCopy.hidden = true;
    videoWrap.hidden = true;
    hintCard.hidden = true;
    victoryCard.hidden = false;
    victoryArthurCallout.hidden = false;
    phaseKicker.textContent = "Fase 12 · A morte perdeu";
    phaseTitle.textContent = "Você venceu a morte.";
    victoryMessage.textContent = `${victoryGameState.winnerName || "Você"} venceu a morte. ${VICTORY_MESSAGE}`;
    victoryCountdownNote.hidden = false;
    victoryCountdownNote.textContent =
      "Os outros sobreviventes têm apenas 01:30 antes que a morte os alcance. Vá até Arthur imediatamente para encerrar a partida.";
    phaseModal.setAttribute("aria-describedby", "victory-message victory-countdown-note");
    openModal(phaseModal, phaseTitle);
    updateFloatingActions();
  }

  function showVictoryReveal(victoryGameState, token) {
    if (token !== victoryRevealToken) return;
    victoryRevealTimer = null;
    victoryImpactLocked = false;
    showVictoryInstructions(victoryGameState);
  }

  function showVictoryImpact(victoryGameState = readGameState()) {
    clearVictoryRevealTimer();
    resetVideo();
    const token = String(victoryGameState.winnerAt || victoryGameState.countdownEndsAt || "winner");

    phaseModal.classList.remove("phase-modal--impact", "phase-modal--victory-reveal");
    phaseModal.classList.add("phase-modal--victory");
    phaseModal.setAttribute("aria-describedby", "victory-impact-copy");
    closePhaseModalButton.hidden = true;
    phaseKicker.textContent = "Fase 12 · A morte perdeu";
    phaseTitle.textContent = "Você venceu a morte.";
    victoryImpactCopy.textContent = "A escuridão reconheceu a sua vitória.";
    victoryImpactCopy.hidden = false;
    videoWrap.hidden = true;
    hintCard.hidden = true;
    victoryCard.hidden = true;
    victoryArthurCallout.hidden = true;
    victoryCountdownNote.hidden = true;
    victoryCountdownNote.textContent = "";
    victoryImpactLocked = true;
    openModal(phaseModal, phaseTitle);
    updateFloatingActions();

    victoryRevealToken = token;
    victoryRevealTimer = window.setTimeout(() => {
      if (token !== victoryRevealToken) return;
      showVictoryReveal(victoryGameState, token);
    }, VICTORY_IMPACT_DURATION_MS);
  }

  function showPhaseExperience(stage, victoryGameState = readGameState()) {
    clearTensionTimer();
    riddleAvailable = true;
    startTransitionVideo(stage, () => {
      if (stage === LAST_STAGE) showVictoryImpact(victoryGameState);
      else showNextRiddle(stage);
    });
    updateFloatingActions();
  }

  function showCurrentRiddle() {
    const player = getActivePlayer();
    if (!player || !riddleAvailable) return;
    const riddle = currentRiddleForProgress(player.stage);
    riddleKicker.textContent = riddle.label;
    riddleTitle.textContent = player.completed ? "Rota final confirmada" : "Charada atual";
    riddleText.textContent = riddle.text;
    openModal(riddleModal, riddleTitle);
  }

  function returnToVictoryInstructions() {
    const gameState = readGameState();
    const player = getActivePlayer();
    if (!player || !isWinner(player, gameState) || !isFinaleGame(gameState)) return;
    showVictoryInstructions(gameState);
  }

  function showRules() {
    openModal(rulesModal, rulesTitle);
  }

  function openPlayerChat() {
    if (!getActivePlayer()) return;
    renderPlayerChat();
    markChatSeen("player");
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
        if (gameState.status !== "started") {
          return {
            status: isFinaleGame(gameState) ? "game-over" : "not-started",
            gameState,
          };
        }

        const playerReference = refs.player(currentPlayerId);
        const playerSnapshot = await transaction.get(playerReference);
        if (!playerSnapshot.exists()) return { status: "no-player" };

        const player = normalizeCloudPlayer(playerSnapshot.id, playerSnapshot.data());
        if (!player) return { status: "no-player" };
        if (player.completed || player.stage >= LAST_STAGE) {
          return { status: "already-completed", player };
        }
        if (player.eliminated) return { status: "eliminated", player };

        const expectedStage = player.stage + 1;
        if (nextStage !== expectedStage) {
          return { status: "out-of-order", player, expectedStage };
        }

        const updatedAt = Date.now();
        const update = {
          stage: nextStage,
          completed: nextStage === LAST_STAGE,
          eliminated: false,
          updatedAt,
        };
        transaction.update(playerReference, update);
        if (nextStage === LAST_STAGE) {
          const countdownEndsAt = updatedAt + FINALE_DURATION_MS;
          transaction.set(
            refs.game,
            {
              status: "final-countdown",
              winnerId: player.id,
              winnerName: player.name,
              winnerAt: updatedAt,
              countdownEndsAt,
              finishedAt: null,
              updatedAt,
            },
            { merge: true }
          );
          return {
            status: "won",
            player: { ...player, ...update },
            gameState: {
              ...gameState,
              status: "final-countdown",
              winnerId: player.id,
              winnerName: player.name,
              winnerAt: updatedAt,
              countdownEndsAt,
            },
          };
        }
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
    const currentGameState = readGameState();
    const currentPlayer = getActivePlayer();
    if (
      currentGameState.status === "started" &&
      currentPlayer &&
      currentPlayer.stage === 0 &&
      (!riddleAvailable || isStartFlowPending(currentGameState, currentPlayer))
    ) {
      clearQrParameter();
      startTensionSequence(currentGameState);
      return false;
    }

    const result = await advancePlayerToStage(stage);

    if (result.status === "advanced" || result.status === "won") {
      clearQrParameter();
      clearTensionTimer();
      if (result.player) updateCachedPlayer(result.player.id, result.player);
      if (result.gameState) {
        cloud.gameState = normalizeGameState({ ...cloud.gameState, ...result.gameState });
      }
      let shouldShowExperience = true;
      if (result.status === "won") {
        const winnerToken = String(
          result.gameState?.winnerAt || result.gameState?.countdownEndsAt || "winner"
        );
        shouldShowExperience = winnerExperienceShownFor !== winnerToken;
        winnerExperienceShownFor = winnerToken;
      }
      showLeaderboard({ focus: false });
      if (shouldShowExperience) showPhaseExperience(stage, result.gameState);
      return true;
    }

    if (result.status === "not-started") {
      clearQrParameter();
      if (getActivePlayer()) showLobby({ focus: false });
      else showWelcome();
      showQrError(
        "A Sobrevivência ainda não começou",
        "Aguarde haahha iniciar a sala antes de procurar o QR Code da fase 1."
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

    if (result.status === "game-over" || result.status === "eliminated") {
      clearQrParameter();
      handleGameStateChange();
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
    if (!isWaitingGame()) {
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
        if (!isWaitingGame(gameState)) {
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
          eliminated: false,
          joinedAt: storedPlayer?.joinedAt || now,
          updatedAt: now,
          chatReadAt: storedPlayer?.chatReadAt || now,
          mutedUntil: storedPlayer?.mutedUntil || 0,
          rulesConfirmedFor: null,
          rulesConfirmedAt: 0,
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
    if (!isWaitingGame()) {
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
        if (!isWaitingGame(gameState)) {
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
        if (!isWaitingGame(gameState)) return { status: "not-waiting", gameState };

        if (gameState.waitingPlayerCount <= 0) return { status: "empty" };

        const started = {
          status: "started",
          startedAt: Date.now(),
          startedBy: ADMIN_NAME,
          winnerId: null,
          winnerName: null,
          winnerAt: null,
          countdownEndsAt: null,
          finishedAt: null,
        };
        transaction.set(refs.game, { ...started, updatedAt: started.startedAt }, { merge: true });
        return { status: "started", started };
      });

      if (result.status === "empty") {
        adminFeedback.textContent = "É preciso ter ao menos um jogador na sala para iniciar.";
        renderAdminPlayers();
        return;
      }
      if (result.status === "not-waiting") {
        adminFeedback.textContent = "Esta sala já está fechada. Use o reset para abrir um novo pesadelo.";
        return;
      }
      if (result.status === "started") tensionShownFor = null;
      showAdmin({ focus: false });
    } catch (error) {
      reportCloudError(error);
      adminFeedback.textContent = "Não foi possível fechar a sala na nuvem. Tente novamente.";
    }
  }

  async function resetSurvival() {
    if (!isAdminAuthenticated()) {
      showAdminLogin();
      return;
    }
    if (!cloudReady || cloudFailed) {
      adminFeedback.textContent = "A conexão com a sala em nuvem não está disponível.";
      return;
    }
    if (
      !window.confirm(
        "Reiniciar o pesadelo? Jogadores, progressos e todas as mensagens do chat serão removidos. A checklist de QR Codes será preservada."
      )
    ) {
      return;
    }

    resetInProgress = true;
    resetSurvivalButton.disabled = true;
    adminFeedback.textContent = "Apagando sobreviventes, mensagens e reabrindo a sala…";
    try {
      const resetToken = createId();
      const lock = await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        const gameState = normalizeGameState(gameSnapshot.data());
        if (gameState.status === "resetting") return { status: "busy" };
        const now = Date.now();
        transaction.set(
          refs.game,
          {
            status: "resetting",
            resetToken,
            resetStartedAt: now,
            resetBy: ADMIN_NAME,
            updatedAt: now,
          },
          { merge: true }
        );
        return { status: "locked" };
      });

      if (lock.status === "busy") {
        adminFeedback.textContent = "Outro reset está em andamento. Aguarde a sala ser reaberta.";
        return;
      }

      const [playersSnapshot, namesSnapshot, chatSnapshot] = await Promise.all([
        firebaseApi.getDocs(refs.players),
        firebaseApi.getDocs(refs.names),
        firebaseApi.getDocs(refs.chat),
      ]);
      const documentsToDelete = [
        ...playersSnapshot.docs.map((snapshot) => snapshot.ref),
        ...namesSnapshot.docs.map((snapshot) => snapshot.ref),
        ...chatSnapshot.docs.map((snapshot) => snapshot.ref),
      ];
      const BATCH_SIZE = 450;
      for (let index = 0; index < documentsToDelete.length; index += BATCH_SIZE) {
        const batch = firebaseApi.writeBatch(db);
        documentsToDelete.slice(index, index + BATCH_SIZE).forEach((reference) => batch.delete(reference));
        await batch.commit();
      }

      const result = await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        const gameData = gameSnapshot.data() || {};
        if (gameData.status !== "resetting" || gameData.resetToken !== resetToken) {
          return { status: "superseded" };
        }
        const now = Date.now();
        transaction.set(
          refs.game,
          {
            status: "waiting",
            startedAt: null,
            startedBy: null,
            waitingPlayerCount: 0,
            winnerId: null,
            winnerName: null,
            winnerAt: null,
            countdownEndsAt: null,
            finishedAt: null,
            resetAt: now,
            resetBy: ADMIN_NAME,
            resetToken: null,
            updatedAt: now,
          },
          { merge: true }
        );
        transaction.set(
          refs.adminChatState,
          { chatReadAt: 0, chatReadUpdatedAt: now },
          { merge: true }
        );
        return {
          status: "reset",
          playersRemoved: playersSnapshot.size,
          messagesRemoved: chatSnapshot.size,
        };
      });

      if (result.status === "superseded") {
        adminFeedback.textContent = "O reset foi substituído por outra operação. Atualize o painel para conferir a sala.";
        return;
      }

      pendingPlayer = null;
      cloud.adminChatReadAt = 0;
      clearCurrentPlayer();
      tensionShownFor = null;
      winnerExperienceShownFor = null;
      clearTensionTimer();
      clearFinaleTimer();
      dismissOpenModals();
      const successMessage = `${result.playersRemoved} ${
        result.playersRemoved === 1 ? "jogador removido" : "jogadores removidos"
      } e ${result.messagesRemoved} ${
        result.messagesRemoved === 1 ? "mensagem apagada" : "mensagens apagadas"
      }. A sala foi reaberta e está aguardando sobreviventes.`;
      renderDataViews();
      showAdmin({ focus: false });
      adminFeedback.textContent = successMessage;
    } catch (error) {
      reportCloudError(error);
      adminFeedback.textContent = "Não foi possível resetar a sala. Nenhuma confirmação de reset foi registrada.";
    } finally {
      resetInProgress = false;
      if (isAdminAuthenticated() && adminRequested) {
        resetSurvivalButton.disabled =
          !cloudReady || cloudFailed || readGameState().status === "resetting";
      }
    }
  }

  async function updateQrStatus(phase, status, select = null) {
    if (!isAdminAuthenticated() || !cloudReady || cloudFailed) return;
    if (!QR_STATUS_OPTIONS.some(([key]) => key === status)) return;
    if (select) select.disabled = true;
    try {
      await firebaseApi.setDoc(
        refs.checklist,
        { [String(phase)]: status, updatedAt: Date.now(), updatedBy: ADMIN_NAME },
        { merge: true }
      );
      adminFeedback.textContent = `Status do QR ${String(phase).padStart(2, "0")} salvo na nuvem.`;
    } catch (error) {
      reportCloudError(error);
      adminFeedback.textContent = "Não foi possível salvar o status do QR Code na nuvem.";
    } finally {
      if (select) select.disabled = false;
    }
  }

  function openChatModeration(message) {
    if (!isAdminAuthenticated() || message?.role !== "player") return;
    pendingChatModeration = {
      id: String(message.id),
      authorName: message.authorName,
    };
    chatModerationDuration.value = "1";
    chatModerationTarget.textContent = `Mensagem de ${message.authorName}: “${message.text}”`;
    chatModerationError.textContent = "";
    openModal(chatModerationModal, chatModerationTitle);
  }

  function setChatModerationControlsDisabled(disabled) {
    closeChatModerationButton.disabled = disabled;
    cancelChatModerationButton.disabled = disabled;
    confirmChatModerationButton.disabled = disabled;
    chatModerationDuration.disabled = disabled;
  }

  async function confirmChatModeration() {
    if (!isAdminAuthenticated() || !pendingChatModeration) {
      closeChatModeration();
      return;
    }

    const minutes = Number(chatModerationDuration.value);
    if (!MUTE_DURATION_OPTIONS.includes(minutes)) {
      chatModerationError.textContent = "Escolha 1, 3 ou 5 minutos de silenciamento.";
      return;
    }
    if (!cloudReady || cloudFailed) {
      chatModerationError.textContent = "A sala em nuvem está indisponível. Tente novamente ao reconectar.";
      return;
    }

    const moderation = { ...pendingChatModeration, minutes };
    let shouldClose = false;
    chatModerationInProgress = true;
    setChatModerationControlsDisabled(true);
    chatModerationError.textContent = "Aplicando moderação…";

    try {
      const result = await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        if (normalizeGameState(gameSnapshot.data()).status === "resetting") {
          return { status: "resetting" };
        }

        const messageReference = refs.chatMessage(moderation.id);
        const messageSnapshot = await transaction.get(messageReference);
        if (!messageSnapshot.exists()) return { status: "missing-message" };

        const messageData = messageSnapshot.data() || {};
        const messageRole = messageData.role === "admin" ? "admin" : "player";
        if (messageRole !== "player") return { status: "not-player-message" };

        const messageAuthorName = normalizeName(messageData.authorName);
        const messageAuthorKey = nameKey(messageAuthorName);
        let playerReference = null;
        let playerSnapshot = null;
        let playerId = String(messageData.authorId ?? "").trim();

        if (playerId) {
          playerReference = refs.player(playerId);
          playerSnapshot = await transaction.get(playerReference);
        } else if (messageAuthorKey) {
          const nameSnapshot = await transaction.get(refs.name(messageAuthorKey));
          const resolvedId = nameSnapshot.exists()
            ? String(nameSnapshot.data()?.playerId ?? "").trim()
            : "";
          if (resolvedId) {
            playerId = resolvedId;
            playerReference = refs.player(playerId);
            playerSnapshot = await transaction.get(playerReference);
          }
        }

        const player = playerSnapshot?.exists()
          ? normalizeCloudPlayer(playerSnapshot.id, playerSnapshot.data())
          : null;
        const hasMatchingPlayer = Boolean(
          player && messageAuthorKey && player.nameKey === messageAuthorKey
        );
        const now = Date.now();

        transaction.delete(messageReference);
        if (!hasMatchingPlayer || !playerReference) {
          return { status: "deleted-unidentified" };
        }

        const mutedUntil = Math.max(
          player.mutedUntil || 0,
          now + moderation.minutes * 60 * 1000
        );
        transaction.set(
          playerReference,
          {
            mutedUntil,
            mutedAt: now,
            mutedBy: ADMIN_NAME,
            muteReason: "Mensagem apagada pela moderação",
          },
          { merge: true }
        );
        return { status: "moderated", playerId: player.id, mutedUntil };
      });

      if (result.status === "moderated") {
        updateCachedPlayer(result.playerId, { mutedUntil: result.mutedUntil });
        adminFeedback.textContent = `Mensagem de ${moderation.authorName} apagada e jogador silenciado por ${minutes} minuto${minutes === 1 ? "" : "s"}.`;
        shouldClose = true;
      } else if (result.status === "deleted-unidentified") {
        adminFeedback.textContent = "Mensagem apagada. O jogador já não está identificável na sala, então não foi necessário silenciá-lo.";
        shouldClose = true;
      } else if (result.status === "resetting") {
        chatModerationError.textContent = "O chat está sendo limpo. Aguarde a sala reabrir.";
      } else if (result.status === "missing-message") {
        chatModerationError.textContent = "Esta mensagem já foi apagada.";
      } else {
        chatModerationError.textContent = "Apenas mensagens de jogadores podem ser moderadas.";
      }
    } catch (error) {
      reportCloudError(error);
      chatModerationError.textContent = "Não foi possível salvar a moderação na sala em nuvem.";
    } finally {
      chatModerationInProgress = false;
      setChatModerationControlsDisabled(false);
      if (shouldClose) closeChatModeration();
    }
  }

  async function sendChatMessage(role, input, errorElement) {
    const player = getActivePlayer();
    if (role === "player" && !player) {
      errorElement.textContent = "Entre como jogador para usar o chat.";
      return false;
    }
    if (role === "player" && isPlayerMuted(player)) {
      errorElement.textContent = mutedChatMessage(player.mutedUntil);
      renderPlayerChatMuteState(player);
      return false;
    }
    if (role === "admin" && !isAdminAuthenticated()) {
      errorElement.textContent = "Acesso de haahha necessário para responder.";
      return false;
    }

    const text = normalizeChatText(input.value);
    if (!text) {
      errorElement.textContent = "Escreva uma mensagem antes de enviar.";
      input.focus();
      return false;
    }

    if (!cloudReady || cloudFailed) {
      errorElement.textContent = "O chat está indisponível até a sala em nuvem reconectar.";
      return false;
    }

    try {
      const messageReference = firebaseApi.doc(refs.chat);
      const result = await firebaseApi.runTransaction(db, async (transaction) => {
        const gameSnapshot = await transaction.get(refs.game);
        if (normalizeGameState(gameSnapshot.data()).status === "resetting") {
          return { status: "resetting" };
        }

        if (role === "player") {
          const playerSnapshot = await transaction.get(refs.player(player.id));
          const storedPlayer = playerSnapshot.exists()
            ? normalizeCloudPlayer(playerSnapshot.id, playerSnapshot.data())
            : null;
          if (!storedPlayer) return { status: "no-player" };
          if (isPlayerMuted(storedPlayer)) {
            return { status: "muted", mutedUntil: storedPlayer.mutedUntil };
          }
        }

        const message = {
          authorName: role === "admin" ? ADMIN_NAME : player.name,
          role,
          text,
          createdAt: Date.now(),
        };
        if (role === "player") message.authorId = player.id;
        transaction.set(messageReference, message);
        return { status: "sent" };
      });
      if (result.status === "resetting") {
        errorElement.textContent = "O chat está sendo limpo por haahha. Aguarde a sala reabrir.";
        return false;
      }
      if (result.status === "no-player") {
        errorElement.textContent = "Seu acesso de jogador não está mais ativo.";
        return false;
      }
      if (result.status === "muted") {
        updateCachedPlayer(player.id, { mutedUntil: result.mutedUntil });
        errorElement.textContent = mutedChatMessage(result.mutedUntil);
        renderPlayerChatMuteState(getActivePlayer());
        return false;
      }
    } catch (error) {
      reportCloudError(error);
      errorElement.textContent = "Não foi possível enviar a mensagem para a sala em nuvem.";
      return false;
    }

    input.value = "";
    errorElement.textContent = "";
    markChatSeen(role);
    renderChatViews();
    return true;
  }

  function handleMissingPlayer() {
    if (adminRequested) return;
    pendingPlayer = null;
    clearCurrentPlayer();
    dismissOpenModals();
    if (isWaitingGame()) showWelcome();
    else showEntryClosed({ focus: false });
  }

  function handleGameStateChange() {
    if (adminRequested) {
      if (isAdminAuthenticated()) showAdmin({ focus: false });
      else showAdminLogin({ focus: false });
      return;
    }

    const gameState = readGameState();
    if (isWaitingGame(gameState)) {
      tensionShownFor = null;
      winnerExperienceShownFor = null;
      clearTensionTimer();
      clearFinaleTimer();
      dismissOpenModals();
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

    if (gameState.status === "resetting") {
      dismissOpenModals();
      showEntryClosed({ focus: false });
      return;
    }

    if (isFinaleGame(gameState)) {
      if (isWinner(player, gameState)) showWinnerOutcome(gameState);
      else showFinaleScreen(gameState);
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
      if (isWaitingGame(gameState)) {
        if (player) showLobby({ focus: false });
        else showWelcome();
      } else {
        handleGameStateChange();
      }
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
        if (isWaitingGame(gameState)) showWelcome();
        else handleGameStateChange();
        showQrError(
          "A Sobrevivência ainda não começou",
          "Cadastre-se e aguarde haahha iniciar a sala antes de procurar QR Codes."
        );
      }
      return;
    }

    handleGameStateChange();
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
  resetSurvivalButton.addEventListener("click", () => void resetSurvival());
  confirmStartRulesButton.addEventListener("click", confirmStartRules);
  closePhaseModalButton.addEventListener("click", closePhaseModal);
  returnToVictoryButton.addEventListener("click", returnToVictoryInstructions);
  openQrScannerButton.addEventListener("click", () => void openQrScanner());
  openQrScannerFromPhaseButton.addEventListener("click", () => void openQrScanner());
  openQrScannerFromRiddleButton.addEventListener("click", () => void openQrScanner());
  closeQrScannerButton.addEventListener("click", closeQrScanner);
  closeQrScannerSecondaryButton.addEventListener("click", closeQrScanner);
  retryQrScannerButton.addEventListener("click", () => void startQrScanner());
  closeErrorModalButton.addEventListener("click", closeErrorModal);
  closeChatModalButton.addEventListener("click", closeChatModal);
  closeChatModerationButton.addEventListener("click", closeChatModeration);
  cancelChatModerationButton.addEventListener("click", closeChatModeration);
  confirmChatModerationButton.addEventListener("click", () => void confirmChatModeration());
  closeRulesModalButton.addEventListener("click", closeRulesModal);
  closeRiddleModalButton.addEventListener("click", closeRiddleModal);
  chatToggle.addEventListener("click", openPlayerChat);
  rulesToggle.addEventListener("click", showRules);
  riddleToggle.addEventListener("click", showCurrentRiddle);
  markChatReadButton.addEventListener("click", () => {
    markChatSeen("admin");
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

  window.addEventListener("pagehide", stopQrScanner);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !qrScannerModal.hidden) closeQrScanner({ restoreFocus: false });
  });

  document.addEventListener("keydown", (event) => {
    const openModal = modalList().find((modal) => !modal.hidden) ?? null;
    if (event.key === "Escape") {
      if (openModal === phaseModal) closePhaseModal();
      else if (openModal === qrScannerModal) closeQrScanner();
      else if (openModal === qrErrorModal) closeErrorModal();
      else if (openModal === chatModal) closeChatModal();
      else if (openModal === chatModerationModal) closeChatModeration();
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
      return result.status === "advanced" || result.status === "won";
    },
    refresh: renderDataViews,
    getCurrentStage: () => getActivePlayer()?.stage ?? null,
    getGameState: readGameState,
  });

  void bootstrapFirestore();
})();
