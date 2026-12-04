import { ITEMS } from "./items.js";

export const EVENTS = {
    // Базовые и Штельд
    empty_waste: { icon: "💨", text: "🏜️ Пустошь: ветер гонит песок. Спокойный шаг.", fials: 0, soul: 0, skip: false, color: "empty_waste" },
    statue: { icon: "🗿", text: "🗿 Статуя в песках: найден тайник! (+5 фиалов)", fials: 5, soul: 0, skip: false, color: "statue" },
    crystal_mine: { icon: "💎", text: "💎 Жила кристаллов: россыпь осколков! (+10 фиалов)", fials: 10, soul: 0, skip: false, color: "statue" },
    kara_riosa: { icon: "🏛️", text: "🏛️ Кара Риоса: молитва у руин укрепляет Душу. (+5 Души)", fials: 0, soul: 5, skip: false, color: "kara_riosa" },
    scorpenid: { icon: "🦂", text: "🦂 Ловушка Скорпенида! (-5 Души и пропуск хода)", fials: 0, soul: -5, skip: true, color: "scorpenid" },
    taraxacum_event: { icon: "🌱", text: "🌱 Заросли Тараксакума! Яростный выпад чудовища. (-15 Души)", fials: 0, soul: -15, skip: false, color: "taraxacum_event" },

    // Агна
    secret_paths: { icon: "🐍", text: "🐍 Тайные тропы Агны: вы скользите вдоль дорог, совершая +3 шага вперед!", fials: 0, soul: 0, skip: false, extraSteps: 3, color: "kara_riosa" },
    unquenchable_dark: { icon: "🌑", text: "🌑 Неугасаемая тьма! Сгусток мрака наносит удар (-5 Души) и накладывает слепоту!", fials: 0, soul: -5, skip: false, blind: true, color: "scorpenid" },
    assassin_ambush: { icon: "🗡️", text: "🗡️ Засада убийц Агны! Из теней выходят клинки.", fials: 0, soul: 0, skip: false, choiceType: "ambush", color: "taraxacum_event" },
    shadow_world: { icon: "🌀", text: "🌀 Разлом в Мир Теней! Пространство искажается.", fials: 0, soul: 0, skip: false, choiceType: "shadow", color: "scorpenid" },

    // Санцелия
    glass_chime: { icon: "🔔", text: "🔔 Звон Глэссов: вы замираете, пережидая слежку. Пропуск следующего хода.", fials: 0, soul: 0, skip: true, color: "scorpenid" },
    crystal_road: { icon: "✨", text: "✨ Хрустальные дороги: свободный и безопасный путь. (+1 фиал)", fials: 1, soul: 0, skip: false, color: "statue" },

    // Гранос (вторая фаза Санцелии)
    flower_field: { icon: "🌸", text: "🌸 Цветочное поле Граноса: среди лепестков вы находите редкий цветок Отразы!", fials: 0, soul: 0, skip: false, giveItem: "otraza", color: "kara_riosa" },
    plant_embrace_heal: { icon: "🌿", text: "🌿 Объятие растений: живительный сок омывает ваши раны. (+10 Души)", fials: 0, soul: 10, skip: false, color: "kara_riosa" },
    plant_embrace_trap: { icon: "🕸️", text: "🕸️ Объятие растений: лианы опутывают ноги! Пропуск хода.", fials: 0, soul: 0, skip: true, color: "scorpenid" },
    plant_embrace_thorns: { icon: "🥀", text: "🥀 Объятие растений: шипы впиваются в кожу! (-3 к шагу на 2 хода)", fials: 0, soul: 0, skip: false, slowTurns: 2, color: "scorpenid" }
};

export const EVENT_CHOICES = {
    ambush: {
        title: "🗡️ Засада убийц Агны!",
        desc: "Наемники преградили путь. Примете бой или попытаетесь прорваться?",
        btn1: { text: "⚔️ Сразиться (-10 Души, лут)", action: "ambush_fight" },
        btn2: { text: "💨 Сбежать (-5 Души, +3 шага)", action: "ambush_run" }
    },
    shadow: {
        title: "🌀 Шаг в Мир Теней",
        desc: "Войти во тьму? Ваши шаги будут передаваться врагу, а его шаги — отниматься у вас. Выход — после получения 20 урона.",
        btn1: { text: "🌑 Войти в тень", action: "shadow_enter" },
        btn2: { text: "🚶 Пройти мимо", action: "shadow_skip" }
    }
};

export function applyEventChoice(decision, state, myRole) {
    const me = state[myRole];
    const enemyRole = myRole === "p1" ? "p2" : "p1";
    const enemy = state[enemyRole];
    const dir = myRole === "p1" ? 1 : -1;
    me.pendingChoice = null;

    if (decision === "ambush_fight") {
        me.soul = Math.max(0, me.soul - 10);
        const lootFials = Math.floor(Math.random() * 6) + 5;
        const lootItem = Math.random() < 0.5 ? "rage_poison" : "pickpocket";
        me.fials += lootFials;
        if (!me.inv) me.inv = [];
        me.inv.push(lootItem);
        state.logs.push("⚔️ " + me.name + " принял бой с убийцами (-10 Души)! Трофеи: +" + lootFials + " фиалов и " + ITEMS[lootItem].name + "!");
        if (me.soul <= 0) {
            state.status = "finished";
            state.winner = enemyRole;
            state.logs.push("💀 " + me.name + " пал в засаде!");
        }
    } else if (decision === "ambush_run") {
        me.soul = Math.max(0, me.soul - 5);
        me.pos += 3 * dir;
        if (me.pos > state.size) me.pos = 1;
        if (me.pos < 1) me.pos = state.size;
        state.logs.push("💨 " + me.name + " вырывается из засады (-5 Души) и отскакивает на 3 шага вперед!");
        if (me.soul <= 0) {
            state.status = "finished";
            state.winner = enemyRole;
            state.logs.push("💀 Раны оказались смертельными!");
        } else if (me.pos === enemy.pos) {
            state.status = "finished";
            state.winner = me.soul >= enemy.soul ? myRole : enemyRole;
            state.logs.push("⚔️ Побег привел к столкновению лоб в лоб!");
        }
    } else if (decision === "shadow_enter") {
        me.inShadowWorld = true;
        me.shadowDmgTaken = 0;
        state.logs.push("🌑 " + me.name + " шагнул в Мир Теней! Пространство исказилось (выход при получении 20 урона).");
    } else if (decision === "shadow_skip") {
        state.logs.push("🚶 " + me.name + " обошел разлом Мира Теней стороной.");
    }
}
