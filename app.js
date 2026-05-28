/* ==========================================================================
   亀亀神社 (KameKame Shrine) - Mobile-First Interactive Logic
   Core Features: Swipe/Flick physics coin, Shake motion fortune, Gyro pond, Shop
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initLoader();
    AppState.load();
    initTabBar();
    initTurtleModal();
    initSensors();
    initVirtualPrayer();
    initOmikuji();
    initSacredPond();
    initShop();
});

/* --------------------------------------------------------------------------
   0. Web Audio API Synthesized Sound Effects
   -------------------------------------------------------------------------- */
const SoundEffects = {
    ctx: null,

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    },

    // 1. Coin Clink (お賽銭金属音)
    playCoinClink() {
        this.init();
        const now = this.ctx.currentTime;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(4500, now);
        osc1.frequency.exponentialRampToValueAtTime(1500, now + 0.15);

        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(5800, now);
        osc2.frequency.exponentialRampToValueAtTime(2000, now + 0.1);

        gainNode.gain.setValueAtTime(0.12, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.35);
        osc2.stop(now + 0.35);
    },

    // 2. Bell Ring (鈴を鳴らす音)
    playBellRing() {
        this.init();
        const now = this.ctx.currentTime;
        const duration = 1.0;
        
        for (let i = 0; i < 4; i++) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            const baseFreq = [330, 480, 880, 1150][i];
            osc.frequency.setValueAtTime(baseFreq, now);
            osc.frequency.linearRampToValueAtTime(baseFreq + Math.random() * 20 - 10, now + duration);
            
            gain.gain.setValueAtTime(0.0, now);
            gain.gain.linearRampToValueAtTime(0.06, now + 0.05);
            for (let t = 0.05; t < duration; t += 0.08) {
                gain.gain.linearRampToValueAtTime(0.04 + Math.sin(t * 60) * 0.02, now + t);
            }
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + duration);
        }
    },

    // 3. Hand Clap (柏手)
    playClap() {
        this.init();
        const now = this.ctx.currentTime;
        const duration = 0.12;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 2.5;
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.25, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
        
        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + duration);
    },

    // 4. Shaking Box (おみくじ箱の音)
    playShakeBox() {
        this.init();
        const now = this.ctx.currentTime;
        const duration = 0.22;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 3500;
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.05, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration);
        
        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        noise.start(now);
        noise.stop(now + duration);
    },

    // 5. Coin Collect (コイン回収 - ピロリン！)
    playCoinCollect() {
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(783.99, now + 0.08);
        osc.frequency.setValueAtTime(1046.50, now + 0.16);

        gainNode.gain.setValueAtTime(0.0, now);
        gainNode.gain.linearRampToValueAtTime(0.08, now + 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        osc.start(now);
        osc.stop(now + 0.4);
    },

    // 6. Turtle voice (きゅ～♪)
    playTurtleVoice() {
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(1100, now + 0.12);
        osc.frequency.exponentialRampToValueAtTime(800, now + 0.25);

        gainNode.gain.setValueAtTime(0.0, now);
        gainNode.gain.linearRampToValueAtTime(0.07, now + 0.05);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        osc.start(now);
        osc.stop(now + 0.35);
    },

    // 7. Pop in/out (ピョコッ)
    playPop() {
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(450, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.1);

        gainNode.gain.setValueAtTime(0.1, now);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        osc.start(now);
        osc.stop(now + 0.15);
    },

    // 8. Sacred Fanfare (黄金玄武出現)
    playFanfare() {
        this.init();
        const now = this.ctx.currentTime;
        const chord = [261.63, 329.63, 392.00, 523.25];
        chord.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now);
            osc.frequency.linearRampToValueAtTime(freq * 1.5, now + 0.8);
            
            gain.gain.setValueAtTime(0.0, now);
            gain.gain.linearRampToValueAtTime(0.04, now + 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            
            osc.start(now);
            osc.stop(now + 1.3);
        });
    }
};

/* --------------------------------------------------------------------------
   1. Application State / Persistence
   -------------------------------------------------------------------------- */
const AppState = {
    coins: 30,
    prayCount: 0,
    omikujiCount: 0,
    witnessedGoldGenbu: false,
    title: "新参の亀友",
    
    // Dressing / Accessories shop states
    ownedAccessories: ['hat'], // Started with basic hat bought/given
    equippedAccessory: 'hat', // Current outfit

    load() {
        const storedCoins = localStorage.getItem('kamekame_coins');
        const storedPray = localStorage.getItem('kamekame_pray_count');
        const storedOmikuji = localStorage.getItem('kamekame_omikuji_count');
        const storedWitness = localStorage.getItem('kamekame_witness');
        const storedOwnedAcc = localStorage.getItem('kamekame_owned_acc');
        const storedEquipAcc = localStorage.getItem('kamekame_equipped_acc');
        
        if (storedCoins !== null) this.coins = parseInt(storedCoins);
        if (storedPray !== null) this.prayCount = parseInt(storedPray);
        if (storedOmikuji !== null) this.omikujiCount = parseInt(storedOmikuji);
        if (storedWitness !== null) this.witnessedGoldGenbu = storedWitness === 'true';
        if (storedOwnedAcc !== null) this.ownedAccessories = JSON.parse(storedOwnedAcc);
        if (storedEquipAcc !== null) this.equippedAccessory = storedEquipAcc === 'none' ? null : storedEquipAcc;

        this.updateWalletUI();
        this.evaluateTitle();
    },

    save() {
        localStorage.setItem('kamekame_coins', this.coins);
        localStorage.setItem('kamekame_pray_count', this.prayCount);
        localStorage.setItem('kamekame_omikuji_count', this.omikujiCount);
        localStorage.setItem('kamekame_witness', this.witnessedGoldGenbu);
        localStorage.setItem('kamekame_owned_acc', JSON.stringify(this.ownedAccessories));
        localStorage.setItem('kamekame_equipped_acc', this.equippedAccessory ? this.equippedAccessory : 'none');
    },

    addCoins(amount) {
        this.coins += amount;
        this.save();
        this.updateWalletUI();
        this.evaluateTitle();
    },

    spendCoins(amount) {
        if (this.coins >= amount) {
            this.coins -= amount;
            this.save();
            this.updateWalletUI();
            return true;
        }
        return false;
    },

    incrementPray() {
        this.prayCount++;
        this.save();
        this.evaluateTitle();
    },

    incrementOmikuji() {
        this.omikujiCount++;
        this.save();
        this.evaluateTitle();
    },

    setWitnessedGoldGenbu() {
        this.witnessedGoldGenbu = true;
        this.save();
        this.evaluateTitle();
    },

    updateWalletUI() {
        const coinText = document.getElementById('player-coins');
        if (coinText) {
            coinText.textContent = this.coins;
        }
    },

    evaluateTitle() {
        let newTitle = "新参の亀友";

        if (this.witnessedGoldGenbu) {
            newTitle = "伝説の目撃者";
        } else if (this.coins >= 300) {
            newTitle = "銭亀長者";
        } else if (this.prayCount >= 10) {
            newTitle = "神池の神主";
        } else if (this.prayCount >= 5) {
            newTitle = "熱心な亀友";
        } else if (this.omikujiCount >= 3) {
            newTitle = "運を紡ぐ亀";
        } else if (this.prayCount >= 1) {
            newTitle = "駆け出し亀友";
        }

        this.title = newTitle;
        const titleBadge = document.getElementById('player-title');
        if (titleBadge) {
            titleBadge.textContent = this.title;
        }
    }
};

/* --------------------------------------------------------------------------
   2. Haptic Vibration Helper (Protects against non-supporting browsers)
   -------------------------------------------------------------------------- */
const Haptics = {
    vibrate(pattern) {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
            try {
                navigator.vibrate(pattern);
            } catch (e) {
                // Secure contexts or user gesture requirements might block this
            }
        }
    }
};

/* --------------------------------------------------------------------------
   3. Motion & Gyro Sensors API Permissions & Triggers
   -------------------------------------------------------------------------- */
const Sensors = {
    motionAllowed: false,
    tiltX: 0, // Maps to gamma (left/right)
    tiltY: 0, // Maps to beta (front/back)
    
    // Shake motion detection parameters
    shakeThreshold: 13,
    lastX: null,
    lastY: null,
    lastZ: null,
    onShakeCallback: null,

    init(onShake) {
        this.onShakeCallback = onShake;
        
        // Setup orientation listener immediately if already permitted
        if (window.DeviceOrientationEvent) {
            window.addEventListener('deviceorientation', (e) => this.handleOrientation(e));
        }

        if (window.DeviceMotionEvent) {
            window.addEventListener('devicemotion', (e) => this.handleMotion(e));
        }
    },

    handleOrientation(e) {
        if (e.gamma !== null && e.beta !== null) {
            // Smooth values and constrain
            const targetX = Math.max(-30, Math.min(30, e.gamma));
            const targetY = Math.max(-30, Math.min(30, e.beta - 45)); // Offset normal 45deg viewing angle
            
            // Linear interpolation for smooth lag
            this.tiltX = this.tiltX * 0.8 + targetX * 0.2;
            this.tiltY = this.tiltY * 0.8 + targetY * 0.2;

            // Push values to CSS Variables for background skew
            const pond = document.getElementById('pond-interactive-area');
            if (pond) {
                pond.style.setProperty('--tilt-x', `${this.tiltX * 0.8}px`);
                pond.style.setProperty('--tilt-y', `${this.tiltY * 0.8}px`);
            }
        }
    },

    handleMotion(e) {
        const acc = e.accelerationIncludingGravity || e.acceleration;
        if (!acc || acc.x === null) return;

        if (this.lastX !== null) {
            const deltaX = Math.abs(acc.x - this.lastX);
            const deltaY = Math.abs(acc.y - this.lastY);
            const deltaZ = Math.abs(acc.z - this.lastZ);

            const totalChange = deltaX + deltaY + deltaZ;
            
            if (totalChange > this.shakeThreshold) {
                if (this.onShakeCallback) this.onShakeCallback();
            }
        }

        this.lastX = acc.x;
        this.lastY = acc.y;
        this.lastZ = acc.z;
    },

    requestPermissions(successCallback) {
        const checkRequest = async () => {
            // iOS 13+ requires requestPermission API
            if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
                try {
                    const motionPerm = await DeviceMotionEvent.requestPermission();
                    const orientPerm = await DeviceOrientationEvent.requestPermission();
                    
                    if (motionPerm === 'granted' && orientPerm === 'granted') {
                        this.motionAllowed = true;
                        if (successCallback) successCallback(true);
                    } else {
                        if (successCallback) successCallback(false);
                    }
                } catch (err) {
                    console.error("Sensor request blocked:", err);
                    if (successCallback) successCallback(false);
                }
            } else {
                // Non iOS 13 or Android (Permission is granted implicitly by hardware availability)
                this.motionAllowed = true;
                if (successCallback) successCallback(true);
            }
        };
        checkRequest();
    }
};

function initSensors() {
    const btnRequest = document.getElementById('btn-sensor-request');
    const modalPerm = document.getElementById('sensor-permission-modal');
    const btnPermitTrigger = document.getElementById('btn-sensor-permit-trigger');
    const btnPermitCancel = document.getElementById('btn-sensor-permit-cancel');

    // Callback when shake is detected in Omikuji
    const handleOmikujiShake = () => {
        const triggerBox = document.getElementById('omikuji-box-trigger');
        if (triggerBox && triggerBox.style.display !== 'none') {
            // Dispatches tap event directly to run shake routine
            triggerBox.dispatchEvent(new Event('click'));
        }
    };

    Sensors.init(handleOmikujiShake);

    // Click permission triggers
    const triggerFlow = (e) => {
        e.stopPropagation();
        SoundEffects.init();
        modalPerm.style.display = 'flex';
    };

    if (btnRequest) btnRequest.addEventListener('click', triggerFlow);

    if (btnPermitTrigger) {
        btnPermitTrigger.addEventListener('click', () => {
            Sensors.requestPermissions((allowed) => {
                modalPerm.style.display = 'none';
                if (allowed) {
                    if (btnRequest) {
                        btnRequest.classList.add('enabled');
                        btnRequest.innerHTML = '🔌 接続済';
                    }
                    Haptics.vibrate([100, 50, 100]); // Friendly buzz
                } else {
                    alert("センサーの許可が得られませんでした。タップでの操作を引き続きご利用ください。");
                }
            });
        });
    }

    if (btnPermitCancel) {
        btnPermitCancel.addEventListener('click', () => {
            modalPerm.style.display = 'none';
        });
    }
}

/* --------------------------------------------------------------------------
   4. Loader Animation
   -------------------------------------------------------------------------- */
function initLoader() {
    const loader = document.getElementById('loader');
    if (loader) {
        window.addEventListener('load', () => {
            setTimeout(() => {
                loader.classList.add('fade-out');
            }, 1000);
        });
    }
}

/* --------------------------------------------------------------------------
   5. Bottom Tab SPA Router
   -------------------------------------------------------------------------- */
function initTabBar() {
    const tabs = document.querySelectorAll('.bottom-tab-bar .tab-item');
    const slider = document.getElementById('views-slider');

    tabs.forEach((tab, index) => {
        tab.addEventListener('click', () => {
            SoundEffects.init();
            SoundEffects.playShakeBox();

            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const percent = -20 * index;
            slider.style.transform = `translateX(${percent}%)`;
        });
    });
}

/* --------------------------------------------------------------------------
   6. Turtle Dictionary Modal
   -------------------------------------------------------------------------- */
function initTurtleModal() {
    const items = document.querySelectorAll('.kikko-item');
    const modal = document.getElementById('turtle-modal');
    const closeBtn = document.getElementById('modal-close-btn');

    if (modal && closeBtn) {
        items.forEach(item => {
            item.addEventListener('click', () => {
                const key = item.getAttribute('data-turtle');
                const data = turtleData[key];
                if (data) {
                    document.getElementById('modal-turtle-benefit').textContent = data.benefit;
                    document.getElementById('modal-turtle-name').textContent = data.name;
                    document.getElementById('modal-turtle-species').textContent = data.species;
                    document.getElementById('modal-turtle-personality').textContent = data.personality;
                    document.getElementById('modal-turtle-likes').textContent = data.likes;
                    document.getElementById('modal-turtle-desc').textContent = data.desc;
                    
                    modal.classList.add('active');
                    Haptics.vibrate(20);
                    SoundEffects.playPop();
                }
            });
        });

        closeBtn.addEventListener('click', () => {
            modal.classList.remove('active');
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    }
}

/* --------------------------------------------------------------------------
   7. Virtual Prayer System (Swipe / Flick Offertory physics)
   -------------------------------------------------------------------------- */
function initVirtualPrayer() {
    const coinSelectorBtns = document.querySelectorAll('#saisen-coin-selector .coin-btn');
    const saisenBox = document.getElementById('saisen-box');
    const instruction = document.getElementById('prayer-instruction-text');
    const rope = document.getElementById('suzu-rope');
    const interactiveAltarBoard = document.getElementById('altar-interactive-board');
    
    const btnRingBell = document.getElementById('btn-ring-bell');
    const btnPray = document.getElementById('btn-pray-bow');
    const btnReset = document.getElementById('btn-reset-prayer');

    let selectedCoinType = 'gold'; // default
    let selectedCoinVal = 5;

    let thrownCoinsCount = 0;
    const requiredCoins = 3;

    // Handle coin selection
    coinSelectorBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            SoundEffects.init();
            SoundEffects.playPop();
            Haptics.vibrate(15);
            
            coinSelectorBtns.forEach(b => b.classList.remove('active-select'));
            btn.classList.add('active-select');
            
            selectedCoinType = btn.getAttribute('data-type');
            selectedCoinVal = parseInt(btn.getAttribute('data-value'));
        });
    });

    // Flick Gesture State Tracker
    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;
    let isDragging = false;
    let dummyCoin = null;

    // Helper to get coordinates correctly for touch & mouse
    const getCoordinates = (e) => {
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const rect = interactiveAltarBoard.getBoundingClientRect();
        return {
            x: clientX - rect.left,
            y: clientY - rect.top
        };
    };

    const handleDragStart = (e) => {
        if (thrownCoinsCount >= requiredCoins) return;
        SoundEffects.init();
        
        isDragging = true;
        const coords = getCoordinates(e);
        touchStartX = coords.x;
        touchStartY = coords.y;
        touchStartTime = Date.now();

        // Create temporary visible coin under finger
        const activeBtn = document.querySelector(`#saisen-coin-selector .coin-btn.active-select`);
        if (!activeBtn) return;
        
        dummyCoin = document.createElement('div');
        dummyCoin.className = 'thrown-coin-particle';
        dummyCoin.style.position = 'absolute';
        dummyCoin.innerHTML = activeBtn.querySelector('svg').outerHTML;
        dummyCoin.style.left = `${touchStartX - 16}px`;
        dummyCoin.style.top = `${touchStartY - 16}px`;
        interactiveAltarBoard.appendChild(dummyCoin);
    };

    const handleDragMove = (e) => {
        if (!isDragging || !dummyCoin) return;
        // Keep coin centered under drag finger
        const coords = getCoordinates(e);
        dummyCoin.style.left = `${coords.x - 16}px`;
        dummyCoin.style.top = `${coords.y - 16}px`;
    };

    const handleDragEnd = (e) => {
        if (!isDragging || !dummyCoin) return;
        isDragging = false;
        
        const coords = e.changedTouches ? 
            {
                x: e.changedTouches[0].clientX - interactiveAltarBoard.getBoundingClientRect().left,
                y: e.changedTouches[0].clientY - interactiveAltarBoard.getBoundingClientRect().top
            } : getCoordinates(e);

        const deltaX = coords.x - touchStartX;
        const deltaY = coords.y - touchStartY;
        const deltaTime = Date.now() - touchStartTime;

        // Verify if it is an upward flick
        if (deltaY < -40 && deltaTime < 350) {
            // Valid Flick! Throw coin.
            // Spend coins
            if (AppState.coins < selectedCoinVal) {
                alert("お恵みコインが足りません！");
                dummyCoin.remove();
                dummyCoin = null;
                return;
            }

            AppState.spendCoins(selectedCoinVal);
            thrownCoinsCount++;

            // Trigger physical physics arc trajectory
            const chestRect = saisenBox.getBoundingClientRect();
            const altarRect = interactiveAltarBoard.getBoundingClientRect();
            
            // Dest coordinates
            const targetX = (altarRect.width / 2) - 16 + (Math.random() * 40 - 20);
            const targetY = (chestRect.top - altarRect.top) + (chestRect.height / 2) - 16;
            
            dummyCoin.classList.add('thrown-coin-particle'); // ensures transitions are disabled during manual drag
            dummyCoin.style.transition = 'all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
            dummyCoin.style.setProperty('--tx', `${targetX}px`);
            dummyCoin.style.setProperty('--ty', `${targetY}px`);

            // Apply style animations
            const currentX = parseFloat(dummyCoin.style.left);
            const currentY = parseFloat(dummyCoin.style.top);
            
            dummyCoin.style.transform = `scale(0.5) translate(${targetX - currentX}px, ${targetY - currentY}px) rotate(360deg)`;
            dummyCoin.style.opacity = '0';

            const localCoin = dummyCoin;
            dummyCoin = null;

            setTimeout(() => {
                localCoin.remove();
                // Splash feedback
                saisenBox.classList.add('highlight');
                SoundEffects.playCoinClink();
                Haptics.vibrate(25);
                setTimeout(() => saisenBox.classList.remove('highlight'), 300);

                if (thrownCoinsCount === requiredCoins) {
                    instruction.textContent = "お賽銭が揃いました！本坪鈴（鈴の紐）をタップして揺らしましょう。";
                    btnRingBell.disabled = false;
                } else {
                    instruction.textContent = `お賽銭フリック完了（${thrownCoinsCount}/${requiredCoins}）`;
                }
            }, 600);

        } else {
            // Invalid flick, snap coin back and delete
            dummyCoin.remove();
            dummyCoin = null;
        }
    };

    // Altar Touch Listeners
    interactiveAltarBoard.addEventListener('touchstart', handleDragStart);
    interactiveAltarBoard.addEventListener('touchmove', handleDragMove);
    interactiveAltarBoard.addEventListener('touchend', handleDragEnd);

    // Mouse Fallbacks for testing
    interactiveAltarBoard.addEventListener('mousedown', handleDragStart);
    window.addEventListener('mousemove', handleDragMove);
    window.addEventListener('mouseup', (e) => { if (isDragging) handleDragEnd(e); });

    // Bell ring trigger
    function ringBell() {
        if (btnRingBell.disabled) return;
        btnRingBell.disabled = true;

        rope.classList.add('ringing');
        SoundEffects.playBellRing();
        Haptics.vibrate([100, 50, 100]); // Rhythmic bell vibration

        instruction.textContent = "鈴の音が神様へ響きました。拝礼ボタンを押し、二礼二拍手一礼を行いましょう。";

        setTimeout(() => {
            rope.classList.remove('ringing');
            btnPray.disabled = false;
        }, 2200);
    }

    rope.addEventListener('click', ringBell);
    btnRingBell.addEventListener('click', ringBell);

    // Prayer Bows & Claps
    btnPray.addEventListener('click', () => {
        if (btnPray.disabled) return;
        btnPray.disabled = true;

        instruction.innerHTML = "<span style='color: var(--color-accent)'>【二礼】</span> 深く頭を下げます（1回目）";
        document.body.style.transform = 'translateY(12px)';
        Haptics.vibrate(40);

        setTimeout(() => {
            document.body.style.transform = 'none';
            setTimeout(() => {
                instruction.innerHTML = "<span style='color: var(--color-accent)'>【二礼】</span> 深く頭を下げます（2回目）";
                document.body.style.transform = 'translateY(12px)';
                Haptics.vibrate(40);
                
                setTimeout(() => {
                    document.body.style.transform = 'none';
                    setTimeout(() => {
                        instruction.innerHTML = "<span style='color: var(--color-accent)'>【二拍手】</span> パンッ（拍手 1回目）";
                        SoundEffects.playClap();
                        Haptics.vibrate(30);
                        
                        setTimeout(() => {
                            instruction.innerHTML = "<span style='color: var(--color-accent)'>【二拍手】</span> パンッ（拍手 2回目）";
                            SoundEffects.playClap();
                            Haptics.vibrate(30);
                            
                            setTimeout(() => {
                                instruction.innerHTML = "胸の前で手を合わせ、静かにお祈りください...";
                                
                                setTimeout(() => {
                                    instruction.innerHTML = "<span style='color: var(--color-accent)'>【一礼】</span> 最後に深く一礼します";
                                    document.body.style.transform = 'translateY(12px)';
                                    Haptics.vibrate(50);
                                    
                                    setTimeout(() => {
                                        document.body.style.transform = 'none';
                                        
                                        // Done
                                        SoundEffects.playBlessing();
                                        instruction.innerHTML = "<span style='color: #4caf50; font-weight: bold;'>【満願成就】</span> 神霊の加護を受けました。おみくじを引きましょう。";
                                        
                                        AppState.incrementPray();
                                        createScreenSparkles();
                                    }, 1200);
                                }, 3500);
                            }, 1000);
                        }, 600);
                    }, 1000);
                }, 800);
            }, 600);
        }, 800);
    });

    btnReset.addEventListener('click', () => {
        thrownCoinsCount = 0;
        btnRingBell.disabled = true;
        btnPray.disabled = true;
        instruction.textContent = "コインを選択し、お賽銭箱に向かって指で上にフリック（シュッと投げる）してください！";
        document.body.style.transform = 'none';
    });
}

/* --------------------------------------------------------------------------
   8. Omikuji shaking with Accelerator sensor & Haptic vibrations
   -------------------------------------------------------------------------- */
function initOmikuji() {
    const triggerBox = document.getElementById('omikuji-box-trigger');
    const progressText = document.getElementById('shake-progress-text');
    const resultBox = document.getElementById('omikuji-result-box');
    const btnRetry = document.getElementById('btn-retry-omikuji');
    const btnWall = document.getElementById('btn-generate-wallpaper');
    const wallModal = document.getElementById('wallpaper-modal');
    const wallClose = document.getElementById('wallpaper-close-btn');

    let shakeSessionCount = 0;
    const requiredShakes = 12;
    let isShakingSession = false;

    if (!triggerBox) return;

    // Trigger routine
    const startShakingRoutine = () => {
        if (isShakingSession) return;
        isShakingSession = true;
        
        triggerBox.classList.add('shake-anim');
        
        // Custom shake ticks if triggered via TAP (Simulating sensor counts)
        let tIndex = 0;
        const autoShaker = setInterval(() => {
            SoundEffects.playShakeBox();
            Haptics.vibrate(35);
            tIndex++;
            progressText.textContent = `シャカシャカ (${tIndex}/${requiredShakes})`;
            
            if (tIndex >= requiredShakes) {
                clearInterval(autoShaker);
                dispenseFortuneResult();
            }
        }, 220);
    };

    // Shared dispenser
    function dispenseFortuneResult() {
        triggerBox.classList.remove('shake-anim');
        triggerBox.style.display = 'none';
        progressText.textContent = "振ってね！";
        isShakingSession = false;
        shakeSessionCount = 0;

        currentResult = omikujiResults[Math.floor(Math.random() * omikujiResults.length)];
        
        document.getElementById('result-rank').textContent = currentResult.rank;
        document.getElementById('result-turtle-name').textContent = `今日の開運亀: ${currentResult.turtle}`;
        document.getElementById('result-negai').textContent = currentResult.negai;
        document.getElementById('result-kenko').textContent = currentResult.kenko;
        document.getElementById('result-machibito').textContent = currentResult.machibito;
        document.getElementById('result-advice').textContent = currentResult.advice;

        const rankEl = document.getElementById('result-rank');
        if (currentResult.rank === "超大吉") {
            rankEl.style.color = '#d4af37';
            rankEl.style.textShadow = '0 0 8px rgba(212, 175, 55, 0.5)';
        } else {
            rankEl.style.color = '#e63946';
            rankEl.style.textShadow = 'none';
        }

        resultBox.style.display = 'block';
        SoundEffects.playBlessing();
        Haptics.vibrate([150, 50, 150]); // Dual strong vibration
        AppState.incrementOmikuji();
    }

    // Motion Sensor Shake listener callback registration
    const handleSensorShakeTick = () => {
        if (resultBox.style.display === 'block') return; // already dispenced
        
        if (!isShakingSession) {
            isShakingSession = true;
            triggerBox.classList.add('shake-anim');
        }

        shakeSessionCount++;
        SoundEffects.playShakeBox();
        Haptics.vibrate(30);
        progressText.textContent = `シャカシャカ (${shakeSessionCount}/${requiredShakes})`;

        if (shakeSessionCount >= requiredShakes) {
            dispenseFortuneResult();
        }
    };

    // Map to Sensors
    Sensors.onShakeCallback = handleSensorShakeTick;

    // Trigger on Tap (Fallback/Default)
    triggerBox.addEventListener('click', startShakingRoutine);

    btnRetry.addEventListener('click', () => {
        resultBox.style.display = 'none';
        triggerBox.style.display = 'flex';
        currentResult = null;
    });

    // Wallpaper Canvas Image Generation
    btnWall.addEventListener('click', () => {
        if (!currentResult) return;

        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1920;
        const ctx = canvas.getContext('2d');

        // Background paper color
        ctx.fillStyle = '#fffdf3';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Frames
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 20;
        ctx.strokeRect(40, 40, canvas.width - 80, canvas.height - 80);

        ctx.strokeStyle = '#1b4332';
        ctx.lineWidth = 4;
        ctx.strokeRect(60, 60, canvas.width - 120, canvas.height - 120);

        // Kikko Pattern Watermark
        ctx.strokeStyle = 'rgba(212, 175, 55, 0.13)';
        ctx.lineWidth = 2;
        const drawKikkoPattern = (size) => {
            const h = size * Math.sqrt(3);
            for (let y = -h; y < canvas.height + h; y += h) {
                for (let x = -size; x < canvas.width + size * 3; x += size * 3) {
                    ctx.beginPath();
                    for (let i = 0; i < 6; i++) {
                        const angle = (Math.PI / 3) * i;
                        const px = x + size * Math.cos(angle);
                        const py = y + size * Math.sin(angle);
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.closePath();
                    ctx.stroke();
                }
                for (let x = -size * 2.5; x < canvas.width + size * 3; x += size * 3) {
                    ctx.beginPath();
                    for (let i = 0; i < 6; i++) {
                        const angle = (Math.PI / 3) * i;
                        const px = x + size * Math.cos(angle);
                        const py = y + h / 2 + size * Math.sin(angle);
                        if (i === 0) ctx.moveTo(px, py);
                        else ctx.lineTo(px, py);
                    }
                    ctx.closePath();
                    ctx.stroke();
                }
            }
        };
        drawKikkoPattern(75);

        // Seal Red Ink stamp
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.fillStyle = 'rgba(230, 57, 70, 0.82)';
        const sealSize = 360;
        ctx.strokeStyle = 'rgba(230, 57, 70, 0.88)';
        ctx.lineWidth = 14;
        ctx.strokeRect(-sealSize/2, -sealSize/2, sealSize, sealSize);
        ctx.fillRect(-sealSize/2 + 20, -sealSize/2 + 20, sealSize - 40, sealSize - 40);

        ctx.fillStyle = '#fffdf3';
        ctx.font = 'bold 85px "Noto Serif JP", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('亀亀神社', 0, -80);
        ctx.fillText('守護神印', 0, 80);
        ctx.restore();

        // Headers
        ctx.fillStyle = '#1b4332';
        ctx.textAlign = 'center';
        ctx.font = 'bold 50px "Noto Serif JP", serif';
        ctx.fillText('亀 亀 神 社   開 運 御 守', canvas.width / 2, 220);

        // Turtle Icon emoji
        ctx.font = '80px sans-serif';
        ctx.fillText('🐢', canvas.width / 2, 330);

        // Rank
        ctx.fillStyle = '#e63946';
        ctx.font = '900 160px "Noto Serif JP", serif';
        ctx.fillText(currentResult.rank, canvas.width / 2, 530);

        if (currentResult.rank === "超大吉") {
            ctx.fillStyle = '#d4af37';
            ctx.fillText(currentResult.rank, canvas.width / 2 - 5, 525);
        }

        // Details
        ctx.fillStyle = '#1b4332';
        ctx.font = 'bold 45px "Noto Serif JP", serif';
        ctx.fillText(`開運亀： ${currentResult.turtle}`, canvas.width / 2, 690);

        // Details box
        ctx.fillStyle = 'rgba(244, 241, 222, 0.9)';
        ctx.strokeStyle = '#5a4b3d';
        ctx.lineWidth = 4;
        const boxW = 880;
        const boxH = 750;
        const boxX = (canvas.width - boxW) / 2;
        const boxY = 820;
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeRect(boxX, boxY, boxW, boxH);

        // Text details
        ctx.fillStyle = '#5a4b3d';
        ctx.font = 'bold 36px "Zen Kaku Gothic New", sans-serif';
        ctx.textAlign = 'left';
        
        const textYStart = 900;
        const lineSpacing = 100;

        ctx.fillText(`【 願 望 】  ${currentResult.negai}`, boxX + 60, textYStart);
        ctx.fillText(`【 健 康 】  ${currentResult.kenko}`, boxX + 60, textYStart + lineSpacing);
        ctx.fillText(`【 待 人 】  ${currentResult.machibito}`, boxX + 60, textYStart + lineSpacing * 2);

        // Separator
        ctx.strokeStyle = 'rgba(90, 75, 61, 0.3)';
        ctx.beginPath();
        ctx.moveTo(boxX + 40, textYStart + lineSpacing * 2.8);
        ctx.lineTo(boxX + boxW - 40, textYStart + lineSpacing * 2.8);
        ctx.stroke();

        // Divine oracle
        ctx.fillStyle = '#1b4332';
        ctx.font = 'bold 38px "Noto Serif JP", serif';
        ctx.fillText('【 亀甲の啓示 】', boxX + 60, textYStart + lineSpacing * 3.4);
        
        ctx.fillStyle = '#2b2d42';
        ctx.font = '32px "Zen Kaku Gothic New", sans-serif';
        const wrapText = (text, x, y, maxWidth, lineHeight) => {
            const words = text.split('');
            let line = '';
            let currentY = y;
            for (let n = 0; n < words.length; n++) {
                let testLine = line + words[n];
                if (ctx.measureText(testLine).width > maxWidth && n > 0) {
                    ctx.fillText(line, x, currentY);
                    line = words[n];
                    currentY += lineHeight;
                } else {
                    line = testLine;
                }
            }
            ctx.fillText(line, x, currentY);
        };
        wrapText(currentResult.advice, boxX + 60, textYStart + lineSpacing * 4.1, boxW - 120, 50);

        ctx.fillStyle = 'rgba(27, 67, 50, 0.4)';
        ctx.font = '28px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('© 亀亀神社 守護御守壁紙', canvas.width / 2, 1750);

        const dataURL = canvas.toDataURL('image/png');
        document.getElementById('wallpaper-img-preview').src = dataURL;
        
        const downloadLink = document.getElementById('btn-download-wallpaper');
        downloadLink.href = dataURL;

        wallModal.classList.add('active');
        SoundEffects.playPop();
    });

    wallClose.addEventListener('click', () => {
        wallModal.classList.remove('active');
    });
}

/* --------------------------------------------------------------------------
   9. Dressing / Decoration Shop System
   -------------------------------------------------------------------------- */
const shopData = {
    hat: { name: "お祭りハチマキ", icon: "🏮", price: 10, class: "acc-hat" },
    mikan: { name: "のっかりミカン", icon: "🍊", price: 30, class: "acc-mikan" },
    torii: { name: "ちっちゃな鳥居", icon: "⛩️", price: 50, class: "acc-torii" },
    crown: { name: "黄金の王冠", icon: "👑", price: 100, class: "acc-crown" }
};

function initShop() {
    const shopModal = document.getElementById('shop-modal');
    const openBtn = document.getElementById('btn-open-shop');
    const closeBtn = document.getElementById('shop-close-btn');

    if (!shopModal) return;

    openBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        SoundEffects.playPop();
        shopModal.classList.add('active');
        updateShopButtons();
    });

    closeBtn.addEventListener('click', () => {
        shopModal.classList.remove('active');
    });

    // Wire up shop item buttons
    Object.keys(shopData).forEach(key => {
        const btn = document.getElementById(`btn-shop-${key}`);
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                SoundEffects.init();
                
                const item = shopData[key];
                
                // Check if owned
                if (AppState.ownedAccessories.includes(key)) {
                    // Equip / Unequip toggle
                    if (AppState.equippedAccessory === key) {
                        AppState.equippedAccessory = null; // Unequip
                        Haptics.vibrate(15);
                        SoundEffects.playPop();
                    } else {
                        AppState.equippedAccessory = key; // Equip
                        Haptics.vibrate([15, 30]);
                        SoundEffects.playTurtleVoice();
                    }
                    AppState.save();
                    updateShopButtons();
                    updatePondTurtlesAccessory();
                } else {
                    // Purchase routine
                    if (AppState.spendCoins(item.price)) {
                        AppState.ownedAccessories.push(key);
                        AppState.equippedAccessory = key; // Auto equip
                        AppState.save();
                        
                        SoundEffects.playCoinCollect();
                        Haptics.vibrate([80, 40, 80]);
                        updateShopButtons();
                        updatePondTurtlesAccessory();
                    } else {
                        alert("お恵みコインが足りません！");
                    }
                }
            });
        }
    });

    function updateShopButtons() {
        Object.keys(shopData).forEach(key => {
            const btn = document.getElementById(`btn-shop-${key}`);
            const itemEl = document.querySelector(`.shop-item[data-acc="${key}"]`);
            if (!btn) return;

            const isOwned = AppState.ownedAccessories.includes(key);
            const isEquipped = AppState.equippedAccessory === key;

            if (itemEl) {
                if (isEquipped) itemEl.classList.add('equipped');
                else itemEl.classList.remove('equipped');
            }

            if (isEquipped) {
                btn.textContent = "装備中";
                btn.className = "btn-shop-action btn-small equipped";
            } else if (isOwned) {
                btn.textContent = "装備する";
                btn.className = "btn-shop-action btn-small owned";
            } else {
                btn.textContent = `${shopData[key].price}両で購入`;
                btn.className = "btn-shop-action btn-small";
            }
        });
    }
}

// Global function to ensure turtles rerender their clothes
function updatePondTurtlesAccessory() {
    const turtleEls = document.querySelectorAll('.pond-turtle');
    turtleEls.forEach(el => {
        // Find existing accessory
        const existing = el.querySelector('.turtle-accessory');
        if (existing) existing.remove();

        const activeAcc = AppState.equippedAccessory;
        if (activeAcc && shopData[activeAcc]) {
            const accDiv = document.createElement('div');
            accDiv.className = `turtle-accessory ${shopData[activeAcc].class}`;
            accDiv.textContent = shopData[activeAcc].icon;
            el.appendChild(accDiv);
        }
    });
}

/* --------------------------------------------------------------------------
   10. Interactive Sacred Pond (神池の楽園 - Gyro and AI)
   -------------------------------------------------------------------------- */
function initSacredPond() {
    const pond = document.getElementById('pond-interactive-area');
    const btnAddTurtle = document.getElementById('btn-add-turtle');
    const btnTimeToggle = document.getElementById('btn-time-toggle');
    const countEl = document.getElementById('pond-turtle-count');
    const foodCountEl = document.getElementById('pond-food-count');
    const effectCanvas = document.getElementById('pond-effect-canvas');
    const effectCtx = effectCanvas.getContext('2d');

    const foodBtnNormal = document.getElementById('btn-food-normal');
    const foodBtnPremium = document.getElementById('btn-food-premium');

    if (!pond) return;

    function resizeCanvas() {
        effectCanvas.width = pond.clientWidth;
        effectCanvas.height = pond.clientHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let turtleCount = 0;
    let foodCount = 0;
    let selectedFood = 'normal';
    let currentPeriod = 'day';

    const turtles = [];
    const foods = [];
    const particles = [];
    const fireflies = [];

    const shellColors = ['#1b4332', '#40916c', '#80b918', '#d4af37', '#5c3d2e'];

    // Selection indicators
    foodBtnNormal.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedFood = 'normal';
        foodBtnNormal.classList.add('active');
        foodBtnPremium.classList.remove('active');
    });

    foodBtnPremium.addEventListener('click', (e) => {
        e.stopPropagation();
        selectedFood = 'premium';
        foodBtnPremium.classList.add('active');
        foodBtnNormal.classList.remove('active');
    });

    btnTimeToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        SoundEffects.playPop();
        Haptics.vibrate(20);
        
        pond.classList.remove('time-day', 'time-sunset', 'time-night');
        
        if (currentPeriod === 'day') {
            currentPeriod = 'sunset';
            btnTimeToggle.textContent = '🌇 夕方';
            pond.classList.add('time-sunset');
        } else if (currentPeriod === 'sunset') {
            currentPeriod = 'night';
            btnTimeToggle.textContent = '🌙 夜';
            pond.classList.add('time-night');
            spawnFireflies();
        } else {
            currentPeriod = 'day';
            btnTimeToggle.textContent = '☀️ 昼';
            pond.classList.add('time-day');
            clearFireflies();
        }
    });

    function spawnFireflies() {
        clearFireflies();
        for (let i = 0; i < 7; i++) {
            const fly = document.createElement('div');
            fly.className = 'firefly';
            resetFirefly(fly);
            pond.appendChild(fly);
            fireflies.push(fly);
        }
    }

    function resetFirefly(fly) {
        fly.style.left = `${Math.random() * 90 + 5}%`;
        fly.style.bottom = `-10px`;
        fly.style.setProperty('--fx', `${Math.random() * 100 - 50}px`);
        const dur = Math.random() * 3 + 3;
        fly.style.animationDuration = `${dur}s`;
        fly.style.animationDelay = `${Math.random() * 2}s`;
    }

    function clearFireflies() {
        fireflies.forEach(f => f.remove());
        fireflies.length = 0;
    }

    function createTurtleSVG(shellColor) {
        return `
        <svg viewBox="0 0 100 100">
            <ellipse cx="25" cy="35" rx="12" ry="7" transform="rotate(-30 25 35)" fill="#52b788"/>
            <ellipse cx="75" cy="35" rx="12" ry="7" transform="rotate(30 75 35)" fill="#52b788"/>
            <ellipse cx="28" cy="70" rx="10" ry="6" transform="rotate(30 28 70)" fill="#52b788"/>
            <ellipse cx="72" cy="70" rx="10" ry="6" transform="rotate(-30 72 70)" fill="#52b788"/>
            <polygon points="50,75 47,90 53,90" fill="#52b788"/>
            <circle cx="50" cy="20" r="12" fill="#52b788"/>
            <circle cx="46" cy="17" r="1.5" fill="#000"/>
            <circle cx="54" cy="17" r="1.5" fill="#000"/>
            <path d="M50,22 C68,22 78,38 78,54 C78,70 68,76 50,76 C32,76 22,70 22,54 C22,38 32,22 50,22 Z" fill="${shellColor}"/>
            <polygon points="50,33 58,38 58,48 50,53 42,48 42,38" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
            <polygon points="50,53 58,58 58,68 50,73 42,68 42,58" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/>
        </svg>
        `;
    }

    class SacredPondTurtle {
        constructor(x, y, isGoldenGenbu = false) {
            this.x = x || Math.random() * (pond.clientWidth - 80) + 40;
            this.y = y || Math.random() * (pond.clientHeight - 80) + 40;
            this.isGoldenGenbu = isGoldenGenbu;
            
            this.size = isGoldenGenbu ? 170 : Math.random() * 15 + 45;
            this.speed = isGoldenGenbu ? 0.35 : Math.random() * 0.5 + 0.3;
            this.angle = Math.random() * Math.PI * 2;
            
            this.state = 'wander';
            this.hidingTimer = 0;
            this.fullness = 0;
            this.targetFood = null;

            this.el = document.createElement('div');
            this.el.className = 'pond-turtle';
            this.el.style.width = `${this.size}px`;
            this.el.style.height = `${this.size}px`;
            
            const color = isGoldenGenbu ? '#d4af37' : shellColors[Math.floor(Math.random() * shellColors.length)];
            this.el.innerHTML = createTurtleSVG(color);

            // Mount dress accessories if any
            if (!isGoldenGenbu && AppState.equippedAccessory && shopData[AppState.equippedAccessory]) {
                const acc = shopData[AppState.equippedAccessory];
                const accDiv = document.createElement('div');
                accDiv.className = `turtle-accessory ${acc.class}`;
                accDiv.textContent = acc.icon;
                this.el.appendChild(accDiv);
            }

            if (!isGoldenGenbu) {
                const satContainer = document.createElement('div');
                satContainer.className = 'turtle-satis-container';
                const satBar = document.createElement('div');
                satBar.className = 'turtle-satis-bar';
                satContainer.appendChild(satBar);
                this.el.appendChild(satContainer);
                this.satBar = satBar;
            }

            pond.appendChild(this.el);

            const clickHandler = (e) => {
                e.stopPropagation();
                this.touchInteract();
            };
            this.el.addEventListener('mousedown', clickHandler);
            this.el.addEventListener('touchstart', clickHandler);
        }

        touchInteract() {
            if (this.isGoldenGenbu) {
                SoundEffects.playFanfare();
                this.spawnBubble("万事順調に進むであろう！🐢✨");
                Haptics.vibrate([50, 100, 50]);
                return;
            }

            if (this.state === 'hiding') return;
            this.state = 'hiding';
            this.hidingTimer = 150;
            this.el.classList.add('hiding');
            
            const head = this.el.querySelector('circle[cx="50"]');
            if (head) {
                head.style.transform = 'translateY(12px) scale(0.1)';
                head.style.transformOrigin = '50px 20px';
            }
            SoundEffects.playPop();
            Haptics.vibrate(20);
            
            setTimeout(() => {
                SoundEffects.playTurtleVoice();
                this.spawnBubble(Math.random() < 0.5 ? "ひゃっ！" : "きゅ～");
            }, 300);
        }

        reveal() {
            this.state = 'wander';
            this.el.classList.remove('hiding');
            const head = this.el.querySelector('circle[cx="50"]');
            if (head) head.style.transform = 'none';
        }

        spawnBubble(text) {
            const old = this.el.querySelector('.turtle-bubble');
            if (old) old.remove();

            const bubble = document.createElement('div');
            bubble.className = 'turtle-bubble';
            bubble.textContent = text;
            this.el.appendChild(bubble);

            setTimeout(() => bubble.remove(), 2500);
        }

        update() {
            if (this.state === 'hiding') {
                this.hidingTimer--;
                if (this.hidingTimer <= 0) {
                    this.reveal();
                }
                return;
            }

            // Gyro gravity flow: applying tilt force vector to turtle movement
            if (Sensors.motionAllowed) {
                const tiltForceX = Sensors.tiltX * 0.02; // scale factor
                const tiltForceY = Sensors.tiltY * 0.02;
                
                this.x += tiltForceX;
                this.y += tiltForceY;
            }

            // Food tracking AI
            if (foods.length > 0 && !this.isGoldenGenbu) {
                let closest = null;
                let minDist = 250;

                foods.forEach(f => {
                    const dist = Math.hypot(f.x - this.x, f.y - this.y);
                    if (dist < minDist) {
                        minDist = dist;
                        closest = f;
                    }
                });

                if (closest) {
                    this.state = 'seek_food';
                    this.targetFood = closest;
                    
                    const angleToFood = Math.atan2(closest.y - this.y, closest.x - this.x);
                    let diff = angleToFood - this.angle;
                    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
                    this.angle += diff * 0.06;
                    this.speed = 1.3;
                } else {
                    this.state = 'wander';
                }
            } else {
                this.state = 'wander';
            }

            if (this.state === 'wander') {
                if (Math.random() < 0.015) {
                    this.angle += (Math.random() * 0.8 - 0.4);
                }
                this.speed = this.speed * 0.95 + (Math.random() * 0.4 + 0.3) * 0.05;
            }

            this.x += Math.cos(this.angle) * this.speed;
            this.y += Math.sin(this.angle) * this.speed;

            // Boundaries
            const margin = 20;
            const w = pond.clientWidth;
            const h = pond.clientHeight;
            if (this.x < margin) { this.x = margin; this.angle = Math.PI - this.angle; }
            if (this.x > w - margin) { this.x = w - margin; this.angle = Math.PI - this.angle; }
            if (this.y < margin) { this.y = margin; this.angle = -this.angle; }
            if (this.y > h - margin) { this.y = h - margin; this.angle = -this.angle; }

            // Collide and eat food
            if (this.state === 'seek_food' && this.targetFood) {
                const dist = Math.hypot(this.targetFood.x - this.x, this.targetFood.y - this.y);
                if (dist < 20) {
                    const nutrient = this.targetFood.type === 'premium' ? 50 : 25;
                    this.fullness += nutrient;
                    
                    this.targetFood.eat();
                    this.state = 'wander';
                    this.targetFood = null;

                    if (this.satBar) {
                        const val = Math.min(100, this.fullness);
                        this.satBar.style.width = `${val}%`;
                    }

                    if (this.fullness >= 100) {
                        this.fullness = 0;
                        setTimeout(() => {
                            if (this.satBar) this.satBar.style.width = '0%';
                        }, 800);
                        
                        this.spawnBubble("満腹！感謝🐢✨");
                        SoundEffects.playTurtleVoice();
                        Haptics.vibrate([20, 10]);
                        spawnPondCoinBonus(this.x, this.y);
                    } else {
                        this.spawnBubble("もぐもぐ♫");
                        SoundEffects.playPop();
                    }
                }
            }

            this.updateDOM();
        }

        updateDOM() {
            this.el.style.left = `${this.x}px`;
            this.el.style.top = `${this.y}px`;
            const deg = (this.angle * 180 / Math.PI) + 90;
            this.el.style.transform = `translate(-50%, -50%) rotate(${deg}deg)`;
        }

        remove() {
            this.el.remove();
        }
    }

    class SacredPondFood {
        constructor(x, y, type) {
            this.x = x;
            this.y = y;
            this.type = type;

            this.el = document.createElement('div');
            this.el.className = 'pond-food-node';
            this.el.textContent = type === 'premium' ? '🦐' : '🍁';
            this.el.style.left = `${x}px`;
            this.el.style.top = `${y}px`;
            pond.appendChild(this.el);

            foodCount++;
            foodCountEl.textContent = foodCount;
            
            setTimeout(() => {
                if (foods.includes(this)) this.eat();
            }, 7000);
        }

        eat() {
            const idx = foods.indexOf(this);
            if (idx > -1) foods.splice(idx, 1);
            this.el.remove();
        }
    }

    function spawnPondCoinBonus(x, y) {
        const coin = document.createElement('div');
        coin.className = 'pond-coin-bonus';
        coin.innerHTML = `
            <svg viewBox="0 0 100 100" style="width: 100%; height: 100%;">
                <circle cx="50" cy="50" r="45" fill="url(#gold-coin-grad-p)"/>
                <rect x="35" y="35" width="30" height="30" rx="5" fill="none" stroke="#5c3d2e" stroke-width="8"/>
                <defs>
                    <linearGradient id="gold-coin-grad-p" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="#ffe259" />
                        <stop offset="100%" stop-color="#ffa751" />
                    </linearGradient>
                </defs>
            </svg>
        `;
        coin.style.left = `${x}px`;
        coin.style.top = `${y}px`;
        pond.appendChild(coin);

        const collect = (e) => {
            e.stopPropagation();
            SoundEffects.playCoinCollect();
            Haptics.vibrate(15);
            AppState.addCoins(10);
            coin.remove();
        };

        coin.addEventListener('mousedown', collect);
        coin.addEventListener('touchstart', collect);

        setTimeout(() => coin.remove(), 5000);
    }

    let goldenGenbuActive = false;
    let totalFoodsDropped = 0;

    function evaluateGoldenGenbu() {
        if (goldenGenbuActive || totalFoodsDropped < 10) return;
        
        goldenGenbuActive = true;
        totalFoodsDropped = 0;
        
        const genbu = new SacredPondTurtle(pond.clientWidth / 2, pond.clientHeight + 150, true);
        turtles.push(genbu);

        SoundEffects.playFanfare();
        Haptics.vibrate([100, 50, 200, 50, 300]); // Royal vibration pattern
        AppState.setWitnessedGoldGenbu();

        let step = 0;
        const targetY = pond.clientHeight / 2;
        const ascendInterval = setInterval(() => {
            genbu.y -= 4;
            genbu.angle = -Math.PI / 2;
            genbu.updateDOM();
            
            if (genbu.y <= targetY) {
                clearInterval(ascendInterval);
                genbu.y = targetY;
                genbu.updateDOM();
                
                genbu.spawnBubble("巨大黄金玄武 降臨！🐢✨");
                triggerFeverConfetti();

                setTimeout(() => {
                    for (let i = 0; i < 10; i++) {
                        setTimeout(() => {
                            const rx = genbu.x + (Math.random() * 200 - 100);
                            const ry = genbu.y + (Math.random() * 200 - 100);
                            spawnPondCoinBonus(rx, ry);
                        }, i * 150);
                    }
                }, 1000);

                setTimeout(() => {
                    genbu.spawnBubble("また会おうぞ...");
                    
                    const descendInterval = setInterval(() => {
                        genbu.y += 3;
                        genbu.angle = Math.PI / 2;
                        genbu.updateDOM();
                        
                        if (genbu.y > pond.clientHeight + 150) {
                            clearInterval(descendInterval);
                            genbu.remove();
                            const idx = turtles.indexOf(genbu);
                            if (idx > -1) turtles.splice(idx, 1);
                            goldenGenbuActive = false;
                        }
                    }, 30);
                }, 6000);
            }
        }, 30);
    }

    let confettiActive = false;
    function triggerFeverConfetti() {
        confettiActive = true;
        particles.length = 0;
        for (let i = 0; i < 40; i++) {
            particles.push({
                x: Math.random() * effectCanvas.width,
                y: -10 - Math.random() * 50,
                size: Math.random() * 8 + 8,
                speedY: Math.random() * 2 + 1.5,
                speedX: Math.random() * 2 - 1,
                color: ['#ffd700', '#ffe259', '#ffa751', '#fffdf3'][Math.floor(Math.random() * 4)],
                angle: Math.random() * 360,
                spin: Math.random() * 4 - 2
            });
        }
        setTimeout(() => { confettiActive = false; }, 5000);
    }

    pond.addEventListener('click', (e) => {
        // Get touch/click coords relative to pond
        const rect = pond.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (selectedFood === 'premium') {
            if (AppState.coins < 5) {
                alert("お恵みコインが足りません！");
                return;
            }
            AppState.spendCoins(5);
        }

        // Ripple
        const ripple = document.createElement('div');
        ripple.className = 'pond-ripple';
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;
        pond.appendChild(ripple);
        setTimeout(() => ripple.remove(), 1000);

        // Food
        const food = new SacredPondFood(x, y, selectedFood);
        foods.push(food);

        SoundEffects.playCoinClink();
        
        totalFoodsDropped++;
        evaluateGoldenGenbu();
    });

    // Spawn 10 Initial Turtles
    for (let i = 0; i < 10; i++) {
        turtles.push(new SacredPondTurtle());
    }
    turtleCount = turtles.length;
    countEl.textContent = turtleCount;

    // Add turtle button
    btnAddTurtle.addEventListener('click', (e) => {
        e.stopPropagation();
        SoundEffects.playPop();
        Haptics.vibrate(15);
        
        const newT = new SacredPondTurtle(
            Math.random() < 0.5 ? 30 : pond.clientWidth - 30,
            Math.random() < 0.5 ? 30 : pond.clientHeight - 30
        );
        turtles.push(newT);
        turtleCount = turtles.length;
        countEl.textContent = turtleCount;
        
        newT.spawnBubble("よろしくな🐢");
    });

    setInterval(() => {
        if (currentPeriod === 'night' && fireflies.length > 0) {
            fireflies.forEach(f => {
                const rect = f.getBoundingClientRect();
                if (rect.bottom < 0) {
                    resetFirefly(f);
                }
            });
        }
    }, 1000);

    function canvasAnimate() {
        effectCtx.clearRect(0, 0, effectCanvas.width, effectCanvas.height);
        
        if (confettiActive || particles.length > 0) {
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.y += p.speedY;
                p.x += p.speedX;
                p.angle += p.spin;

                effectCtx.save();
                effectCtx.translate(p.x, p.y);
                effectCtx.rotate(p.angle * Math.PI / 180);
                effectCtx.fillStyle = p.color;
                
                effectCtx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
                effectCtx.restore();

                if (p.y > effectCanvas.height) {
                    particles.splice(i, 1);
                }
            }
        }

        turtles.forEach(t => t.update());
        requestAnimationFrame(canvasAnimate);
    }
    canvasAnimate();
}
