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
                return "🍷 " + me.name + " исцеляется (+15 Души) и сбрасывает проклятую Корону греха!";
            }
        }
        return "🍷 " + me.name + " выпивает Экстракт Воли (+15 Души).";
    }
    if (itemKey === "blood_harp") {
        [enemy.pos - 1, enemy.pos + 1].forEach(c => {
            if (c >= 1 && c <= state.size) state.boardMemory[c] = "scorpenid";
        });
        return "🩸 " + me.name + " играет на Арфе крови! Клетки вокруг соперника превращены в капканы.";
    }
    if (itemKey === "ballad") {
        [me.pos + dir, me.pos + dir * 3].forEach(c => {
            if (c >= 1 && c <= state.size) state.boardMemory[c] = "kara_riosa";
        });
        return "🎵 " + me.name + " поет Балладу Неверделла, создавая благословенные клетки впереди!";
    }
    if (itemKey === "boots") {
        if (me.skip) {
            me.inv.push("boots");
            return "⛓️ Вы обездвижены ловушкой и не можете использовать Сапоги Скитальца!";
        }
        me.pos += 4 * dir;
        if (me.pos > state.size) {
            me.pos = 1;
            state.size = Math.max(15, state.size - 2);
        } else if (me.pos < 1) {
            me.pos = state.size;
            state.size = Math.max(15, state.size - 2);
        }
        return "🥾 " + me.name + " использует Сапоги Скитальца и совершает рывок на 4 клетки!";
    }
    if (itemKey === "scrolls") {
        if (me.skip) {
            me.inv.push("scrolls");
            return "⛓️ Вы обездвижены ловушкой и не можете активировать Скрижали!";
        }
        me.pos += 8 * dir;
        if (me.pos > state.size) {
            me.pos = (me.pos - state.size);
            state.size = Math.max(15, state.size - 2);
        } else if (me.pos < 1) {
            me.pos = (state.size + me.pos);
            state.size = Math.max(15, state.size - 2);
        }
        return "📜 " + me.name + " активирует Воспаряющие скрижали и переносится на 8 клеток вперед!";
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
        return "🐾 " + me.name + " взывает к силе Лиргов! 3 клетки перед соперником превращены в ловушки.";
    }
    if (itemKey === "rage_poison") {
        me.rageTurns = 2;
        return "🧪 " + me.name + " выпивает Яд Спеси! На 2 хода: +1..3 к шагу и вдвое меньше урона от монстров.";
    }
    if (itemKey === "otraza") {
        const randCell = Math.floor(Math.random() * state.size) + 1;
        state.boardMemory[randCell] = "glass_chime";
        return "🌺 " + me.name + " развеивает лепестки Отразы, создавая «Звон Глэссов» на клетке " + randCell + "!";
    }
    if (itemKey === "agna_art") {
        const agnaEvents = ["secret_paths", "unquenchable_dark"];
        for (let i = 0; i < 2; i++) {
            const randCell = Math.floor(Math.random() * state.size) + 1;
            state.boardMemory[randCell] = agnaEvents[Math.floor(Math.random() * agnaEvents.length)];
        }
        return "🎭 " + me.name + " применяет Искусство Агны! На карте появились 2 скрытых события теней.";
    }
    if (itemKey === "bottle_scent") {
        enemy.scentDebuff = true;
        return "🫧 " + me.name + " распыляет Аромат в бутылке! Следующий шаг соперника искажен.";
    }
    if (itemKey === "fire_flask") {
        enemy.burning = true;
        return "🔥 " + me.name + " бросает Склянку с пламенем! Инвентарь соперника охвачен огнем!";
    }
    if (itemKey === "pickpocket") {
        if (me.stealing) {
            me.stealing = false;
            return "💰 " + me.name + " прячет Мошну карманника и прекращает кражу.";
        } else {
            me.stealing = true;
            me.inv.push("pickpocket");
            return "💰 " + me.name + " запускает Мошну карманника! Фиалы соперника начали утекать...";
        }
    }
    if (itemKey === "sin_crown") {
        me.inv.push("sin_crown");
        return "👑 Корона греха впилась в голову! Она не снимается, пока вы не исцелите +30 Души.";
    }
    if (itemKey === "aegis") {
        me.inv.push("aegis");
        return "🛡️ Щит Эгиды работает пассивно — он сам сработает при попадании в капкан!";
    }
    if (itemKey === "swap_orb") {
        const tempPos = me.pos;
        me.pos = enemy.pos;
        enemy.pos = tempPos;
        return "🔮 " + me.name + " активирует Сферу Сдвига и меняется местами с соперником!";
    }
    if (itemKey === "sofilett_clock") {
        const sacrificeCount = (me.inv || []).length;
        if (sacrificeCount === 0) {
            me.inv.push("sofilett_clock");
            return "⏳ Часам Софилетт нужна жертва! В вашем мешке нет других предметов.";
        }
        const history = me.history || [];
        const targetIdx = Math.max(0, history.length - sacrificeCount);
        const pastSnap = history[targetIdx];
        me.inv = []; // Все предметы сгорают ради отката времени
        if (pastSnap) {
            me.pos = pastSnap.pos;
            me.soul = pastSnap.soul;
            me.fials = pastSnap.fials;
            return "⏳ ЧАСЫ СОФИЛЕТТ! Принеся в жертву " + sacrificeCount + " предмет(а), вы отмотали время назад и восстановили Душу (" + me.soul + ") и фиалы (" + me.fials + ")!";
        }
        return "⏳ Часы Софилетт поглотили " + sacrificeCount + " предмет(а), но прошлое оказалось слишком близко.";
    }
    if (itemKey === "frost_sphere") {
        me.frostActive = true;
        return "❄️ Стылая сфера активирована! Соперник замерзнет в радиусе 5 клеток от вас (-2 к вашему шагу и -2 Души за ход).";
    }
    return "";
}
