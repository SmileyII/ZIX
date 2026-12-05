import { initMenu } from "./menu.js";
import { HEROES } from "./heroes.js";
import { REGIONS } from "./regions.js";
import { EVENTS, EVENT_CHOICES, applyEventChoice } from "./events.js";
import { ITEMS, generateShopStock, applyItemEffect } from "./items.js";
import { triggerBlindness, triggerFire, checkBackstab, syncPickpocketTimer } from "./effects.js";

const cdnBase = "https://www." + "gstatic.com" + "/firebasejs/10.8.0/";
const { initializeApp } = await import(cdnBase + "firebase-app.js");
const { getDatabase, ref, set, get, update, onValue } = await import(cdnBase + "firebase-database.js");

let profile = JSON.parse(localStorage.getItem("zix_profile")) || {
    name: "Скиталец",
    wins: 0,
    games: 0,
    totalFials: 0,
    lastHero: "melissa",
    lastRegion: "shteld"
};

function saveProfile() {
    localStorage.setItem("zix_profile", JSON.stringify(profile));
}

function updateProfileUI() {
    document.getElementById("prof-name").innerText = profile.name;
    document.getElementById("prof-wins").innerText = profile.wins;
    document.getElementById("prof-games").innerText = profile.games;
    document.getElementById("prof-fials").innerText = profile.totalFials;
}
updateProfileUI();
initMenu(profile, saveProfile, updateProfileUI);

if (window.Telegram && window.Telegram.WebApp) {
    const tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();
    if (tg.initDataUnsafe && tg.initDataUnsafe.user) {
        profile.name = tg.initDataUnsafe.user.first_name || profile.name;
        saveProfile();
        updateProfileUI();
    }
}

const firebaseConfig = {
    apiKey: "AIzaSyCpJpYoKXw1OqWn1MLnAXSSv8TsPgLwxw8",
    authDomain: "neverdellzix" + ".firebaseapp.com",
    databaseURL: "https://neverdellzix-default-rtdb.europe-west1." + "firebasedatabase.app",
    projectId: "neverdellzix",
    storageBucket: "neverdellzix" + ".firebasestorage.app",
    messagingSenderId: "952625363716",
    appId: "1:952625363716:web:23b7884d0c47730a06ee51",
    measurementId: "G-727YHG2MNP"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let selectedHero = profile.lastHero || "melissa";
let selectedRegion = profile.lastRegion || "shteld";
let currentRoomId = null;
let myRole = null;
let gameState = null;
let matchRecorded = false;
let timerInterval = null;
let roulettePlayed = false;

function renderLobbySelectors() {
    const heroListEl = document.getElementById("hero-list");
    Object.entries(HEROES).forEach(([id, h]) => {
        const div = document.createElement("div");
        div.className = "select-card" + (id === selectedHero ? " selected" : "");
        const title = document.createElement("h3");
        title.innerText = h.name;
        const desc = document.createElement("p");
        desc.innerText = h.desc;
        div.appendChild(title);
        div.appendChild(desc);
        div.onclick = () => {
            heroListEl.querySelectorAll(".select-card").forEach(el => el.classList.remove("selected"));
            div.classList.add("selected");
            selectedHero = id;
            profile.lastHero = id;
            saveProfile();
        };
        heroListEl.appendChild(div);
    });

    const regListEl = document.getElementById("region-list");
    Object.entries(REGIONS).forEach(([id, r]) => {
        const div = document.createElement("div");
        div.className = "select-card" + (id === selectedRegion ? " selected" : "");
        const title = document.createElement("h3");
        title.innerText = r.name;
        const desc = document.createElement("p");
        desc.innerText = r.desc;
        div.appendChild(title);
        div.appendChild(desc);
        div.onclick = () => {
            regListEl.querySelectorAll(".select-card").forEach(el => el.classList.remove("selected"));
            div.classList.add("selected");
            selectedRegion = id;
            profile.lastRegion = id;
            saveProfile();
        };
        regListEl.appendChild(div);
    });
}
renderLobbySelectors();

document.getElementById("btn-copy-code").onclick = () => {
    if (!currentRoomId) return;
    navigator.clipboard.writeText(currentRoomId).then(() => {
        const btn = document.getElementById("btn-copy-code");
        btn.innerText = "✅ Скопировано!";
        setTimeout(() => { btn.innerText = "📋 Копировать"; }, 2000);
    });
};

document.getElementById("btn-create").onclick = async () => {
    const btn = document.getElementById("btn-create");
    btn.disabled = true;
    btn.innerText = "⏳ Создание разлома...";
    try {
        const roomCode = "ZIX-" + Math.floor(1000 + Math.random() * 9000);
        const h = HEROES[selectedHero];
        if (!profile.playedHeroes) profile.playedHeroes = {};
if (!profile.seenRegions) profile.seenRegions = {};
profile.playedHeroes[selectedHero] = true;
profile.seenRegions[selectedRegion] = true;
saveProfile();
        if (!profile.playedHeroes) profile.playedHeroes = {};
if (!profile.seenRegions) profile.seenRegions = {};
profile.playedHeroes[selectedHero] = true;
profile.seenRegions[selectedRegion] = true;
saveProfile();
        
        const initialData = {
            size: 60,
            turn: "p1",
            turnStart: Date.now(),
            status: "waiting",
            activeRegion: selectedRegion,
            granosActive: false,
            shopStock: generateShopStock(),
            winner: null,
            boardMemory: {},
            logs: ["🌀 " + profile.name + " (" + h.name + ") открыл разлом. Предпочтение: " + REGIONS[selectedRegion].name + "."],
            p1: { userName: profile.name, hero: selectedHero, icon: h.icon, name: h.name, regionChoice: selectedRegion, pos: 1, soul: h.soul, fials: h.fials, inv: [...h.inv], skip: false, loopDone: false, otrazaTurns: 0, history: [{ pos: 1, soul: h.soul, fials: h.fials }] },
            p2: null
        };

        await set(ref(db, "rooms/" + roomCode), initialData);
        enterRoom(roomCode, "p1");
    } catch (err) {
        alert("Ошибка базы данных: " + err.message);
        btn.disabled = false;
        btn.innerText = "⚔️ Создать новую комнату";
    }
};

document.getElementById("btn-join").onclick = async () => {
    const roomCode = document.getElementById("room-input").value.trim().toUpperCase();
    if (!roomCode) return alert("Введите код комнаты!");

    const roomRef = ref(db, "rooms/" + roomCode);
    const snapshot = await get(roomRef);

    if (!snapshot.exists()) return alert("Комната не найдена!");
    const data = snapshot.val();
    if (data.p2) return alert("Комната уже заполнена!");

    const h = HEROES[selectedHero];
    if (!profile.playedHeroes) profile.playedHeroes = {};
if (!profile.seenRegions) profile.seenRegions = {};
profile.playedHeroes[selectedHero] = true;
profile.seenRegions[selectedRegion] = true;
saveProfile();
    const chosenReg = Math.random() < 0.5 ? data.p1.regionChoice : selectedRegion;
    const updatedLogs = [
        ...(data.logs || []),
        "😈 " + profile.name + " (" + h.name + ") вошел в разлом! Рулетка 50/50 выбрала: " + REGIONS[chosenReg].name + "!"
    ];

    await update(roomRef, {
        status: "playing",
        activeRegion: chosenReg,
        turnStart: Date.now(),
        logs: updatedLogs,
        p2: { userName: profile.name, hero: selectedHero, icon: h.icon, name: h.name, regionChoice: selectedRegion, pos: 60, soul: h.soul, fials: h.fials, inv: [...h.inv], skip: false, loopDone: false, otrazaTurns: 0, history: [{ pos: 60, soul: h.soul, fials: h.fials }] }
    });

    enterRoom(roomCode, "p2");
};

function enterRoom(roomCode, role) {
    currentRoomId = roomCode;
    myRole = role;
    matchRecorded = false;
    roulettePlayed = false;
    document.getElementById("lobby-screen").classList.remove("active");
    document.getElementById("game-screen").classList.add("active");
    document.getElementById("display-room-id").innerText = roomCode;

    onValue(ref(db, "rooms/" + roomCode), (snapshot) => {
        gameState = snapshot.val();
        if (gameState) renderGame();
    });

    startTurnTimer();
}

function startTurnTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(async () => {
        if (!gameState || gameState.status !== "playing") {
            document.getElementById("turn-timer").innerText = "⏱️ --";
            return;
        }
        if (gameState[myRole] && gameState[myRole].pendingChoice) {
            document.getElementById("turn-timer").innerText = "⏱️ Выбор";
            return;
        }
        const elapsed = Math.floor((Date.now() - (gameState.turnStart || Date.now())) / 1000);
        const left = Math.max(0, 30 - elapsed);
        document.getElementById("turn-timer").innerText = "⏱️ " + left + "с";

        if (left === 0 && gameState.turn === myRole) {
            const s = JSON.parse(JSON.stringify(gameState));
            const enemyRole = myRole === "p1" ? "p2" : "p1";
            s.logs.push("⌛ Время вышло! " + s[myRole].name + " не успел походить, ход переходит сопернику.");
            s.turn = enemyRole;
            s.turnStart = Date.now();
            await set(ref(db, "rooms/" + currentRoomId), s);
        }
    }, 1000);
}

function playRouletteAnimation(finalRegionId) {
    const box = document.getElementById("roulette-box");
    box.style.display = "block";
    const keys = Object.keys(REGIONS);
    let ticks = 0;
    const anim = setInterval(() => {
        const randKey = keys[ticks % keys.length];
        box.innerText = "🎰 Рулетка территорий (50/50): " + REGIONS[randKey].name + "...";
        ticks++;
        if (ticks > 12) {
            clearInterval(anim);
            box.innerText = "✨ Выпала территория: " + REGIONS[finalRegionId].name + "!";
            setTimeout(() => { box.style.display = "none"; }, 3500);
        }
    }, 120);
}

document.getElementById("btn-rematch").onclick = async () => {
    if (!gameState || !gameState.p1 || !gameState.p2) return;
    const h1 = HEROES[gameState.p1.hero];
    const h2 = HEROES[gameState.p2.hero];
    const chosenReg = Math.random() < 0.5 ? gameState.p1.regionChoice : gameState.p2.regionChoice;

    const rematchData = {
        size: 60,
        turn: gameState.turn === "p1" ? "p2" : "p1",
        turnStart: Date.now(),
        status: "playing",
        activeRegion: chosenReg,
        granosActive: false,
        shopStock: generateShopStock(),
        winner: null,
        boardMemory: {},
        logs: ["🔄 РЕВАНШ! Рулетка 50/50 выбрала: " + REGIONS[chosenReg].name + "! Прилавок торговца обновлен."],
        p1: { userName: gameState.p1.userName, hero: gameState.p1.hero, icon: h1.icon, name: h1.name, regionChoice: gameState.p1.regionChoice, pos: 1, soul: h1.soul, fials: h1.fials, inv: [...h1.inv], skip: false, loopDone: false, otrazaTurns: 0, history: [{ pos: 1, soul: h1.soul, fials: h1.fials }] },
        p2: { userName: gameState.p2.userName, hero: gameState.p2.hero, icon: h2.icon, name: h2.name, regionChoice: gameState.p2.regionChoice, pos: 60, soul: h2.soul, fials: h2.fials, inv: [...h2.inv], skip: false, loopDone: false, otrazaTurns: 0, history: [{ pos: 60, soul: h2.soul, fials: h2.fials }] }
    };

    await set(ref(db, "rooms/" + currentRoomId), rematchData);
};

async function catchPickpocket() {
    if (!gameState || gameState.status !== "playing") return;
    const enemyRole = myRole === "p1" ? "p2" : "p1";
    if (gameState[enemyRole] && gameState[enemyRole].stealing) {
        const s = JSON.parse(JSON.stringify(gameState));
        s[enemyRole].stealing = false;
        s[enemyRole].soul = Math.max(0, s[enemyRole].soul - 4);
        const pIdx = (s[enemyRole].inv || []).indexOf("pickpocket");
        if (pIdx !== -1) s[enemyRole].inv.splice(pIdx, 1);
        s.logs.push("⚡ " + s[myRole].name + " поймал вора с поличным! " + s[enemyRole].name + " теряет 4 Души и Мошну!");

        if (s[enemyRole].soul <= 0) {
            s.status = "finished";
            s.winner = myRole;
            s.logs.push("💀 Душа " + s[enemyRole].name + " угасла от удара!");
        }
        await set(ref(db, "rooms/" + currentRoomId), s);
    }
}

document.getElementById("p1-box").onclick = () => { if (myRole === "p1") catchPickpocket(); };
document.getElementById("p2-box").onclick = () => { if (myRole === "p2") catchPickpocket(); };

function openChoiceModal(choiceType) {
    const cfg = EVENT_CHOICES[choiceType];
    if (!cfg) return;
    const modal = document.getElementById("choice-modal");
    document.getElementById("choice-title").innerText = cfg.title;
    document.getElementById("choice-desc").innerText = cfg.desc;
    const btn1 = document.getElementById("choice-btn-1");
    const btn2 = document.getElementById("choice-btn-2");
    btn1.innerText = cfg.btn1.text;
    btn2.innerText = cfg.btn2.text;
    btn1.onclick = () => resolveChoice(cfg.btn1.action);
    btn2.onclick = () => resolveChoice(cfg.btn2.action);
    modal.style.display = "flex";
}

async function resolveChoice(decision) {
    document.getElementById("choice-modal").style.display = "none";
    if (!gameState || gameState.status !== "playing") return;
    const s = JSON.parse(JSON.stringify(gameState));
    applyEventChoice(decision, s, myRole);
    s.turn = myRole === "p1" ? "p2" : "p1";
    s.turnStart = Date.now();
    await set(ref(db, "rooms/" + currentRoomId), s);
}

function renderGame() {
    const s = gameState;
    const activeReg = s.activeRegion || "shteld";
    const regTitle = (activeReg === "sancelia" && s.granosActive) ? "🌸 Гранос (Фаза 2 Санцелии)" : REGIONS[activeReg].name;
    document.getElementById("active-region-label").innerText = "Королевство: " + regTitle;
    
    const statusLabel = document.getElementById("player-statuses-label");
    if (statusLabel && s[myRole]) {
        const p = s[myRole];
        const activeStatuses = [];
        if (p.inShadowWorld) activeStatuses.push("🌑 Мир Теней (" + (p.shadowDmgTaken || 0) + "/20 урона)");
        if (p.rageTurns > 0) activeStatuses.push("🧪 Яд Спеси (" + p.rageTurns + " х.)");
        if (p.slowTurns > 0) activeStatuses.push("🥀 Замедление (" + p.slowTurns + " х.)");
        if (p.frostActive) activeStatuses.push("❄️ Стылая сфера");
        if (p.stealing) activeStatuses.push("💰 Мошна активна");
        if (p.scentDebuff) activeStatuses.push("🫧 Аромат");
        if (p.skip) activeStatuses.push("⛓️ Обездвижен");
        if (p.inv && p.inv.includes("sin_crown")) activeStatuses.push("👑 Корона (" + (p.crownHealed || 0) + "/30)");
        if (p.inv && p.inv.includes("otraza")) activeStatuses.push("🌺 Отраза (" + (p.otrazaTurns || 3) + " х.)");

        statusLabel.innerText = activeStatuses.length > 0 ? activeStatuses.join(" • ") : "✨ Статусы: чисто";
        statusLabel.style.color = activeStatuses.length > 0 ? "#facc15" : "#938ca3";
    }

    const turnEl = document.getElementById("turn-status");
    const rollBtn = document.getElementById("btn-roll");
    const rematchBtn = document.getElementById("btn-rematch");
    const me = s[myRole];
    const enemyRole = myRole === "p1" ? "p2" : "p1";

    if (s.status === "playing") {
        matchRecorded = false;
        rematchBtn.style.display = "none";
        if (!roulettePlayed) {
            roulettePlayed = true;
            playRouletteAnimation(activeReg);
        }

        if (me && me.pendingChoice) {
            openChoiceModal(me.pendingChoice);
        } else {
            document.getElementById("choice-modal").style.display = "none";
        }

        if (me && me.blinded) {
            triggerBlindness(async () => {
                const fresh = JSON.parse(JSON.stringify(gameState));
                if (fresh && fresh[myRole]) {
                    fresh[myRole].blinded = false;
                    fresh.logs.push("👁️ " + fresh[myRole].name + " протер глаза и развеял Неугасаемую тьму!");
                    await set(ref(db, "rooms/" + currentRoomId), fresh);
                }
            });
        }

        if (me && me.burning) {
            triggerFire(
                async () => {
                    const fresh = JSON.parse(JSON.stringify(gameState));
                    if (fresh && fresh[myRole]) {
                        fresh[myRole].burning = false;
                        fresh.logs.push("💦 " + fresh[myRole].name + " успешно потушил пламя и спас свои вещи!");
                        await set(ref(db, "rooms/" + currentRoomId), fresh);
                    }
                },
                async () => {
                    const fresh = JSON.parse(JSON.stringify(gameState));
                    if (fresh && fresh[myRole]) {
                        fresh[myRole].burning = false;
                        const pMe = fresh[myRole];
                        if (pMe.inv && pMe.inv.length > 0) {
                            const burnedIdx = Math.floor(Math.random() * pMe.inv.length);
                            const burnedName = ITEMS[pMe.inv[burnedIdx]].name;
                            pMe.inv.splice(burnedIdx, 1);
                            fresh.logs.push("🔥 Пламя охватило мешок! Сгорел предмет: " + burnedName + "!");
                        } else {
                            pMe.soul = Math.max(0, pMe.soul - 10);
                            fresh.logs.push("🔥 Мешок пуст, и огонь обжег самого героя (-10 Души)!");
                            if (pMe.soul <= 0) {
                                fresh.status = "finished";
                                fresh.winner = enemyRole;
                            }
                        }
                        await set(ref(db, "rooms/" + currentRoomId), fresh);
                    }
                }
            );
        }

        syncPickpocketTimer(Boolean(me && me.stealing), async () => {
            if (!gameState || gameState.status !== "playing") return;
            const fresh = JSON.parse(JSON.stringify(gameState));
            const thief = fresh[myRole];
            const victim = fresh[enemyRole];
            if (thief && thief.stealing && victim && victim.fials > 0) {
                const stolen = Math.min(2, victim.fials);
                victim.fials -= stolen;
                thief.fials += stolen;
                fresh.logs.push({ owner: myRole, ownerText: "💰 Мошна украла +" + stolen + " фиал(а).", publicText: null });
                await set(ref(db, "rooms/" + currentRoomId), fresh);
            }
        });
    } else {
        syncPickpocketTimer(false, null);
    }

if (s.status === "waiting") {
        turnEl.innerText = "⏳ Ждем второго игрока...";
        turnEl.className = "turn-indicator wait";
        rollBtn.disabled = true;
    } else if (s.status === "finished") {
        turnEl.innerText = "🏁 Испытание завершено!";
        turnEl.className = "turn-indicator";
        rollBtn.disabled = true;
        rematchBtn.style.display = "block";
        roulettePlayed = false;

        if (!matchRecorded && me) {
            matchRecorded = true;
            profile.games += 1;
            const earned = me.fials;
            if (s.winner === myRole) {
                profile.wins += 1;
                profile.totalFials += earned;
            } else {
                profile.totalFials += Math.floor(earned * 0.3);
            }
            saveProfile();
            updateProfileUI();
        }
    } else if (s.turn === myRole) {
        turnEl.innerText = "🟢 ВАШ ХОД!";
        turnEl.className = "turn-indicator";
        rollBtn.disabled = Boolean(me && me.pendingChoice);
    } else {
        turnEl.innerText = "⏳ Ход соперника...";
        turnEl.className = "turn-indicator wait";
        rollBtn.disabled = true;
    }

    document.getElementById("p1-box").className = "player-box" + (myRole === "p1" ? " me" : "");
    document.getElementById("p1-name").innerText = s.p1.name + " [" + (s.p1.userName || "Игрок 1") + "]" + (myRole === "p1" ? " (Вы)" : "");
    document.getElementById("p1-stats").innerText = "❤️ Душа: " + s.p1.soul + " | 🏺 Фиалы: " + s.p1.fials;

    if (s.p2) {
        document.getElementById("p2-box").className = "player-box" + (myRole === "p2" ? " me" : "");
        document.getElementById("p2-name").innerText = s.p2.name + " [" + (s.p2.userName || "Игрок 2") + "]" + (myRole === "p2" ? " (Вы)" : "");
        document.getElementById("p2-stats").innerText = "❤️ Душа: " + s.p2.soul + " | 🏺 Фиалы: " + s.p2.fials;
    }

    const boardEl = document.getElementById("game-board");
    boardEl.innerHTML = "";
    const mem = s.boardMemory || {};

    for (let i = 1; i <= s.size; i++) {
        const cell = document.createElement("div");
        cell.className = "cell";
        const evObj = mem[i] ? EVENTS[mem[i]] : null;
        if (evObj && evObj.color) cell.classList.add(evObj.color);

        let icons = "";
        if (s.p1 && s.p1.pos === i) icons += (s.p1.icon || "👤");
        if (s.p2 && s.p2.pos === i) icons += (s.p2.icon || "😈");
        if (!icons && evObj) {
            icons = evObj.icon || "⚪";
        }

        const numSpan = document.createElement("span");
        numSpan.className = "cell-num";
        numSpan.innerText = i;
        const iconSpan = document.createElement("span");
        iconSpan.innerText = icons;

        cell.appendChild(numSpan);
        cell.appendChild(iconSpan);
        boardEl.appendChild(cell);
    }

    const isMyTurn = (s.status === "playing" && s.turn === myRole && !(me && me.pendingChoice));

    const invEl = document.getElementById("inventory-list");
    invEl.innerHTML = "";
    if (me && me.inv) {
        me.inv.forEach((itemKey, idx) => {
            if (!ITEMS[itemKey]) return;
            const chip = document.createElement("div");
            chip.className = "item-chip";

            const useBtn = document.createElement("button");
            useBtn.className = "item-use-btn";
            useBtn.innerText = ITEMS[itemKey].name;
            useBtn.disabled = !isMyTurn || itemKey === "sin_crown";
            useBtn.onclick = () => useItem(idx, itemKey);

            const sellBtn = document.createElement("button");
            sellBtn.className = "item-sell-btn";
            sellBtn.innerText = "+" + ITEMS[itemKey].sell + "🏺";
            sellBtn.disabled = !isMyTurn || ITEMS[itemKey].sell === 0;
            sellBtn.onclick = () => sellItem(idx, itemKey);

            chip.appendChild(useBtn);
            chip.appendChild(sellBtn);
            invEl.appendChild(chip);
        });
    }

    const shopEl = document.getElementById("shop-list");
    shopEl.innerHTML = "";
    const stock = s.shopStock || [];
    if (stock.length === 0) {
        const emptyMsg = document.createElement("span");
        emptyMsg.style.fontSize = "0.8rem";
        emptyMsg.style.color = "#938ca3";
        emptyMsg.innerText = "Прилавок пуст! Новый завоз будет при следующем сжатии поля.";
        shopEl.appendChild(emptyMsg);
    } else {
        stock.forEach((key, stockIdx) => {
            const item = ITEMS[key];
            if (!item) return;
            const btn = document.createElement("button");
            btn.className = "shop-buy-btn";
            btn.innerText = item.name + " (" + item.buy + "🏺)";
            btn.disabled = (!isMyTurn || !me || me.fials < item.buy);
            btn.onclick = () => buyItem(stockIdx, key);
            shopEl.appendChild(btn);
        });
    }

    const logEl = document.getElementById("event-log");
    logEl.innerHTML = "";
    (s.logs || []).slice().reverse().forEach(item => {
        let textToShow = "";
        if (typeof item === "string") {
            textToShow = item;
        } else if (item && typeof item === "object") {
            textToShow = (item.owner === myRole) ? item.ownerText : item.publicText;
        }
        if (!textToShow) return;

        const entry = document.createElement("div");
        entry.className = "log-entry";
        entry.innerText = textToShow;
        logEl.appendChild(entry);
    });
}

async function buyItem(stockIdx, itemKey) {
    if (!profile.seenItems) profile.seenItems = {};
profile.seenItems[itemKey] = true;
saveProfile();
    if (!gameState || gameState.turn !== myRole || gameState.status !== "playing") return;
    const s = JSON.parse(JSON.stringify(gameState));
    const me = s[myRole];
    const item = ITEMS[itemKey];
    if (!s.shopStock || s.shopStock[stockIdx] !== itemKey || me.fials < item.buy) return;

    me.fials -= item.buy;
    s.shopStock.splice(stockIdx, 1);
    if (!me.inv) me.inv = [];
    me.inv.push(itemKey);
    if (itemKey === "otraza") me.otrazaTurns = 3;
    s.logs.push("⚖️ " + me.name + " выкупает с прилавка: " + item.name + " за " + item.buy + " фиалов!");
    await set(ref(db, "rooms/" + currentRoomId), s);
}

async function sellItem(idx, itemKey) {
    if (!gameState || gameState.turn !== myRole || gameState.status !== "playing") return;
    const s = JSON.parse(JSON.stringify(gameState));
    const me = s[myRole];
    const item = ITEMS[itemKey];

    me.inv.splice(idx, 1);
    me.fials += item.sell;
    s.logs.push("⚖️ " + me.name + " продает торговцу " + item.name + " (+" + item.sell + " фиалов).");
    await set(ref(db, "rooms/" + currentRoomId), s);
}

document.getElementById("btn-roll").onclick = async () => {
    if (!gameState || gameState.turn !== myRole || gameState.status !== "playing") return;

    const s = JSON.parse(JSON.stringify(gameState));
    const me = s[myRole];
    const enemyRole = myRole === "p1" ? "p2" : "p1";
    const enemy = s[enemyRole];
    const dir = myRole === "p1" ? 1 : -1;
    const enemyDir = enemyRole === "p1" ? 1 : -1;
    let logMsg = "";

    if (!me.history) me.history = [];
    me.history.push({ pos: me.pos, soul: me.soul, fials: me.fials });
    if (me.history.length > 10) me.history.shift();

    if (enemy.frostActive && Math.abs(me.pos - enemy.pos) <= 5) {
        s.logs.push("❄️ " + me.name + " скован ледяной аурой Стылой сферы соперника и не может сдвинуться с места!");
        s.turn = enemyRole;
        s.turnStart = Date.now();
        await set(ref(db, "rooms/" + currentRoomId), s);
        return;
    }

    if (me.frostActive) {
        me.soul = Math.max(0, me.soul - 2);
        logMsg += "❄️ Стылая сфера обжигает холодом (-2 Души)! ";
    }

    if (me.inv && me.inv.includes("sin_crown")) {
        me.soul = Math.max(0, me.soul - 1);
        logMsg += "👑 Корона греха высасывает -1 Души! ";
    }

    if (me.soul <= 0) {
        s.status = "finished";
        s.winner = enemyRole;
        s.logs.push(logMsg + "💀 Душа " + me.name + " угасла от проклятий!");
        await set(ref(db, "rooms/" + currentRoomId), s);
        return;
    }

    if (me.inv && me.inv.includes("otraza")) {
        me.otrazaTurns = (me.otrazaTurns || 3) - 1;
        if (me.otrazaTurns <= 0) {
            me.inv.splice(me.inv.indexOf("otraza"), 1);
            logMsg += "🥀 Лепестки Отразы в мешке увяли и рассыпались. ";
        }
    }

    if (me.skip) {
        me.skip = false;
        s.logs.push(logMsg + "⏳ " + me.name + " пропускает ход, выбираясь из пут!");
        s.turn = enemyRole;
        s.turnStart = Date.now();
        await set(ref(db, "rooms/" + currentRoomId), s);
        return;
    }

    let steps = 1;
    const hId = String(me.hero || "").toLowerCase();
    const hName = String(me.name || "").toLowerCase();

    if (hId === "crayd" || hName.includes("крэйд")) {
        steps = Math.random() < 0.5 ? 5 : 6;
    } else if (hId === "rios" || hName.includes("риос")) {
        steps = Math.floor(Math.random() * 3) + 1;
        if (Math.random() < 0.5) me.soul = Math.min(100, me.soul + 1);
    } else {
        const r = Math.floor(Math.random() * 10) + 1;
        steps = r <= 4 ? 1 : (r <= 8 ? 2 : 4);
    }

    if (me.frostActive) steps = Math.max(1, steps - 2);

    if (me.rageTurns && me.rageTurns > 0) {
        steps += Math.floor(Math.random() * 3) + 1;
        me.rageTurns -= 1;
        logMsg += "🧪 Яд Спеси ускоряет шаг! ";
    }
    if (me.slowTurns && me.slowTurns > 0) {
        steps = Math.max(1, steps - 3);
        me.slowTurns -= 1;
        logMsg += "🥀 Шипы замедляют движение! ";
    }
    if (me.scentDebuff) {
        me.scentDebuff = false;
        const isGoingTowards = (dir === 1 && me.pos < enemy.pos) || (dir === -1 && me.pos > enemy.pos);
        steps = Math.max(1, steps + (isGoingTowards ? 1 : -1));
    }

    const prevPos = me.pos;
    me.pos += steps * dir;
    logMsg += "🎲 " + me.name + " делает шаг на " + steps + " кл. ";

    if (me.inShadowWorld) {
        enemy.pos += steps * enemyDir;
        if (enemy.pos > s.size) enemy.pos = 1;
        if (enemy.pos < 1) enemy.pos = s.size;
        logMsg += "🌑 Мир Теней передает +" + steps + " шага сопернику! ";
    }
    if (enemy.inShadowWorld) {
        me.pos -= steps * dir;
        logMsg += "🌑 Тень соперника отбрасывает вас на -" + steps + " шага! ";
    }

    const backstabDmg = checkBackstab(prevPos, me.pos, dir, enemy);
    if (backstabDmg > 0) {
        enemy.soul = Math.max(0, enemy.soul - backstabDmg);
        if (enemy.inShadowWorld) {
            enemy.shadowDmgTaken = (enemy.shadowDmgTaken || 0) + backstabDmg;
            if (enemy.shadowDmgTaken >= 20) {
                enemy.inShadowWorld = false;
                logMsg += "✨ Соперник получил 20 урона и вырвался из Мира Теней! ";
            }
        }
        logMsg += "🗡️ УДАР ИЗ НОЖЕН! Вы раните дезориентированного соперника на -" + backstabDmg + " Души! ";
    }
    if (me.inv && me.inv.includes("sin_crown")) {
        const passed = (dir === 1 && prevPos < enemy.pos && me.pos > enemy.pos) || (dir === -1 && prevPos > enemy.pos && me.pos < enemy.pos);
        if (passed) {
            enemy.soul = Math.max(0, enemy.soul - 1);
            logMsg += "👑 Проклятие Короны задевает соперника (-1 Души)! ";
        }
    }
    if (enemy.soul <= 0) {
        s.status = "finished";
        s.winner = myRole;
        s.logs.push(logMsg + "🏆 Соперник повержен внезапным ударом!");
        await set(ref(db, "rooms/" + currentRoomId), s);
        return;
    }

    let reachedEdge = false;
    if (me.pos > s.size) {
        me.pos = 1;
        reachedEdge = true;
    } else if (me.pos < 1) {
        me.pos = s.size;
        reachedEdge = true;
    }

    if (reachedEdge) {
        s.size = Math.max(15, s.size - 2);
        s.shopStock = generateShopStock();
        me.loopDone = true;
        logMsg += "🔥 Край сгорел! Поле сжалось, прилавок обновлен. ";
        if (hId === "crayd" || hName.includes("крэйд")) { me.soul += 5; me.fials += 5; }

        if (s.activeRegion === "agna") {
            const darkCell = Math.floor(Math.random() * s.size) + 1;
            if (!s.boardMemory) s.boardMemory = {};
            s.boardMemory[darkCell] = "unquenchable_dark";
            logMsg += "🌑 В Агне сгустилась Неугасаемая тьма! ";
        }
        if (s.activeRegion === "sancelia" && !s.granosActive && s.p1.loopDone && s.p2 && s.p2.loopDone) {
            s.granosActive = true;
            s.boardMemory = {};
            logMsg += "🌸 ОБА ИГРОКА ПРОШЛИ КРУГ! Санцелия расцветает и превращается в Гранос! ";
        }
    }

    if (enemy.pos > s.size) enemy.pos = s.size;

    if (me.pos === enemy.pos) {
        s.status = "finished";
        let winnerText = "";
        if (me.soul > enemy.soul) {
            s.winner = myRole;
            winnerText = "🏆 Побеждает " + me.name + " (Душа: " + me.soul + " против " + enemy.soul + ")!";
        } else if (enemy.soul > me.soul) {
            s.winner = enemyRole;
            winnerText = "🏆 Побеждает " + enemy.name + " (Душа: " + enemy.soul + " против " + me.soul + ")!";
        } else {
            s.winner = me.fials >= enemy.fials ? myRole : enemyRole;
            winnerText = me.fials >= enemy.fials ? "🏆 Ничья по Душе, но по фиалам побеждает " + me.name + "!" : "🏆 По фиалам побеждает " + enemy.name + "!";
        }

        s.logs.push("⚔️ СТОЛКНОВЕНИЕ ЛОБ В ЛОБ! " + winnerText);
        await set(ref(db, "rooms/" + currentRoomId), s);
        return;
    }

    if (!s.boardMemory) s.boardMemory = {};
    let evKey = s.boardMemory[me.pos];
    if (!evKey) {
        const regObj = REGIONS[s.activeRegion || "shteld"];
        const currentPool = (s.activeRegion === "sancelia" && s.granosActive) ? regObj.altPool : regObj.pool;
        evKey = currentPool[Math.floor(Math.random() * currentPool.length)];
        s.boardMemory[me.pos] = evKey;
    } else {
        logMsg += "[Повторная метка] ";
    }

    const ev = EVENTS[evKey] || EVENTS.empty_waste;
    if (!profile.seenEvents) profile.seenEvents = {};
profile.seenEvents[evKey] = true;
saveProfile();
    let soulDelta = ev.soul;
    let eventText = ev.text;

    if (soulDelta < 0 && me.rageTurns && me.rageTurns > 0) {
        soulDelta = Math.ceil(soulDelta / 2);
        eventText += " [🧪 Яд Спеси смягчил удар: " + soulDelta + " Души]";
    }

    logMsg += eventText;
    me.fials += ev.fials;

    if (soulDelta > 0 && me.inv && me.inv.includes("sin_crown")) {
        me.crownHealed = (me.crownHealed || 0) + soulDelta;
        if (me.crownHealed >= 30) {
            me.inv.splice(me.inv.indexOf("sin_crown"), 1);
            logMsg += " 👑 Исцеление сняло проклятую Корону греха! ";
        }
    }
    me.soul = Math.min(100, Math.max(0, me.soul + soulDelta));

    if (soulDelta < 0 && me.inShadowWorld) {
        me.shadowDmgTaken = (me.shadowDmgTaken || 0) + Math.abs(soulDelta);
        if (me.shadowDmgTaken >= 20) {
            me.inShadowWorld = false;
            logMsg += " ✨ Вы приняли 20 урона и вырвались из Мира Теней! ";
        }
    }

    if (ev.blind) me.blinded = true;
    if (ev.extraSteps) {
        me.pos += ev.extraSteps * dir;
        let extraEdge = false;
        if (me.pos > s.size) {
            me.pos = 1;
            extraEdge = true;
        } else if (me.pos < 1) {
            me.pos = s.size;
            extraEdge = true;
        }
        if (extraEdge) {
            s.size = Math.max(15, s.size - 2);
            s.shopStock = generateShopStock();
            me.loopDone = true;
            logMsg += " 🔥 Рывок сжег край измерения! Поле сжалось, прилавок обновлен. ";
            if (hId === "crayd" || hName.includes("крэйд")) { me.soul += 5; me.fials += 5; }
            if (enemy.pos > s.size) enemy.pos = s.size;
        }
    }
    if (ev.slowTurns) me.slowTurns = ev.slowTurns;
    if (ev.giveItem) {
        if (!me.inv) me.inv = [];
        me.inv.push(ev.giveItem);
        if (ev.giveItem === "otraza") me.otrazaTurns = 3;
    }

    if (me.soul <= 0) {
        s.status = "finished";
        s.winner = enemyRole;
        logMsg += " 💀 Душа " + me.name + " угасла! Победа достается " + enemy.name + "!";
        s.logs.push(logMsg);
        await set(ref(db, "rooms/" + currentRoomId), s);
        return;
    }

    if (ev.choiceType) {
        if (ev.choiceType === "shadow" && me.inShadowWorld) {
            logMsg += " 🌑 Вы уже блуждаете в Мире Теней — повторный разлом не действует.";
        } else {
            me.pendingChoice = ev.choiceType;
            s.logs.push(logMsg);
            await set(ref(db, "rooms/" + currentRoomId), s);
            return;
        }
    }

    if (ev.skip) {
        if (evKey === "glass_chime" && me.inv && me.inv.includes("otraza")) {
            logMsg += " 🌺 Цветок Отразы в мешке заглушает Звон Глэссов! Вы не теряете ход.";
        } else {
            const aegisIdx = (me.inv || []).indexOf("aegis");
            if (aegisIdx !== -1) {
                me.inv.splice(aegisIdx, 1);
                logMsg += " 🛡️ Щит Эгиды рассыпался, но спас от капкана!";
            } else if (me.hero === "diessa") {
                me.pos = Math.floor(Math.random() * s.size) + 1;
                logMsg += " 🎵 Диесса разрушает оковы и телепортируется!";
            } else if (me.hero === "lira") {
                me.soul = Math.min(100, me.soul + 10);
                me.skip = true;
                logMsg += " 🩸 Магия крови исцеляет Лиру (+10 Души), но ход пропущен.";
            } else {
                me.skip = true;
            }
        }
    }

    s.logs.push(logMsg);
    s.turn = enemyRole;
    s.turnStart = Date.now();
    await set(ref(db, "rooms/" + currentRoomId), s);
};

async function useItem(idx, itemKey) {
    if (!profile.seenItems) profile.seenItems = {};
profile.seenItems[itemKey] = true;
saveProfile();
    if (!gameState || gameState.turn !== myRole || gameState.status !== "playing") return;
    const s = JSON.parse(JSON.stringify(gameState));
    const me = s[myRole];
    me.inv.splice(idx, 1);
    const res = applyItemEffect(itemKey, s, myRole);
    if (res && (res.ownerMsg || res.publicMsg)) {
        s.logs.push({ owner: myRole, ownerText: res.ownerMsg, publicText: res.publicMsg });
    }
    await set(ref(db, "rooms/" + currentRoomId), s);
}
