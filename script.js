document.addEventListener('DOMContentLoaded', () => {
    // Khởi tạo số dư ban đầu bằng 0 (sẽ được nhập từ Start Modal)
    let currentBalance = 0;
    let userBetAmount = 0;
    let selectedBetSide = null; 
    const historyBoard = document.getElementById('historyBoard');
    let transactionHistory = [];
    let transactionCount = 0;

    // --- CÁC HẰNG SỐ DOM ---
    const currentBalanceSpan = document.getElementById('currentBalance');
    const betTaiDiv = document.getElementById('betTai');
    const betXiuDiv = document.getElementById('betXiu');
    const betAmountButtons = document.querySelectorAll('.bet-selection-bottom .bet-amount-btn');
    const allInButton = document.querySelector('.all-in');
    const placeBetButton = document.getElementById('placeBetBtn');
    const cancelBetButton = document.getElementById('cancelBetBtn');
    const diceElements = document.querySelectorAll('.dice');
    const bettingAreaCenter = document.querySelector('.betting-area-center'); // Vùng lắc xúc xắc
    const addBalanceBtn = document.querySelector('.add-balance-btn');
    
    // Custom Alert
    const customAlert = document.getElementById('customAlert');
    const alertTitle = document.getElementById('alertTitle');
    const alertMessage = document.getElementById('alertMessage');
    const alertCloseBtn = document.getElementById('alertCloseBtn');
    
    // History Modal
    const historyModal = document.getElementById('historyModal');
    const openHistoryModalBtn = document.getElementById('openHistoryModal');
    const closeHistoryModalBtn = historyModal ? historyModal.querySelector('.modal-close-btn') : null;
    const transactionTableBody = document.getElementById('transactionTable').querySelector('tbody');
    const totalTransactionsSpan = document.getElementById('totalTransactions');
    const netWinningsSpan = document.getElementById('netWinnings');
    
    // Start Modal (FORM KHỞI ĐỘNG)
    const startModal = document.getElementById('startModal');
    const startGameBtn = document.getElementById('startGameBtn');
    const playerNameInput = document.getElementById('playerName');
    const initialBalanceInput = document.getElementById('initialBalance');


    // --- HÀM CHUNG & CẬP NHẬT GIAO DIỆN ---

    function updateBalanceDisplay() {
        currentBalanceSpan.textContent = currentBalance.toLocaleString('en-US');
    }

    function updateUserBetDisplay() {
        const userBetTaiSpan = document.getElementById('userBetTai');
        const userBetXiuSpan = document.getElementById('userBetXiu');
        // Vì giờ nó là span, không phải div bao ngoài nữa
        userBetTaiSpan.textContent = selectedBetSide === 'tai' ? userBetAmount.toLocaleString('en-US') : '0';
        userBetXiuSpan.textContent = selectedBetSide === 'xiu' ? userBetAmount.toLocaleString('en-US') : '0';
    }
    
    function rollDice() {
        return Math.floor(Math.random() * 6) + 1;
    }

    function determineResult(d1, d2, d3) {
        const total = d1 + d2 + d3;
        if (d1 === d2 && d2 === d3) {
            return { side: 'triple', total: total, dice: [d1, d2, d3] };
        } else if (total >= 11 && total <= 17) {
            return { side: 'tai', total: total, dice: [d1, d2, d3] };
        } else if (total >= 4 && total <= 10) {
            return { side: 'xiu', total: total, dice: [d1, d2, d3] };
        }
        return { side: 'error', total: total, dice: [d1, d2, d3] };
    }

    function addHistoryItem(result) {
        const item = document.createElement('div');
        item.classList.add('history-item');
        
        if (result.side === 'tai') {
            item.classList.add('result-tai');
            item.textContent = 'T';
        } else if (result.side === 'xiu') {
            item.classList.add('result-xiu');
            item.textContent = 'X';
        } else if (result.side === 'triple') {
            item.classList.add('result-triple');
            item.textContent = result.dice[0];
        }
        item.title = `Tổng: ${result.total} (${result.dice.join('-')})`;

        historyBoard.appendChild(item);
        
        if (historyBoard.children.length > 30) {
            historyBoard.removeChild(historyBoard.firstChild);
        }
        historyBoard.scrollLeft = historyBoard.scrollWidth;
    }
    
    function showCustomAlert(title, message, isWinner = false) {
        alertTitle.textContent = title;
        alertMessage.textContent = message;
        
        customAlert.classList.add('show');
        
        if (isWinner) {
             alertTitle.style.color = '#fff';
             alertTitle.style.textShadow = '0 0 10px yellow';
             alertMessage.style.color = '#ffeb3b'; 
        } else {
             alertTitle.style.color = 'white';
             alertTitle.style.textShadow = 'none';
             alertMessage.style.color = 'white';
        }
    }
    
    alertCloseBtn.addEventListener('click', () => {
        customAlert.classList.remove('show');
    });

    customAlert.addEventListener('click', (e) => {
        if (e.target === customAlert) {
            customAlert.classList.remove('show');
        }
    });


    // --- HÀM QUẢN LÝ GIAO DỊCH (TRANSACTION) ---

    function recordTransaction(type, detail, amount, balanceAfter) {
        transactionCount++;
        const transaction = {
            id: transactionCount,
            type: type, // 'bet', 'win', 'loss', 'add'
            detail: detail, // Ví dụ: 'Tài (15)', 'Nạp tiền'
            amount: amount, // Số tiền thay đổi (+/-)
            balanceAfter: balanceAfter,
            timestamp: new Date().toLocaleTimeString('vi-VN')
        };
        transactionHistory.unshift(transaction); // Thêm vào đầu (mới nhất)
        
        if (transactionHistory.length > 100) {
            transactionHistory.pop();
        }
    }
    
    function displayTransactionHistory() {
        if (!transactionTableBody) return;
        transactionTableBody.innerHTML = '';
        let totalNetWinnings = 0;

        transactionHistory.forEach(txn => {
            const row = transactionTableBody.insertRow();
            
            let amountClass = 'txn-neutral';
            let formattedAmount = txn.amount.toLocaleString('en-US');
            
            if (txn.type === 'win' || txn.type === 'add') {
                amountClass = 'txn-win';
                totalNetWinnings += txn.amount;
                formattedAmount = `+${formattedAmount}`;
            } else if (txn.type === 'loss' || txn.type === 'bet') {
                amountClass = 'txn-loss';
                totalNetWinnings += txn.amount; // amount sẽ là giá trị âm
            }

            // Dòng 1: ID
            row.insertCell(0).textContent = txn.id;
            
            // Dòng 2: Loại giao dịch
            let typeCell = row.insertCell(1);
            typeCell.textContent = txn.type === 'bet' ? 'CƯỢC' : (txn.type === 'win' ? 'THẮNG' : (txn.type === 'loss' ? 'THUA' : (txn.type === 'add' ? 'NẠP TIỀN' : 'KHÁC')));
            
            // Dòng 3: Chi tiết
            row.insertCell(2).textContent = txn.detail;

            // Dòng 4: Thay đổi tiền
            let changeCell = row.insertCell(3);
            changeCell.textContent = formattedAmount;
            changeCell.classList.add(amountClass);

            // Dòng 5: Số dư cuối
            row.insertCell(4).textContent = txn.balanceAfter.toLocaleString('en-US');
        });

        // Cập nhật thống kê
        totalTransactionsSpan.textContent = transactionCount;
        netWinningsSpan.textContent = totalNetWinnings.toLocaleString('en-US');
        netWinningsSpan.classList.toggle('stat-loss', totalNetWinnings < 0);
        netWinningsSpan.classList.toggle('stat-win', totalNetWinnings >= 0);
    }
    
    // --- XỬ LÝ SỰ KIỆN MỞ/ĐÓNG MODAL LỊCH SỬ ---
    
    if (openHistoryModalBtn && historyModal) {
        openHistoryModalBtn.addEventListener('click', () => {
            if (!startModal.classList.contains('active-start-modal')) {
                displayTransactionHistory(); 
                historyModal.classList.add('active'); 
            }
        });
    }

    if (closeHistoryModalBtn && historyModal) {
        closeHistoryModalBtn.addEventListener('click', () => {
            historyModal.classList.remove('active'); 
        });
    }

    if (historyModal) {
        historyModal.addEventListener('click', (e) => {
            if (e.target === historyModal) {
                historyModal.classList.remove('active');
            }
        });
    }


    // --- LOGIC FORM KHỞI ĐỘNG ---

    function initializeGame(initialBal) {
        currentBalance = initialBal;
        updateBalanceDisplay();
        updateUserBetDisplay();
        
        // Thêm lịch sử giả định ban đầu cho giao diện đỡ trống
        for (let i = 0; i < 10; i++) {
            const d1 = rollDice();
            const d2 = rollDice();
            const d3 = rollDice();
            const result = determineResult(d1, d2, d3);
            addHistoryItem(result);
        }
    }
    
    startGameBtn.addEventListener('click', () => {
        const name = playerNameInput.value.trim();
        const initialBalance = parseInt(initialBalanceInput.value);
        
        if (name === '' || name.length > 20) {
            showCustomAlert('LỖI', 'Vui lòng nhập tên hợp lệ (dưới 20 ký tự).');
            return;
        }

        if (isNaN(initialBalance) || initialBalance < 100000) {
            showCustomAlert('LỖI', 'Số dư khởi tạo phải là số và tối thiểu 100,000.');
            return;
        }

        // Ẩn Modal và bắt đầu trò chơi
        startModal.classList.remove('active-start-modal');
        
        // Khởi tạo trò chơi với số dư nhập vào
        initializeGame(initialBalance);
        
        // Ghi lại giao dịch khởi tạo
        recordTransaction('add', 'Khởi tạo tài khoản', initialBalance, initialBalance);
    });

    // --- LOGIC CHƠI GAME & ĐẶT CƯỢC ---
    
    // Xử lý chọn Tài/Xỉu
    [betTaiDiv, betXiuDiv].forEach(div => {
        div.addEventListener('click', () => {
            if (bettingAreaCenter.classList.contains('shaking')) return;
            const side = div.id === 'betTai' ? 'tai' : 'xiu';
            
            if (selectedBetSide === side) {
                selectedBetSide = null;
                div.classList.remove('selected');
            } else {
                selectedBetSide = side;
                betTaiDiv.classList.remove('selected');
                betXiuDiv.classList.remove('selected');
                div.classList.add('selected');
            }
            updateUserBetDisplay();
        });
    });

    // Xử lý chọn số tiền
    betAmountButtons.forEach(button => {
        button.addEventListener('click', () => {
            if (bettingAreaCenter.classList.contains('shaking')) return;
            betAmountButtons.forEach(btn => btn.classList.remove('selected-amount'));
            const amount = parseInt(button.dataset.amount);
            
            if (currentBalance >= amount) {
                userBetAmount = amount;
                button.classList.add('selected-amount');
            } else {
                showCustomAlert('LỖI', 'Số dư không đủ để đặt cược số tiền này!');
                userBetAmount = 0; 
            }
            updateUserBetDisplay();
        });
    });
    
    // Xử lý ALL-IN
    allInButton.addEventListener('click', () => {
        if (bettingAreaCenter.classList.contains('shaking')) return;
        betAmountButtons.forEach(btn => btn.classList.remove('selected-amount'));
        userBetAmount = currentBalance;
        updateUserBetDisplay();
    });

    // Xử lý HỦY CƯỢC
    cancelBetButton.addEventListener('click', () => {
        if (bettingAreaCenter.classList.contains('shaking')) return;
        userBetAmount = 0;
        selectedBetSide = null;
        betTaiDiv.classList.remove('selected');
        betXiuDiv.classList.remove('selected');
        betAmountButtons.forEach(btn => btn.classList.remove('selected-amount'));
        updateUserBetDisplay();
    });

    // Xử lý NẠP TIỀN
    addBalanceBtn.addEventListener('click', () => {
        const addedAmount = 1000000;
        currentBalance += addedAmount; 
        updateBalanceDisplay();
        
        // Ghi lại giao dịch NẠP TIỀN
        recordTransaction('add', 'Nạp tiền thủ công', addedAmount, currentBalance);
        showCustomAlert('NẠP TIỀN THÀNH CÔNG', `Đã cộng thêm ${addedAmount.toLocaleString('en-US')} vào tài khoản.`, true);
    });

    // Xử lý ĐẶT CƯỢC VÀ KẾT QUẢ
    placeBetButton.addEventListener('click', () => {
        if (bettingAreaCenter.classList.contains('shaking')) return; 

        if (userBetAmount === 0 || selectedBetSide === null) {
            showCustomAlert('LỖI', 'Vui lòng chọn số tiền và Tài/Xỉu!');
            return;
        }

        if (currentBalance < userBetAmount) {
            showCustomAlert('LỖI', 'Số dư không đủ!');
            return;
        }

        const betAmount = userBetAmount;
        currentBalance -= betAmount;
        updateBalanceDisplay();

        // Ghi lại giao dịch ĐẶT CƯỢC (tiền cược đã bị trừ)
        recordTransaction('bet', selectedBetSide.toUpperCase(), -betAmount, currentBalance);

        bettingAreaCenter.classList.add('shaking');
        diceElements.forEach(dice => dice.textContent = ''); 

        setTimeout(() => {
            bettingAreaCenter.classList.remove('shaking');

            const dice1 = rollDice();
            const dice2 = rollDice();
            const dice3 = rollDice();
            const result = determineResult(dice1, dice2, dice3); 

            diceElements[0].textContent = dice1;
            diceElements[1].textContent = dice2;
            diceElements[2].textContent = dice3;

            const totalDisplay = document.querySelector('.dice-total');
            totalDisplay.textContent = result.total;

            let alertMsg = '';
            let isWinner = false;
            const winningsRate = 1.95; // Tỉ lệ trả 1:0.95

            if (result.side === 'triple') {
                alertMsg = `Kết quả: Bộ ba ${result.dice[0]}! Bạn đã thua (Nhà cái thắng).`;
                // Đã bị trừ tiền cược (betAmount), tiền thay đổi ròng là 0 (vì đã trừ ở bước đầu).
                recordTransaction('loss', `${selectedBetSide.toUpperCase()} (${result.total}) - Bộ ba`, 0, currentBalance);
                
            } else if (result.side === selectedBetSide) {
                const winningsNet = betAmount * (winningsRate - 1); // Tiền thắng ròng
                currentBalance += (betAmount + winningsNet); // Hoàn cược + tiền thắng ròng
                isWinner = true;
                alertMsg = `CHÚC MỪNG! Bạn đã thắng ${winningsNet.toLocaleString('en-US')}!`;
                
                // Ghi lại giao dịch THẮNG (ghi nhận tiền thắng ròng)
                recordTransaction('win', `${result.side.toUpperCase()} (${result.total})`, winningsNet, currentBalance); 

            } else {
                 alertMsg = `Rất tiếc! Kết quả là ${result.side.toUpperCase()} (${result.total}).`;
                 // Đã bị trừ tiền cược (betAmount), tiền thay đổi ròng là 0.
                 recordTransaction('loss', `${selectedBetSide.toUpperCase()} (${result.total})`, 0, currentBalance);
            }
            
            showCustomAlert(isWinner ? 'CHIẾN THẮNG!' : 'THUA CƯỢC', alertMsg, isWinner);

            addHistoryItem(result);
            
            updateBalanceDisplay();
            
            // Đặt lại cược
            userBetAmount = 0;
            selectedBetSide = null;
            betTaiDiv.classList.remove('selected');
            betXiuDiv.classList.remove('selected');
            betAmountButtons.forEach(btn => btn.classList.remove('selected-amount'));
            updateUserBetDisplay();

        }, 1500); 
    });
});