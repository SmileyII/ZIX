export const EVENTS = {
    // Базовые и Штельд
    empty_waste: { text: "🏜️ Пустошь: ветер гонит песок. Спокойный шаг.", fials: 0, soul: 0, skip: false, color: "empty_waste" },
    statue: { text: "🗿 Статуя в песках: найден тайник! (+5 фиалов)", fials: 5, soul: 0, skip: false, color: "statue" },
    crystal_mine: { text: "💎 Жила кристаллов: россыпь осколков! (+10 фиалов)", fials: 10, soul: 0, skip: false, color: "statue" },
    kara_riosa: { text: "🏛️ Кара Риоса: молитва у руин укрепляет Душу. (+5 Души)", fials: 0, soul: 5, skip: false, color: "kara_riosa" },
    scorpenid: { text: "🦂 Ловушка Скорпенида! (-5 Души и пропуск хода)", fials: 0, soul: -5, skip: true, color: "scorpenid" },
    taraxacum_event: { text: "🌱 Заросли Тараксакума! Яростный выпад чудовища. (-15 Души)", fials: 0, soul: -15, skip: false, color: "taraxacum_event" },

    // Агна
    secret_paths: { text: "🐍 Тайные тропы Агны: вы скользите вдоль дорог, совершая +3 шага вперед!", fials: 0, soul: 0, skip: false, extraSteps: 3, color: "kara_riosa" },
    unquenchable_dark: { text: "🌑 Неугасаемая тьма! Сгусток мрака наносит удар (-5 Души) и накладывает слепоту!", fials: 0, soul: -5, skip: false, blind: true, color: "scorpenid" },

    // Санцелия
    glass_chime: { text: "🔔 Звон Глэссов: вы замираете, пережидая слежку. Пропуск следующего хода.", fials: 0, soul: 0, skip: true, color: "scorpenid" },
    crystal_road: { text: "✨ Хрустальные дороги: свободный и безопасный путь. (+1 фиал)", fials: 1, soul: 0, skip: false, color: "statue" },

    // Гранос (вторая фаза Санцелии)
    flower_field: { text: "🌸 Цветочное поле Граноса: среди лепестков вы находите редкий цветок Отразы!", fials: 0, soul: 0, skip: false, giveItem: "otraza", color: "kara_riosa" },
    plant_embrace_heal: { text: "🌿 Объятие растений: живительный сок омывает ваши раны. (+10 Души)", fials: 0, soul: 10, skip: false, color: "kara_riosa" },
    plant_embrace_trap: { text: "🕸️ Объятие растений: лианы опутывают ноги! Пропуск хода.", fials: 0, soul: 0, skip: true, color: "scorpenid" },
    plant_embrace_thorns: { text: "🥀 Объятие растений: шипы впиваются в кожу! (-3 к шагу на 2 хода)", fials: 0, soul: 0, skip: false, slowTurns: 2, color: "scorpenid" }
};
