export const ITEMS = {
    boots: { name: "🥾 Сапоги (+4 шага)", buy: 10, sell: 5, rarity: 3 },
    potion: { name: "🍷 Экстракт (+15 Души)", buy: 12, sell: 6, rarity: 3 },
    blood_harp: { name: "🩸 Арфа крови", buy: 18, sell: 9, rarity: 2 },
    ballad: { name: "🎵 Баллада", buy: 15, sell: 7, rarity: 2 },
    aegis: { name: "🛡️ Щит Эгиды", buy: 14, sell: 7, rarity: 2 },
    swap_orb: { name: "🔮 Сфера Сдвига", buy: 20, sell: 10, rarity: 1 },
    scrolls: { name: "📜 Воспаряющие скрижали (+8 кл.)", buy: 22, sell: 11, rarity: 1 },
    platinum_claw: { name: "🐾 Платиновый коготь", buy: 19, sell: 9, rarity: 2 },
    rage_poison: { name: "🧪 Яд Спеси (Бафф 2 хода)", buy: 16, sell: 8, rarity: 2 },
    otraza: { name: "🌺 Отраза (Анти-Глэсс)", buy: 14, sell: 7, rarity: 2 },
    agna_art: { name: "🎭 Искусство Агны (Редко)", buy: 25, sell: 12, rarity: 1 },
    bottle_scent: { name: "🫧 Аромат в бутылке", buy: 15, sell: 7, rarity: 2 },
    pickpocket: { name: "💰 Мошна карманника", buy: 17, sell: 8, rarity: 2 },
    fire_flask: { name: "🔥 Склянка с пламенем", buy: 21, sell: 10, rarity: 1 },
    sin_crown: { name: "👑 Корона греха (Проклятие)", buy: 8, sell: 0, rarity: 1 },
    sofilett_clock: { name: "⏳ Часы Софилетт (Редко)", buy: 26, sell: 13, rarity: 1 },
    frost_sphere: { name: "❄️ Стылая сфера (Очень редко)", buy: 28, sell: 14, rarity: 1 }
};

export function generateShopStock() {
    const weightedPool = [];
    Object.entries(ITEMS).forEach(([key, item]) => {
        for (let i = 0; i < (item.rarity || 1); i++) {
            weightedPool.push(key);
        }
    });
    const stock = [];
    for (let i = 0; i < 5; i++) {
        stock.push(weightedPool[Math.floor(Math.random() * weightedPool.length)]);
    }
    return stock;
}

export function applyItemEffect(itemKey, state, myRole) {
    const me = state[myRole];
    const enemyRole = myRole === "p1" ? "p2" : "p1";
    const enemy = state[enemyRole];
    const dir = myRole === "p1" ? 1 : -1;
    if (!state.boardMemory) state.boardMemory = {};

    if (itemKey === "potion") {
        me.soul = Math.min(100, me.soul + 15);
        if (me.inv && me.inv.includes("sin_crown")) {
            me.crownHealed = (me.crownHealed || 0) + 15;
            if (me.crownHealed >= 30) {
                me.inv.splice(me.inv.indexOf("sin_crown"), 1);
                return { ownerMsg: "🍷 +15 Души. Проклятая Корона греха снята!", publicMsg: "🍷 " + me.name + " выпил Экстракт (+15 Души) и сбросил проклятие." };
            }
        }
        return { ownerMsg: "🍷 Выпито: +15 Души.", publicMsg: "🍷 " + me.name + " восстановил +15 Души." };
    }
    if (itemKey === "blood_harp") {
        [enemy.pos - 1, enemy.pos + 1].forEach(c => {
            if (c >= 1 && c <= state.size) state.boardMemory[c] = "scorpenid";
        });
        return { ownerMsg: "🩸 Арфа крови: вокруг врага расставлены капканы.", publicMsg: "🎭 " + me.name + " тайно использовал предмет..." };
    }
    if (itemKey === "ballad") {
        [me.pos + dir, me.pos + dir * 3].forEach(c => {
            if (c >= 1 && c <= state.size) state.boardMemory[c] = "kara_riosa";
        });
        return { ownerMsg: "🎵 Баллада: впереди созданы точки исцеления.", publicMsg: "🎵 " + me.name + " исполнил Балладу Неверделла." };
    }
    if (itemKey === "boots") {
        if (me.skip) {
            me.inv.push("boots");
            return { ownerMsg: "⛓️ Вы обездвижены и не можете надеть Сапоги!", publicMsg: null };
        }
        me.pos += 4 * dir;
        if (me.pos > state.size) { me.pos = 1; state.size = Math.max(15, state.size - 2); }
        else if (me.pos < 1) { me.pos = state.size; state.size = Math.max(15, state.size - 2); }
        return { ownerMsg: "🥾 Рывок на +4 клетки.", publicMsg: "🥾 " + me.name + " совершил рывок в Сапогах." };
    }
    if (itemKey === "scrolls") {
        if (me.skip) {
            me.inv.push("scrolls");
            return { ownerMsg: "⛓️ Вы обездвижены и не можете открыть Скрижали!", publicMsg: null };
        }
        me.pos += 8 * dir;
        if (me.pos > state.size) { me.pos = (me.pos - state.size); state.size = Math.max(15, state.size - 2); }
        else if (me.pos < 1) { me.pos = (state.size + me.pos); state.size = Math.max(15, state.size - 2); }
        return { ownerMsg: "📜 Скрижали: перенос на +8 клеток!", publicMsg: "📜 " + me.name + " мгновенно переместился по Скрижалям!" };
    }
    if (itemKey === "platinum_claw") {
        const enemyDir = enemyRole === "p1" ? 1 : -1;
        const traps = ["scorpenid", "taraxacum_event", "plant_embrace_thorns"];
        for (let step = 1; step <= 3; step++) {
            const target = enemy.pos + step * enemyDir;
            if (target >= 1 && target <= state.size) {
                state.boardMemory[target] = traps[Math.floor(Math.random() * traps.length)];
            }
        }
        return { ownerMsg: "🐾 Платиновый коготь: 3 клетки перед врагом заминированы.", publicMsg: "🎭 " + me.name + " тайно использовал предмет..." };
    }
    if (itemKey === "rage_poison") {
        me.rageTurns = 2;
        return { ownerMsg: "🧪 Яд Спеси активен на 2 хода (+шаг и 50% защиты).", publicMsg: "🎭 " + me.name + " выпил неизвестную склянку..." };
    }
    if (itemKey === "otraza") {
        const randCell = Math.floor(Math.random() * state.size) + 1;
        state.boardMemory[randCell] = "glass_chime";
        return { ownerMsg: "🌺 Отраза: на клетке " + randCell + " создан Звон Глэссов.", publicMsg: "🎭 " + me.name + " развеял лепестки на поле..." };
    }
    if (itemKey === "agna_art") {
        const agnaEvents = ["secret_paths", "unquenchable_dark"];
        for (let i = 0; i < 2; i++) {
            const randCell = Math.floor(Math.random() * state.size) + 1;
            state.boardMemory[randCell] = agnaEvents[Math.floor(Math.random() * agnaEvents.length)];
        }
        return { ownerMsg: "🎭 Искусство Агны: добавлены 2 скрытых события теней.", publicMsg: "🎭 " + me.name + " тайно использовал предмет..." };
    }
    if (itemKey === "bottle_scent") {
        enemy.scentDebuff = true;
        return { ownerMsg: "🫧 Аромат в бутылке: следующий шаг врага искажен.", publicMsg: "🎭 " + me.name + " тайно использовал предмет..." };
    }
    if (itemKey === "fire_flask") {
        enemy.burning = true;
        return { ownerMsg: "🔥 Склянка брошена: мешок врага охвачен огнем!", publicMsg: "🔥 " + me.name + " метнул Склянку с пламенем!" };
    }
    if (itemKey === "pickpocket") {
        if (me.stealing) {
            me.stealing = false;
            return { ownerMsg: "💰 Мошна спрятана.", publicMsg: null };
        } else {
            me.stealing = true;
            me.inv.push("pickpocket");
            return { ownerMsg: "💰 Мошна активирована: идет кража фиалов...", publicMsg: null };
        }
    }
    if (itemKey === "sin_crown") {
        me.inv.push("sin_crown");
        return { ownerMsg: "👑 Корона греха впилась в голову (-1 HP/ход).", publicMsg: "👑 " + me.name + " надел проклятую Корону греха!" };
    }
    if (itemKey === "aegis") {
        me.inv.push("aegis");
        return { ownerMsg: "🛡️ Щит Эгиды работает пассивно.", publicMsg: null };
    }
    if (itemKey === "swap_orb") {
        const tempPos = me.pos;
        me.pos = enemy.pos;
        enemy.pos = tempPos;
        return { ownerMsg: "🔮 Сфера Сдвига: вы поменялись местами с врагом!", publicMsg: "🔮 " + me.name + " поменялся с вами местами!" };
    }
    if (itemKey === "sofilett_clock") {
        const sacrificeCount = (me.inv || []).length;
        if (sacrificeCount === 0) {
            me.inv.push("sofilett_clock");
            return { ownerMsg: "⏳ Нужен хотя бы 1 предмет в мешке для жертвы!", publicMsg: null };
        }
        const history = me.history || [];
        const targetIdx = Math.max(0, history.length - sacrificeCount);
        const pastSnap = history[targetIdx];
        me.inv = [];
        if (pastSnap) {
            me.pos = pastSnap.pos;
            me.soul = pastSnap.soul;
            me.fials = pastSnap.fials;
            return { ownerMsg: "⏳ Часы Софилетт: откат на " + sacrificeCount + " ход(а) назад!", publicMsg: "⏳ " + me.name + " отмотал время назад с помощью Часов Софилетт!" };
        }
        return { ownerMsg: "⏳ Часы сработали, но прошлое слишком близко.", publicMsg: "⏳ " + me.name + " активировал Часы Софилетт." };
    }
    if (itemKey === "frost_sphere") {
        me.frostActive = true;
        return { ownerMsg: "❄️ Стылая сфера активна (заморозка врага в 5 кл.).", publicMsg: "❄️ Повеяло леденящим холодом... " + me.name + " что-то активировал." };
    }
    return { ownerMsg: "", publicMsg: null };
}
export function applyItemEffect(itemKey, state, myRole) {
    const me = state[myRole];
    const enemyRole = myRole === "p1" ? "p2" : "p1";
    const enemy = state[enemyRole];
    const dir = myRole === "p1" ? 1 : -1;
    if (!state.boardMemory) state.boardMemory = {};

    if (itemKey === "potion") {
        me.soul = Math.min(100, me.soul + 15);
        if (me.inv && me.inv.includes("sin_crown")) {
            me.crownHealed = (me.crownHealed || 0) + 15;
            if (me.crownHealed >= 30) {
                me.inv.splice(me.inv.indexOf("sin_crown"), 1);
                return { ownerMsg: "🍷 +15 Души. Проклятая Корона греха снята!", publicMsg: "🍷 " + me.name + " выпил Экстракт (+15 Души) и сбросил проклятие." };
            }
        }
        return { ownerMsg: "🍷 Выпито: +15 Души.", publicMsg: "🍷 " + me.name + " восстановил +15 Души." };
    }
    if (itemKey === "blood_harp") {
        [enemy.pos - 1, enemy.pos + 1].forEach(c => {
            if (c >= 1 && c <= state.size) state.boardMemory[c] = "scorpenid";
        });
        return { ownerMsg: "🩸 Арфа крови: вокруг врага расставлены капканы.", publicMsg: "🎭 " + me.name + " тайно использовал предмет..." };
    }
    if (itemKey === "ballad") {
        [me.pos + dir, me.pos + dir * 3].forEach(c => {
            if (c >= 1 && c <= state.size) state.boardMemory[c] = "kara_riosa";
        });
        return { ownerMsg: "🎵 Баллада: впереди созданы точки исцеления.", publicMsg: "🎵 " + me.name + " исполнил Балладу Неверделла." };
    }
    if (itemKey === "boots") {
        if (me.skip) {
            me.inv.push("boots");
            return { ownerMsg: "⛓️ Вы обездвижены и не можете надеть Сапоги!", publicMsg: null };
        }
        me.pos += 4 * dir;
        if (me.pos > state.size) { me.pos = 1; state.size = Math.max(15, state.size - 2); }
        else if (me.pos < 1) { me.pos = state.size; state.size = Math.max(15, state.size - 2); }
        return { ownerMsg: "🥾 Рывок на +4 клетки.", publicMsg: "🥾 " + me.name + " совершил рывок в Сапогах." };
    }
    if (itemKey === "scrolls") {
        if (me.skip) {
            me.inv.push("scrolls");
            return { ownerMsg: "⛓️ Вы обездвижены и не можете открыть Скрижали!", publicMsg: null };
        }
        me.pos += 8 * dir;
        if (me.pos > state.size) { me.pos = (me.pos - state.size); state.size = Math.max(15, state.size - 2); }
        else if (me.pos < 1) { me.pos = (state.size + me.pos); state.size = Math.max(15, state.size - 2); }
        return { ownerMsg: "📜 Скрижали: перенос на +8 клеток!", publicMsg: "📜 " + me.name + " мгновенно переместился по Скрижалям!" };
    }
    if (itemKey === "platinum_claw") {
        const enemyDir = enemyRole === "p1" ? 1 : -1;
        const traps = ["scorpenid", "taraxacum_event", "plant_embrace_thorns"];
        for (let step = 1; step <= 3; step++) {
            const target = enemy.pos + step * enemyDir;
            if (target >= 1 && target <= state.size) {
                state.boardMemory[target] = traps[Math.floor(Math.random() * traps.length)];
            }
        }
        return { ownerMsg: "🐾 Платиновый коготь: 3 клетки перед врагом заминированы.", publicMsg: "🎭 " + me.name + " тайно использовал предмет..." };
    }
    if (itemKey === "rage_poison") {
        me.rageTurns = 2;
        return { ownerMsg: "🧪 Яд Спеси активен на 2 хода (+шаг и 50% защиты).", publicMsg: "🎭 " + me.name + " выпил неизвестную склянку..." };
    }
    if (itemKey === "otraza") {
        const randCell = Math.floor(Math.random() * state.size) + 1;
        state.boardMemory[randCell] = "glass_chime";
        return { ownerMsg: "🌺 Отраза: на клетке " + randCell + " создан Звон Глэссов.", publicMsg: "🎭 " + me.name + " развеял лепестки на поле..." };
    }
    if (itemKey === "agna_art") {
        const agnaEvents = ["secret_paths", "unquenchable_dark"];
        for (let i = 0; i < 2; i++) {
            const randCell = Math.floor(Math.random() * state.size) + 1;
            state.boardMemory[randCell] = agnaEvents[Math.floor(Math.random() * agnaEvents.length)];
        }
        return { ownerMsg: "🎭 Искусство Агны: добавлены 2 скрытых события теней.", publicMsg: "🎭 " + me.name + " тайно использовал предмет..." };
    }
    if (itemKey === "bottle_scent") {
        enemy.scentDebuff = true;
        return { ownerMsg: "🫧 Аромат в бутылке: следующий шаг врага искажен.", publicMsg: "🎭 " + me.name + " тайно использовал предмет..." };
    }
    if (itemKey === "fire_flask") {
        enemy.burning = true;
        return { ownerMsg: "🔥 Склянка брошена: мешок врага охвачен огнем!", publicMsg: "🔥 " + me.name + " метнул Склянку с пламенем!" };
    }
    if (itemKey === "pickpocket") {
        if (me.stealing) {
            me.stealing = false;
            return { ownerMsg: "💰 Мошна спрятана.", publicMsg: null };
        } else {
            me.stealing = true;
            me.inv.push("pickpocket");
            return { ownerMsg: "💰 Мошна активирована: идет кража фиалов...", publicMsg: null };
        }
    }
    if (itemKey === "sin_crown") {
        me.inv.push("sin_crown");
        return { ownerMsg: "👑 Корона греха впилась в голову (-1 HP/ход).", publicMsg: "👑 " + me.name + " надел проклятую Корону греха!" };
    }
    if (itemKey === "aegis") {
        me.inv.push("aegis");
        return { ownerMsg: "🛡️ Щит Эгиды работает пассивно.", publicMsg: null };
    }
    if (itemKey === "swap_orb") {
        const tempPos = me.pos;
        me.pos = enemy.pos;
        enemy.pos = tempPos;
        return { ownerMsg: "🔮 Сфера Сдвига: вы поменялись местами с врагом!", publicMsg: "🔮 " + me.name + " поменялся с вами местами!" };
    }
    if (itemKey === "sofilett_clock") {
        const sacrificeCount = (me.inv || []).length;
        if (sacrificeCount === 0) {
            me.inv.push("sofilett_clock");
            return { ownerMsg: "⏳ Нужен хотя бы 1 предмет в мешке для жертвы!", publicMsg: null };
        }
        const history = me.history || [];
        const targetIdx = Math.max(0, history.length - sacrificeCount);
        const pastSnap = history[targetIdx];
        me.inv = [];
        if (pastSnap) {
            me.pos = pastSnap.pos;
            me.soul = pastSnap.soul;
            me.fials = pastSnap.fials;
            return { ownerMsg: "⏳ Часы Софилетт: откат на " + sacrificeCount + " ход(а) назад!", publicMsg: "⏳ " + me.name + " отмотал время назад с помощью Часов Софилетт!" };
        }
        return { ownerMsg: "⏳ Часы сработали, но прошлое слишком близко.", publicMsg: "⏳ " + me.name + " активировал Часы Софилетт." };
    }
    if (itemKey === "frost_sphere") {
        me.frostActive = true;
        return { ownerMsg: "❄️ Стылая сфера активна (заморозка врага в 5 кл.).", publicMsg: "❄️ Повеяло леденящим холодом... " + me.name + " что-то активировал." };
    }
    return { ownerMsg: "", publicMsg: null };
}
