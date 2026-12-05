import { HEROES } from "./heroes.js";
import { REGIONS } from "./regions.js";
import { EVENTS } from "./events.js";
import { ITEMS } from "./items.js";
import { LORE_ENTRIES, STORY_CHAPTERS, ACHIEVEMENTS } from "./lore.js";

const ZIX_PHRASES = [
    "Выхода нет... Тропа всегда ведет обратно ко мне.",
    "Куда ты собрался, скиталец? Представление только началось.",
    "Дверь заперта снаружи. Бросай шар.",
    "Измерение Зикса не отпускает своих гостей..."
];

export function initMenu(profile, saveProfile, updateProfileUI) {
    const modal = document.getElementById("menu-modal");
    const titleEl = document.getElementById("menu-modal-title");
    const tabsEl = document.getElementById("menu-modal-tabs");
    const bodyEl = document.getElementById("menu-modal-body");

    document.getElementById("btn-close-menu-modal").onclick = () => {
        modal.style.display = "none";
    };

    // 1. Войти в измерение Зикса
    document.getElementById("btn-menu-play").onclick = () => {
        document.getElementById("main-menu-screen").classList.remove("active");
        document.getElementById("lobby-screen").classList.add("active");
    };

    document.getElementById("btn-back-menu").onclick = () => {
        document.getElementById("lobby-screen").classList.remove("active");
        document.getElementById("main-menu-screen").classList.add("active");
    };

    // 2. Кодекс Неверделла с вкладками, прогрессией и покупкой лора за фиалы
    document.getElementById("btn-menu-codex").onclick = () => {
        titleEl.innerText = "📖 Кодекс Неверделла";
        tabsEl.style.display = "flex";
        tabsEl.innerHTML = "";

        const tabs = [
            { id: "heroes", label: "🎭 Герои" },
            { id: "regions", label: "🌍 Регионы" },
            { id: "events", label: "⚡ События" },
            { id: "items", label: "🎒 Вещи" }
        ];

        tabs.forEach((t, idx) => {
            const btn = document.createElement("button");
            btn.className = "tab-btn" + (idx === 0 ? " active" : "");
            btn.innerText = t.label;
            btn.onclick = () => {
                tabsEl.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                renderCodexTab(t.id);
            };
            tabsEl.appendChild(btn);
        });

        renderCodexTab("heroes");
        modal.style.display = "flex";
    };

    function renderCodexTab(tabId) {
        bodyEl.innerHTML = "";
        if (!profile.unlockedLore) profile.unlockedLore = {};
        if (!profile.seenEvents) profile.seenEvents = {};
        if (!profile.playedHeroes) profile.playedHeroes = {};
        if (!profile.seenItems) profile.seenItems = {};

        let sourceObj = {};
        if (tabId === "heroes") sourceObj = HEROES;
        else if (tabId === "regions") sourceObj = REGIONS;
        else if (tabId === "events") sourceObj = EVENTS;
        else if (tabId === "items") sourceObj = ITEMS;

        Object.entries(sourceObj).forEach(([key, obj]) => {
            const card = document.createElement("div");
            card.className = "codex-card";

            let isDiscovered = false;
            if (tabId === "heroes") isDiscovered = Boolean(profile.playedHeroes[key]);
            else if (tabId === "regions") isDiscovered = Boolean(profile.seenRegions && profile.seenRegions[key]);
            else if (tabId === "events") isDiscovered = Boolean(profile.seenEvents[key]);
            else if (tabId === "items") isDiscovered = Boolean(profile.seenItems[key]);

            const h = document.createElement("div");
            h.style.fontWeight = "bold";
            h.style.color = isDiscovered ? "#d8b4fe" : "#6e6780";
            h.innerText = isDiscovered ? (obj.name || obj.icon + " Событие") : "🔒 Неизвестная запись (испытайте в бою)";
            card.appendChild(h);

            if (isDiscovered) {
                const desc = document.createElement("p");
                desc.style.marginTop = "4px";
                desc.style.color = "#cbd5e1";
                desc.innerText = obj.desc || obj.text || ("Цена: " + obj.buy + " фиалов");
                card.appendChild(desc);

                // Второе открытие — тайный лор за фиалы
                const loreData = LORE_ENTRIES[key];
                if (loreData) {
                    if (profile.unlockedLore[key]) {
                        const loreP = document.createElement("p");
                        loreP.style.marginTop = "6px";
                        loreP.style.padding = "6px";
                        loreP.style.background = "#23202e";
                        loreP.style.borderRadius = "6px";
                        loreP.style.color = "#fef08a";
                        loreP.innerText = "📜 Тайный лор: " + loreData.lore;
                        card.appendChild(loreP);
                    } else {
                        const unlockBtn = document.createElement("button");
                        unlockBtn.style.marginTop = "6px";
                        unlockBtn.style.padding = "5px 10px";
                        unlockBtn.style.fontSize = "0.78rem";
                        unlockBtn.innerText = "🔓 Открыть тайный лор (" + loreData.cost + "🏺)";
                        unlockBtn.disabled = profile.totalFials < loreData.cost;
                        unlockBtn.onclick = () => {
                            if (profile.totalFials >= loreData.cost) {
                                profile.totalFials -= loreData.cost;
                                profile.unlockedLore[key] = true;
                                saveProfile();
                                updateProfileUI();
                                renderCodexTab(tabId);
                            }
                        };
                        card.appendChild(unlockBtn);
                    }
                }
            }
            bodyEl.appendChild(card);
        });
    }

    // 3. Достижения
    document.getElementById("btn-menu-achievements").onclick = () => {
        titleEl.innerText = "🏆 Достижения";
        tabsEl.style.display = "none";
        bodyEl.innerHTML = "";
        if (!profile.claimedAch) profile.claimedAch = {};

        ACHIEVEMENTS.forEach(ach => {
            const done = ach.check(profile);
            const card = document.createElement("div");
            card.className = "codex-card";
            card.style.borderColor = done ? "#22c55e" : "#2e2a3b";
            card.innerHTML = "<strong>" + (done ? "✅ " : "🔒 ") + ach.title + "</strong><p style='margin-top:4px; color:#938ca3;'>" + ach.desc + "</p><p style='margin-top:4px; color:#facc15; font-size:0.78rem;'>Награда: " + ach.reward + "</p>";
            bodyEl.appendChild(card);
        });
        modal.style.display = "flex";
    };

    // 4. История измерения
    document.getElementById("btn-menu-story").onclick = () => {
        titleEl.innerText = "📜 История измерения Зикса";
        tabsEl.style.display = "none";
        bodyEl.innerHTML = "";

        STORY_CHAPTERS.forEach((ch, idx) => {
            const locked = idx === 1 && profile.games < 5;
            const card = document.createElement("div");
            card.className = "codex-card";
            card.innerHTML = "<strong style='color:#d8b4fe;'>" + ch.title + "</strong><p style='margin-top:6px; color:#cbd5e1;'>" + (locked ? "🔒 Сыграйте 5 матчей, чтобы открыть эту главу..." : ch.text) + "</p>";
            bodyEl.appendChild(card);
        });
        modal.style.display = "flex";
    };

    // 5. Настройки
    document.getElementById("btn-menu-settings").onclick = () => {
        titleEl.innerText = "⚙️ Настройки и профиль";
        tabsEl.style.display = "none";
        bodyEl.innerHTML = "";

        const nameLabel = document.createElement("p");
        nameLabel.innerText = "Имя скитальца:";
        nameLabel.style.marginBottom = "6px";

        const input = document.createElement("input");
        input.type = "text";
        input.value = profile.name;
        input.style.width = "100%";
        input.style.marginBottom = "12px";
        input.style.textTransform = "none";

        const soundLabel = document.createElement("label");
        soundLabel.style.display = "flex";
        soundLabel.style.alignItems = "center";
        soundLabel.style.gap = "8px";
        soundLabel.style.marginBottom = "16px";
        const soundCheck = document.createElement("input");
        soundCheck.type = "checkbox";
        soundCheck.checked = profile.soundEnabled !== false;
        soundCheck.style.flex = "none";
        soundLabel.appendChild(soundCheck);
        soundLabel.appendChild(document.createTextNode("🔊 Голос Зикса и звуковые эффекты"));

        const saveBtn = document.createElement("button");
        saveBtn.innerText = "💾 Сохранить настройки";
        saveBtn.style.width = "100%";
        saveBtn.onclick = () => {
            if (input.value.trim()) profile.name = input.value.trim().slice(0, 18);
            profile.soundEnabled = soundCheck.checked;
            saveProfile();
            updateProfileUI();
            modal.style.display = "none";
        };

        bodyEl.appendChild(nameLabel);
        bodyEl.appendChild(input);
        bodyEl.appendChild(soundLabel);
        bodyEl.appendChild(saveBtn);
        modal.style.display = "flex";
    };

    // 6. Неработающий выход с дрожью и голосом Зикса
    document.getElementById("btn-menu-exit").onclick = () => {
        const btn = document.getElementById("btn-menu-exit");
        const whisper = document.getElementById("zix-exit-whisper");
        const phrase = ZIX_PHRASES[Math.floor(Math.random() * ZIX_PHRASES.length)];

        btn.classList.remove("shake-anim");
        void btn.offsetWidth;
        btn.classList.add("shake-anim");
        whisper.innerText = "«" + phrase + "»";

        if (profile.soundEnabled !== false && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(phrase);
            utter.lang = "ru-RU";
            utter.pitch = 0.65;
            utter.rate = 0.9;
            window.speechSynthesis.speak(utter);
        }
    };
}
