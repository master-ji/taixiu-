// 1. Khởi tạo dữ liệu
let savedBalance = localStorage.getItem('casino_balance');
let user = { 
    balance: savedBalance !== null ? parseInt(savedBalance) : 1000000 
};

let game = { 
    tempBet: 0, 
    confirmedBet: 0, 
    side: null, 
    phase: 'betting', 
    dice: [1, 1, 1], 
    autoOpenTimer: null 
};

let currentChipValue = 10000; // Mặc định 10k

window.onload = () => {
    updateUI();
    startNewRound();
};

// 2. Hàm lưu trữ & Giao diện
function saveToLocal() {
    localStorage.setItem('casino_balance', user.balance);
}

function updateUI() {
    document.getElementById('balance').textContent = user.balance.toLocaleString();
    document.getElementById('betValue').textContent = game.confirmedBet.toLocaleString();
    document.getElementById('betSideLabel').textContent = game.side ? `ĐANG CƯỢC: ${game.side.toUpperCase()}` : "CHƯA ĐẶT CƯỢC";
    saveToLocal();
}

function recharge() {
    user.balance += 500000;
    updateUI();
    showNotify("NẠP TIỀN", "Bạn vừa được cộng <span style='color:#f1c40f'>+500,000</span>!");
}

// 3. Logic Đặt cược
document.querySelectorAll('.chip').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('.chip').forEach(c => c.style.border = "2px solid #555");
        btn.style.border = "3px solid #fff";
        currentChipValue = parseInt(btn.dataset.val);
    }
});

function selectSide(s, event) {
    if(game.phase !== 'betting') return;
    
    if (game.side !== null && game.side !== s && game.confirmedBet > 0) {
        showNotify("LỖI", "Bạn đã đặt cửa " + game.side.toUpperCase() + " rồi!");
        return;
    }

    if (user.balance >= currentChipValue) {
        user.balance -= currentChipValue;
        game.confirmedBet += currentChipValue;
        game.side = s;

        // Hiệu ứng tiền bay và rung khung
        const targetGate = document.getElementById(`side${s.charAt(0).toUpperCase() + s.slice(1)}`);
        if(event) spawnCoin(event, targetGate);

        document.querySelectorAll('.gate').forEach(g => g.classList.remove('active'));
        targetGate.classList.add('active');
        updateUI();
    } else {
        showNotify("THÔNG BÁO", "Bạn không đủ số dư!");
    }
}

function clearBet() {
    if(game.phase !== 'betting') return;
    user.balance += game.confirmedBet;
    game.confirmedBet = 0; 
    game.side = null;
    document.querySelectorAll('.gate').forEach(g => g.classList.remove('active'));
    updateUI();
}

function betAll() {
    if(game.phase !== 'betting' || !game.side) return showNotify("LỖI", "Vui lòng chọn cửa trước!");
    game.confirmedBet += user.balance; 
    user.balance = 0; 
    updateUI();
}

// 4. Vòng lặp Game
function startNewRound() {
    game.phase = 'betting'; 
    game.confirmedBet = 0; 
    game.side = null;
    
    document.querySelectorAll('.gate').forEach(g => g.classList.remove('active'));
    document.getElementById('resultOverlay').style.display = 'none';
    
    const lid = document.getElementById('lid');
    const plate = document.getElementById('mainPlate');
    
    lid.style.transition = '0.5s ease-out';
    lid.style.transform = 'translate(0,0) rotate(0deg)';
    lid.style.opacity = '1';
    
    plate.classList.add('is-shaking');
    setTimeout(() => plate.classList.remove('is-shaking'), 1000);

    updateUI();
    
    let t = 25;
    const itv = setInterval(() => {
        document.getElementById('timer').textContent = t;
        if(t <= 0) { 
            clearInterval(itv); 
            startWaiting(); 
        }
        t--;
    }, 1000);
}

function startWaiting() {
    game.phase = 'waiting';
    game.dice = [1,2,3].map(() => Math.floor(Math.random()*6)+1);
    game.dice.forEach((v, i) => drawDice(`d${i+1}`, v));

    // Sau 5 giây nếu không ai nặn thì tự động mở
    game.autoOpenTimer = setTimeout(() => {
        if(game.phase === 'waiting') openLid();
    }, 5000);
}

function openLid() {
    if(game.phase !== 'waiting') return;
    const lid = document.getElementById('lid');
    lid.style.transition = '1s ease-in-out';
    lid.style.transform = 'translate(220px, -60px) rotate(40deg)';
    lid.style.opacity = '0';
    setTimeout(processResult, 1000);
}

function processResult() {
    if(game.phase === 'result') return;
    game.phase = 'result';
    
    const total = game.dice.reduce((a,b) => a+b, 0);
    const winSide = total >= 11 ? 'tai' : 'xiu';
    
    // Thêm vào lịch sử
    addRoadmap(winSide);

    if(game.confirmedBet > 0) {
        const overlay = document.getElementById('resultOverlay');
        const statusEl = document.getElementById('resStatus');
        const moneyEl = document.getElementById('resMoney');

        if(game.side === winSide) {
            let profit = Math.floor(game.confirmedBet * 0.95);
            user.balance += (game.confirmedBet + profit);
            statusEl.textContent = "THẮNG";
            statusEl.className = "win-color";
            moneyEl.textContent = "+" + profit.toLocaleString();
        } else {
            statusEl.textContent = "THUA";
            statusEl.className = "lose-color";
            moneyEl.textContent = "-" + game.confirmedBet.toLocaleString();
        }
        overlay.style.display = 'flex';
        updateUI();
        setTimeout(startNewRound, 3000);
    } else {
        // Không cược thì vẫn chờ 2s rồi qua ván mới
        setTimeout(startNewRound, 2000);
    }
}
function addRoadmap(res) {
    const roadmap = document.getElementById('historyBoard');
    if(!roadmap) return;
    
    const dot = document.createElement('div');
    // dot-tai sẽ là màu trắng, dot-xiu sẽ là màu đen dựa trên CSS trên
    dot.className = `dot dot-${res}`; 
    
    roadmap.appendChild(dot);
    
    // Giới hạn hiển thị 20 kết quả gần nhất để tránh tràn màn hình
    if(roadmap.children.length > 20) {
        roadmap.removeChild(roadmap.firstChild);
    }
}
// 5. Các hàm bổ trợ (Lịch sử, Xúc xắc, Thông báo)
function addRoadmap(res) {
    const roadmap = document.getElementById('historyBoard') || document.getElementById('roadmap');
    if(!roadmap) return;
    const dot = document.createElement('div');
    dot.className = `dot dot-${res}`;
    roadmap.appendChild(dot);
    if(roadmap.children.length > 18) roadmap.removeChild(roadmap.firstChild);
}

function drawDice(id, val) {
    const el = document.getElementById(id); el.innerHTML = '';
    const patterns = { 1:[[50,50]], 2:[[25,25],[75,75]], 3:[[20,20],[50,50],[80,80]], 4:[[25,25],[25,75],[75,25],[75,75]], 5:[[25,25],[25,75],[75,25],[75,75],[50,50]], 6:[[25,25],[50,25],[75,25],[25,75],[50,75],[75,75]] };
    patterns[val].forEach(p => {
        const d = document.createElement('div');
        d.style.cssText = `position:absolute; width:9px; height:9px; background:#222; border-radius:50%; top:${p[0]}%; left:${p[1]}%; transform:translate(-50%,-50%)`;
        if(val === 1) { d.style.background = 'red'; d.style.width = '12px'; d.style.height = '12px'; }
        el.appendChild(d);
    });
}

function showNotify(title, msg) {
    document.getElementById('popTitle').textContent = title;
    document.getElementById('popMsg').innerHTML = msg;
    document.getElementById('notifyPopup').style.display = 'flex';
}
function closeNotify() { document.getElementById('notifyPopup').style.display = 'none'; }

function spawnCoin(e, targetEl) {
    const coin = document.createElement('div');
    coin.className = 'coin-fly';
    coin.innerText = '$';
    const startX = e.clientX || (e.touches ? e.touches[0].clientX : 0);
    const startY = e.clientY || (e.touches ? e.touches[0].clientY : 0);
    const rect = targetEl.getBoundingClientRect();
    const targetX = rect.left + rect.width / 2;
    const targetY = rect.top + rect.height / 2;
    coin.style.left = startX + 'px';
    coin.style.top = startY + 'px';
    coin.style.setProperty('--tx', `${targetX - startX}px`);
    coin.style.setProperty('--ty', `${targetY - startY}px`);
    document.body.appendChild(coin);
    setTimeout(() => {
        targetEl.classList.add('bounce');
        setTimeout(() => targetEl.classList.remove('bounce'), 300);
        coin.remove();
    }, 600);
}

// 6. Xử lý Nặn bát (Kéo nắp)
let lidEl = document.getElementById('lid');
let isDragging = false;
let startX = 0, startY = 0;

// Hàm bắt đầu chạm/nhấn
function startDrag(x, y) {
    if (game.phase !== 'waiting') return;
    isDragging = true;
    startX = x;
    startY = y;
    lidEl.style.transition = 'none'; // Tắt animation để di chuyển mượt theo tay
    clearTimeout(game.autoOpenTimer); // Dừng đếm ngược tự động mở
}

// Hàm đang vuốt
function onDrag(x, y) {
    if (!isDragging) return;
    
    let dx = x - startX;
    let dy = y - startY;

    // Giới hạn vùng vuốt để nắp không bay quá xa khỏi đĩa khi đang nặn
    if (dy > 150) dy = 150; 
    if (dx > 200) dx = 200;

    // Áp dụng di chuyển cho nắp
    lidEl.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 10}deg)`;

    // Nếu vuốt đủ xa (hơn 120px) thì coi như mở nắp luôn
    let distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > 120) {
        isDragging = false;
        openLid(); // Gọi hàm mở nắp hoàn toàn
    }
}

// Lắng nghe sự kiện CHUỘT (PC)
lidEl.addEventListener('mousedown', (e) => startDrag(e.clientX, e.clientY));
document.addEventListener('mousemove', (e) => onDrag(e.clientX, e.clientY));
document.addEventListener('mouseup', () => { isDragging = false; });

// Lắng nghe sự kiện CHẠM (Mobile)
lidEl.addEventListener('touchstart', (e) => {
    const touch = e.touches[0];
    startDrag(touch.clientX, touch.clientY);
}, { passive: false });

document.addEventListener('touchmove', (e) => {
    if (!isDragging) return;
    const touch = e.touches[0];
    onDrag(touch.clientX, touch.clientY);
    e.preventDefault(); // Ngăn trình duyệt cuộn trang khi đang nặn bát
}, { passive: false });

document.addEventListener('touchend', () => { isDragging = false; });
lidEl.addEventListener('mousedown', e => startDrag(e.clientX, e.clientY));
document.addEventListener('mousemove', e => onDrag(e.clientX, e.clientY));
document.addEventListener('mouseup', () => isDragging = false);
lidEl.addEventListener('touchstart', e => startDrag(e.touches[0].clientX, e.touches[0].clientY), {passive:true});
document.addEventListener('touchmove', e => onDrag(e.touches[0].clientX, e.touches[0].clientY), {passive:true});
document.addEventListener('touchend', () => isDragging = false);
