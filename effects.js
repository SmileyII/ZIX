let blindActive = false;
let fireInterval = null;
let pickpocketInterval = null;

// 1. СЛЕПОТА: Черная пелена, которую нужно стирать мышкой или пальцем
export function triggerBlindness(onClearCallback) {
    if (blindActive) return;
    const canvas = document.getElementById("blind-canvas");
    if (!canvas) return;

    blindActive = true;
    canvas.style.display = "block";
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#07060a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Подсказка в центре тьмы
    ctx.fillStyle = "#938ca3";
    ctx.font = "bold 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🌑 НЕУГАСАЕМАЯ ТЬМА! Протрите экран мышкой или пальцем...", canvas.width / 2, canvas.height / 2);

    ctx.globalCompositeOperation = "destination-out";
    let erasedStrokes = 0;

    function erase(x, y) {
        if (!blindActive) return;
        ctx.beginPath();
        ctx.arc(x, y, 48, 0, Math.PI * 2);
        ctx.fill();
        erasedStrokes++;

        // Когда игрок стер достаточно области — тьма рассеивается
        if (erasedStrokes > 45) {
            blindActive = false;
            canvas.style.display = "none";
            if (onClearCallback) onClearCallback();
        }
    }

    canvas.onmousemove = (e) => erase(e.clientX, e.clientY);
    canvas.ontouchmove = (e) => {
        if (e.touches && e.touches[0]) {
            erase(e.touches[0].clientX, e.touches[0].clientY);
        }
    };
}

// 2. ГОРЕНИЕ: Огонь расползается по экрану; нужно кликать по языкам пламени
export function triggerFire(onExtinguishCallback, onBurnPenaltyCallback) {
    const overlay = document.getElementById("fire-overlay");
    if (!overlay || overlay.style.display === "block") return;

    overlay.style.display = "block";
    overlay.innerHTML = "";
    let flamesCount = 0;

    function spawnFlame() {
        const flame = document.createElement("div");
        flame.className = "fire-flame";
        flame.innerText = "🔥";
        flame.style.left = Math.floor(10 + Math.random() * 80) + "vw";
        flame.style.top = Math.floor(15 + Math.random() * 70) + "vh";

        flame.onclick = () => {
            flame.remove();
            flamesCount--;
            if (flamesCount <= 0) {
                clearInterval(fireInterval);
                overlay.style.display = "none";
                if (onExtinguishCallback) onExtinguishCallback();
            }
        };

        overlay.appendChild(flame);
        flamesCount++;

        // Если накопилось 6 очагов — пламя обжигает инвентарь или Душу
        if (flamesCount >= 6) {
            clearInterval(fireInterval);
            overlay.style.display = "none";
            overlay.innerHTML = "";

            // Красная вспышка по краям экрана при сгорании
            document.body.classList.remove("burn-flash-effect");
            void document.body.offsetWidth;
            document.body.classList.add("burn-flash-effect");

            if (onBurnPenaltyCallback) onBurnPenaltyCallback();
        }
    }

    spawnFlame();
    spawnFlame();
    spawnFlame();

    fireInterval = setInterval(() => {
        if (overlay.style.display === "block") spawnFlame();
        else clearInterval(fireInterval);
    }, 2000);
}

// 3. УДАР ИЗ НОЖЕН: Срабатывает, если игрок прошел мимо дезориентированного врага
export function checkBackstab(prevPos, newPos, dir, enemy) {
    if (!enemy) return 0;
    const isEnemyVulnerable = enemy.skip || enemy.blinded;
    if (!isEnemyVulnerable) return 0;

    const passedEnemy = (dir === 1 && prevPos < enemy.pos && newPos > enemy.pos) ||
                        (dir === -1 && prevPos > enemy.pos && newPos < enemy.pos);

    if (passedEnemy) {
        let dmg = 3;
        if (enemy.inv && enemy.inv.includes("blood_harp")) dmg += 2;
        return dmg;
    }
    return 0;
}

// 4. МОШНА КАРМАННИКА: Фоновая кража фиалов каждые 3 секунды
export function syncPickpocketTimer(isStealing, onStealTick) {
    if (isStealing && !pickpocketInterval) {
        pickpocketInterval = setInterval(() => {
            if (onStealTick) onStealTick();
        }, 3000);
    } else if (!isStealing && pickpocketInterval) {
        clearInterval(pickpocketInterval);
        pickpocketInterval = null;
    }
}
