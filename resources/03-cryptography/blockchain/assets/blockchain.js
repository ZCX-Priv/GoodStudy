
        // --- 核心加密机制模拟 ---
        // 使用 Web Crypto API 生成真实的 SHA-256 哈希值
        async function sha256(message) {
            const msgBuffer = new TextEncoder().encode(message);
            const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        }

        // --- 区块链数据结构 ---
        const DIFFICULTY = 2; // 设定挖矿难度：哈希值前 2 位必须是 '0'
        const TARGET_PREFIX = "0".repeat(DIFFICULTY);
        
        let blockchain = [];
        let pendingTransactions = "";

        // 页面初始化：创建创世区块
        window.onload = async () => {
            await createGenesisBlock();
            renderBlockchain();
        };

        // UI 切换逻辑
        function toggleTxForm() {
            const type = document.getElementById('txType').value;
            document.getElementById('transferForm').style.display = type === 'transfer' ? 'block' : 'none';
            document.getElementById('shopForm').style.display = type === 'shop' ? 'block' : 'none';
        }

        // 1. 添加交易到待处理池
        function addTransaction() {
            const type = document.getElementById('txType').value;
            let txString = "";
            if (type === 'transfer') {
                const sender = document.getElementById('txSender').value;
                const receiver = document.getElementById('txReceiver').value;
                const amount = document.getElementById('txAmount').value;
                txString = `[转账] ${sender} 支付给 ${receiver} : ${amount} 币\n`;
            } else {
                const buyer = document.getElementById('shopBuyer').value;
                const itemSelect = document.getElementById('shopItem');
                const itemName = itemSelect.options[itemSelect.selectedIndex].text.split(']')[0] + ']';
                const amount = itemSelect.value;
                txString = `[购物] ${buyer} 支付给 系统商铺 : ${amount} 币 (商品: ${itemName})\n`;
            }

            pendingTransactions += txString;
            document.getElementById('pendingTx').innerText = pendingTransactions;
        }

        // 2. 创建创世区块 (Genesis Block)
        async function createGenesisBlock() {
            const block = {
                index: 0,
                timestamp: new Date().toLocaleTimeString(),
                data: "系统初始化：创世区块诞生",
                previousHash: "0000000000000000000000000000000000000000000000000000000000000000",
                nonce: 0,
                hash: ""
            };
            block.hash = await mineBlockLogic(block);
            blockchain.push(block);
        }

        // 3. 挖矿核心逻辑 (寻找符合难度的 Nonce)
        async function mineBlockLogic(block) {
            let currentHash = "";
            let nonce = 0;
            // 教学重点：不断改变随机数(Nonce)尝试计算哈希，直到满足条件
            while (true) {
                const message = block.index + block.previousHash + block.timestamp + block.data + nonce;
                currentHash = await sha256(message);
                
                if (currentHash.startsWith(TARGET_PREFIX)) {
                    block.nonce = nonce;
                    return currentHash;
                }
                nonce++;
                
                // 防止页面卡死的安全阀 (通常难度2在几百次内就能算出)
                if(nonce > 20000) {
                    console.warn("达到运算上限，强制跳出以防卡死");
                    block.nonce = nonce;
                    return currentHash; // 返回一个无效哈希，仅供防卡死
                }
            }
        }

        // 4. 点击挖矿按钮
        async function minePendingTransactions() {
            if (!pendingTransactions) {
                alert("当前没有待处理的交易！");
                return;
            }

            const mineBtn = document.getElementById('mineBtn');
            mineBtn.innerText = "正在计算工作量证明...";
            mineBtn.disabled = true;

            const previousBlock = blockchain[blockchain.length - 1];
            const newBlock = {
                index: blockchain.length,
                timestamp: new Date().toLocaleTimeString(),
                data: pendingTransactions.trim(),
                previousHash: previousBlock.hash,
                nonce: 0,
                hash: ""
            };

            // 稍微延迟以让 UI 更新按钮状态
            setTimeout(async () => {
                newBlock.hash = await mineBlockLogic(newBlock);
                blockchain.push(newBlock);
                
                // 清空内存池
                pendingTransactions = "";
                document.getElementById('pendingTx').innerText = "无待处理交易";
                
                mineBtn.innerText = "开始挖矿 (打包新区块)";
                mineBtn.disabled = false;
                
                renderBlockchain();
            }, 50);
        }

        // 5. 篡改数据后的链式反应 (核心教学功能)
        async function tamperData(index, newData) {
            blockchain[index].data = newData;
            
            // 从被篡改的区块开始，向后重新计算所有区块的哈希
            for (let i = index; i < blockchain.length; i++) {
                const block = blockchain[i];
                // 如果不是创世区块，其上一哈希值必定是前一个区块的当前哈希值
                if (i > 0) {
                    block.previousHash = blockchain[i - 1].hash;
                }
                
                // 重新计算当前区块的哈希 (注意：这里不改变 nonce，所以算出的新哈希大概率不以 00 开头)
                const message = block.index + block.previousHash + block.timestamp + block.data + block.nonce;
                block.hash = await sha256(message);
            }
            
            renderBlockchain();
        }

        // 6. 渲染 UI
        function renderBlockchain() {
            const container = document.getElementById('blockchainDisplay');
            container.innerHTML = "";

            blockchain.forEach((block, i) => {
                // 验证区块是否有效：哈希必须是以 00 开头
                const isValid = block.hash.startsWith(TARGET_PREFIX);
                const hashColorClass = isValid ? 'hash-valid' : 'hash-invalid';
                const statusText = isValid ? '数据有效' : '数据被篡改 / 链断裂';

                // 生成区块卡片
                const blockHTML = `
                    <article class="bc-block ${isValid ? '' : 'bc-block--invalid'}">
                        <div class="bc-block__head">
                            <h3 class="bc-block__title">区块 #${block.index} ${i === 0 ? '(创世区块)' : ''}</h3>
                            <span class="cw-badge ${isValid ? 'cw-badge--ok' : 'cw-badge--danger'}">${statusText}</span>
                        </div>
                        <div class="bc-field"><span class="bc-field__label">时间戳:</span> <span class="bc-field__value">${block.timestamp}</span></div>
                        <div class="bc-field"><span class="bc-field__label">随机数(Nonce):</span> <span class="bc-field__value">${block.nonce}</span></div>
                        <div class="bc-field bc-field--area">
                            <label class="bc-field__label" for="bc-data-${block.index}">交易数据:</label>
                            <textarea class="bc-field__area" id="bc-data-${block.index}" oninput="tamperData(${block.index}, this.value)" ${i === 0 ? 'disabled' : ''} placeholder="尝试修改这里的文字...">${block.data}</textarea>
                        </div>
                        <div class="bc-field"><span class="bc-field__label">上一哈希值:</span> <span class="bc-field__value">${block.previousHash}</span></div>
                        <div class="bc-field"><span class="bc-field__label">本块哈希值:</span> <span class="bc-field__value ${hashColorClass}">${block.hash}</span></div>
                    </article>
                `;
                
                container.innerHTML += blockHTML;
                
                // 绘制区块间的连接箭头
                if (i < blockchain.length - 1) {
                    container.innerHTML += `<div class="bc-link">↓</div>`;
                }
            });
        }
    