// --- Global Utility Functions ---

// Fungsi untuk mengonversi ArrayBuffer menjadi string heksadesimal (diperlukan oleh Web Crypto API)
function arrayBufferToHex(buffer) {
    return Array.prototype.map.call(new Uint8Array(buffer), x => (('00' + x.toString(16))).slice(-2)).join('');
}

// Fungsi utama untuk menghitung SHA-256
async function calculateSHA256(text) {
    const encoder = new TextEncoder();
    const data = encoder.encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return arrayBufferToHex(hashBuffer);
}

// ===================================
// 1. Hash Simulation Logic
// ===================================

const hashInput = document.getElementById('hash-input');
const hashOutput = document.getElementById('hash-output');

if (hashInput) {
    hashInput.addEventListener('input', async () => {
        const text = hashInput.value;
        if (text.trim() === "") {
            hashOutput.textContent = "";
            return;
        }
        const hash = await calculateSHA256(text);
        hashOutput.textContent = hash;
    });
}

// ===================================
// 2. Block Simulation Logic (Proof of Work)
// ===================================

const blockDataInput = document.getElementById('block-data');
const blockNonceInput = document.getElementById('block-nonce');
const blockHashOutput = document.getElementById('block-hash');
const mineButton = document.getElementById('mine-button');
const difficulty = '0000'; // Target 4 angka nol di awal

let currentNonce = 0;

// Fungsi untuk mengupdate hash blok secara otomatis saat data berubah
async function updateBlockHash() {
    const blockNumber = document.getElementById('block-number').value;
    const prevHash = document.getElementById('block-prev-hash').value;
    const data = blockDataInput.value;
    const nonce = blockNonceInput.value;
    
    const rawData = blockNumber + prevHash + data + nonce;
    const hash = await calculateSHA256(rawData);
    
    blockHashOutput.textContent = hash;
    
    // Update warna berdasarkan validitas hash
    if (!hash.startsWith(difficulty) && nonce !== '0') {
         blockHashOutput.style.backgroundColor = '#ffcccc'; // Light Red (Invalid)
    } else if (hash.startsWith(difficulty) && nonce !== '0') {
         blockHashOutput.style.backgroundColor = '#ccffcc'; // Light Green (Mined)
    } else {
         blockHashOutput.style.backgroundColor = '#e9ecef'; // Default
    }
}

// Fungsi Mining (Proof of Work)
if (mineButton) {
    mineButton.addEventListener('click', async () => {
        const blockNumber = document.getElementById('block-number').value;
        const prevHash = document.getElementById('block-prev-hash').value;
        const data = blockDataInput.value;
        
        // Reset Nonce dan tampilan
        currentNonce = 0;
        blockNonceInput.value = currentNonce;
        mineButton.disabled = true;
        mineButton.textContent = 'Mining...';

        // Nonce Mining Loop
        while (true) {
            const rawData = blockNumber + prevHash + data + currentNonce;
            const hash = await calculateSHA256(rawData);
            
            if (hash.startsWith(difficulty)) {
                blockNonceInput.value = currentNonce;
                blockHashOutput.textContent = hash;
                blockHashOutput.style.backgroundColor = '#ccffcc'; // Light Green (Mined)
                alert(`Mining berhasil! Hash ditemukan dengan Nonce: ${currentNonce}`);
                
                // Setelah mining berhasil di Block Simulation, simpan data untuk Block Chain
                window.minedBlockData = {
                    number: parseInt(blockNumber),
                    prevHash: prevHash,
                    data: data,
                    nonce: currentNonce,
                    hash: hash
                };
                
                // Tambahkan tombol Add Block ke Block Simulation
                if (!document.getElementById('add-to-chain-button')) {
                    const addButton = document.createElement('button');
                    addButton.id = 'add-to-chain-button';
                    addButton.textContent = 'Next Timestamp & Next Block'; // Sesuai deskripsi
                    addButton.onclick = function() {
                        addBlockToChain(window.minedBlockData);
                    };
                    document.querySelector('#block .button-group').appendChild(addButton);
                }
                
                break;
            }

            currentNonce++;
            if (currentNonce % 1000 === 0) {
                blockNonceInput.value = currentNonce;
                await new Promise(resolve => setTimeout(resolve, 0)); 
            }
            if (currentNonce > 1000000) { 
                alert('Gagal menemukan Nonce dalam batas percobaan. Coba kurangi Difficulty.');
                break;
            }
        }
        
        mineButton.disabled = false;
        mineButton.textContent = 'Mine';
    });
}

// Listener untuk data block agar hash terupdate secara otomatis dan nonce di-reset
if (blockDataInput) {
     blockDataInput.addEventListener('input', () => {
        blockNonceInput.value = '0'; 
        updateBlockHash();
    });
}

// Inisialisasi awal Block Simulation
document.addEventListener('DOMContentLoaded', () => {
    updateBlockHash();
});

// ===================================
// 3. Block Chain Simulation Logic
// ===================================

const chainDisplay = document.getElementById('chain-display');

// Class untuk merepresentasikan sebuah Blok
class Block {
    constructor(index, data, prevHash = '', nonce = 0, hash = '', isValid = true) {
        this.index = index;
        this.data = data;
        this.prevHash = prevHash;
        this.nonce = nonce;
        this.hash = hash;
        this.isValid = isValid; // Untuk simulasi Konsensus
    }
}

// Class untuk Blockchain
class Blockchain {
    constructor() {
        this.chain = [];
        this.createGenesisBlock();
    }

    async createGenesisBlock() {
        const data = "Genesis Block";
        const prevHash = "0000000000000000000000000000000000000000000000000000000000000000";
        let nonce = 0;
        let hash;
        
        // Mining Genesis Block (untuk memastikan hash dimulai dengan 0000)
        while (true) {
            const rawData = 0 + prevHash + data + nonce;
            hash = await calculateSHA256(rawData);
            if (hash.startsWith(difficulty)) {
                break;
            }
            nonce++;
        }
        
        const genesisBlock = new Block(0, data, prevHash, nonce, hash);
        this.chain.push(genesisBlock);
        renderChain();
    }
    
    getLatestBlock() {
        return this.chain[this.chain.length - 1];
    }
    
    async addBlock(newBlockData) {
        const latestBlock = this.getLatestBlock();
        const newBlock = new Block(
            latestBlock.index + 1,
            newBlockData.data,
            latestBlock.hash, // Previous Hash adalah Hash blok terakhir
            newBlockData.nonce,
            newBlockData.hash
        );

        this.chain.push(newBlock);
        renderChain();
        
        // Reset Block Simulation inputs
        document.getElementById('block-number').value = newBlock.index + 1;
        document.getElementById('block-prev-hash').value = newBlock.hash;
        document.getElementById('block-data').value = '';
        document.getElementById('block-nonce').value = '0';
        updateBlockHash(); 

        // Hapus tombol 'Next Block' dari Block Simulation
        const addButton = document.getElementById('add-to-chain-button');
        if(addButton) addButton.remove();
    }

    // Fungsi untuk memvalidasi seluruh rantai (untuk Konsensus)
    async isChainValid() {
        for (let i = 1; i < this.chain.length; i++) {
            const currentBlock = this.chain[i];
            const previousBlock = this.chain[i - 1];

            // 1. Cek apakah hash saat ini benar
            const rawData = currentBlock.index + currentBlock.prevHash + currentBlock.data + currentBlock.nonce;
            const calculatedHash = await calculateSHA256(rawData);

            if (currentBlock.hash !== calculatedHash) {
                currentBlock.isValid = false;
                renderChain();
                return false;
            }

            // 2. Cek apakah prevHash menunjuk ke hash yang benar
            if (currentBlock.prevHash !== previousBlock.hash) {
                currentBlock.isValid = false;
                renderChain();
                return false;
            }
            currentBlock.isValid = true;
        }
        renderChain();
        return true;
    }
}

// Inisialisasi Blockchain
const KrisnaCoin = new Blockchain();

// Fungsi untuk merender tampilan rantai blok
function renderChain() {
    if (!chainDisplay) return;

    chainDisplay.innerHTML = '';
    KrisnaCoin.chain.forEach(block => {
        const blockElement = document.createElement('div');
        // Gunakan warna merah muda (#ffcccc) jika invalid, jika tidak, pakai warna default block-card
        const validityStyle = block.isValid ? '' : 'style="background-color: #ffcccc;"'; 
        
        blockElement.className = 'block-card';
        blockElement.setAttribute('data-index', block.index);
        blockElement.innerHTML = `
            <div ${validityStyle}>
                <h3>Block ${block.index}</h3>
                <p><b>Prev Hash:</b> ${block.prevHash}</p>
                <p><b>Data:</b> <textarea rows="2" class="block-data-display" data-index="${block.index}" oninput="markInvalid(this)">${block.data}</textarea></p>
                <p><b>Nonce:</b> ${block.nonce}</p>
                <p><b>Hash:</b> ${block.hash}</p>
            </div>
        `;
        chainDisplay.appendChild(blockElement);
    });
}

// Fungsi untuk menandai blok sebagai invalid jika data diubah (untuk simulasi Konsensus)
function markInvalid(textarea) {
    const index = parseInt(textarea.getAttribute('data-index'));
    if (index === 0) return; // Jangan ubah Genesis

    const block = KrisnaCoin.chain[index];
    block.isValid = false;
    block.data = textarea.value; // Update data di objek
    renderChain();

    // Tambahkan tombol Verify di Block Chain (sesuai deskripsi Konsensus)
    if (!document.getElementById('verify-chain-button')) {
        const verifyButton = document.createElement('button');
        verifyButton.id = 'verify-chain-button';
        verifyButton.textContent = 'Verify';
        verifyButton.onclick = function() {
            KrisnaCoin.isChainValid();
        };
        document.querySelector('#blockchain .new-block-input').appendChild(verifyButton);
    }
}


// Fungsi yang dipanggil dari Block Simulation untuk menambahkan blok yang berhasil di-mine
async function addBlockToChain(blockData) {
    await KrisnaCoin.addBlock(blockData);
}

// Tambahkan tombol Mine dan Add ke Block Chain Simulation
document.addEventListener('DOMContentLoaded', () => {
    // Tombol untuk Block Chain (sesuai deskripsi 5: Masukkan data, tekan Mine, Add And Block)
    const newBlockInputDiv = document.querySelector('#blockchain .new-block-input');
    if (newBlockInputDiv) {
        const mineChainButton = document.createElement('button');
        mineChainButton.id = 'mine-chain-button';
        mineChainButton.textContent = 'Mine';
        
        const addChainButton = document.createElement('button');
        addChainButton.id = 'add-chain-button';
        addChainButton.textContent = 'Add And Block';
        addChainButton.disabled = true; // Dinonaktifkan sampai mining berhasil

        newBlockInputDiv.appendChild(mineChainButton);
        newBlockInputDiv.appendChild(addChainButton);
        
        // Listener Mining untuk Block Chain (Mirip dengan Block Simulation)
        mineChainButton.addEventListener('click', async () => {
             const data = document.getElementById('new-block-data').value;
             if (!data.trim()) {
                 alert('Masukkan data blok!');
                 return;
             }
             
             mineChainButton.disabled = true;
             mineChainButton.textContent = 'Mining...';
             addChainButton.disabled = true;
             
             const latestBlock = KrisnaCoin.getLatestBlock();
             let nonce = 0;
             let hash;

             while (true) {
                 const rawData = latestBlock.index + 1 + latestBlock.hash + data + nonce;
                 hash = await calculateSHA256(rawData);
                 
                 if (hash.startsWith(difficulty)) {
                     
                    window.minedChainBlockData = {
                        number: latestBlock.index + 1,
                        prevHash: latestBlock.hash,
                        data: data,
                        nonce: nonce,
                        hash: hash
                    };

                    alert(`Mining berhasil! Hash ditemukan dengan Nonce: ${nonce}`);
                    addChainButton.disabled = false;
                    break;
                 }
                 
                 nonce++;
                 if (nonce % 1000 === 0) {
                     await new Promise(resolve => setTimeout(resolve, 0)); 
                 }
                 if (nonce > 1000000) { 
                     alert('Gagal menemukan Nonce dalam batas percobaan.');
                     break;
                 }
             }
             
             mineChainButton.disabled = false;
             mineChainButton.textContent = 'Mine';
        });
        
        // Listener Add And Block
        addChainButton.addEventListener('click', async () => {
            if (window.minedChainBlockData) {
                await KrisnaCoin.addBlock(window.minedChainBlockData);
                document.getElementById('new-block-data').value = ''; // Kosongkan input
                addChainButton.disabled = true;
                window.minedChainBlockData = null; // Reset
            } else {
                alert('Silakan Mine terlebih dahulu.');
            }
        });
    }

});

// ===================================
// 4. ECC Signature Simulation Logic (using Web Crypto API)
// ===================================

const generateKeysButton = document.getElementById('generate-keys');
const publicKeyOutput = document.getElementById('public-key');
const privateKeyOutput = document.getElementById('private-key');
const eccMessageInput = document.getElementById('ecc-message');
const signMessageButton = document.getElementById('sign-message');
const signatureOutput = document.getElementById('signature');
const verifySignatureButton = document.getElementById('verify-signature');
const verificationStatus = document.getElementById('verification-status');

let keyPair = null;

// Mengonversi ArrayBuffer menjadi Base64 untuk menyimpan kunci
function bufferToBase64(buffer) {
    return btoa(String.fromCharCode.apply(null, new Uint8Array(buffer)));
}

// Mengonversi Base64 menjadi ArrayBuffer
function base64ToBuffer(base64) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes.buffer;
}

// Fungsi Generate Key Pair
if (generateKeysButton) {
    generateKeysButton.addEventListener('click', async () => {
        try {
            keyPair = await crypto.subtle.generateKey(
                {
                    name: "ECDSA",
                    namedCurve: "P-256", // Kurva yang umum digunakan
                },
                true, // Bisa diekstrak
                ["sign", "verify"]
            );

            // Export Public Key dan Private Key ke format jwk
            const exportedPublicKey = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
            const exportedPrivateKey = await crypto.subtle.exportKey("jwk", keyPair.privateKey);

            // Tampilkan kunci dalam bentuk JSON (agar lebih mudah dibaca)
            publicKeyOutput.value = JSON.stringify(exportedPublicKey, null, 2);
            privateKeyOutput.value = JSON.stringify(exportedPrivateKey, null, 2);

            verificationStatus.textContent = 'Key Pair berhasil dibuat.';
            verificationStatus.style.color = 'green';

        } catch (error) {
            console.error("Error generating keys:", error);
            verificationStatus.textContent = 'Gagal membuat kunci.';
            verificationStatus.style.color = 'red';
        }
    });
}

// Fungsi Sign Message
if (signMessageButton) {
    signMessageButton.addEventListener('click', async () => {
        if (!keyPair) {
            alert("Harap Generate Key Pair terlebih dahulu!");
            return;
        }

        const message = eccMessageInput.value;
        const encoder = new TextEncoder();
        const data = encoder.encode(message);

        try {
            const signature = await crypto.subtle.sign(
                { name: "ECDSA", hash: { name: "SHA-256" } },
                keyPair.privateKey,
                data
            );

            signatureOutput.value = bufferToBase64(signature);
            verificationStatus.textContent = 'Pesan berhasil ditandatangani.';
            verificationStatus.style.color = 'green';

        } catch (error) {
            verificationStatus.textContent = 'Gagal menandatangani pesan.';
            verificationStatus.style.color = 'red';
        }
    });
}

// Fungsi Verify Signature
if (verifySignatureButton) {
    verifySignatureButton.addEventListener('click', async () => {
        if (!keyPair) {
            alert("Harap Generate Key Pair terlebih dahulu!");
            return;
        }

        const message = eccMessageInput.value;
        const signatureBase64 = signatureOutput.value;

        if (!signatureBase64) {
            alert("Harap Sign Message terlebih dahulu!");
            return;
        }
        
        const encoder = new TextEncoder();
        const data = encoder.encode(message);
        const signatureBuffer = base64ToBuffer(signatureBase64);

        try {
            const isValid = await crypto.subtle.verify(
                { name: "ECDSA", hash: { name: "SHA-256" } },
                keyPair.publicKey,
                signatureBuffer,
                data
            );

            if (isValid) {
                verificationStatus.textContent = 'Signature VALID!';
                verificationStatus.style.color = 'green';
            } else {
                verificationStatus.textContent = 'Signature TIDAK VALID!';
                verificationStatus.style.color = 'red';
            }

        } catch (error) {
            verificationStatus.textContent = 'Verifikasi gagal. Pastikan kunci dan format benar.';
            verificationStatus.style.color = 'red';
        }
    });
}


// ===================================
// 5. Konsensus Simulation Logic
// ===================================

const userWallets = {
    'User A': 100,
    'User B': 100,
    'User C': 100
};
const pendingTransactions = [];
let consensusBlockData = null; // Data blok yang berhasil di mine untuk konsensus

const senderSelect = document.getElementById('sender');
const receiverSelect = document.getElementById('receiver');
const amountInput = document.getElementById('amount');
const addTransactionButton = document.getElementById('add-transaction');
const mineAllButton = document.getElementById('mine-all-transactions');
const consensusButton = document.getElementById('consensus-button');

// Mengisi pilihan user
function populateUserSelects() {
    const users = Object.keys(userWallets);
    if (senderSelect && receiverSelect) {
        senderSelect.innerHTML = users.map(user => `<option value="${user}">${user}</option>`).join('');
        receiverSelect.innerHTML = users.map(user => `<option value="${user}">${user}</option>`).join('');
    }
}

// Memperbarui tampilan saldo
function updateWalletDisplay() {
    const walletDiv = document.querySelector('.user-wallets');
    if (walletDiv) {
        walletDiv.innerHTML = '<h3>Saldo Awal (100 Koin)</h3>';
        for (const [user, balance] of Object.entries(userWallets)) {
            const p = document.createElement('p');
            p.textContent = `${user}: ${balance} Koin`;
            walletDiv.appendChild(p);
        }
        
        // Tampilkan transaksi pending
        if (pendingTransactions.length > 0) {
            const h4 = document.createElement('h4');
            h4.textContent = `Transaksi Pending (${pendingTransactions.length}):`;
            walletDiv.appendChild(h4);
            pendingTransactions.forEach(tx => {
                const p = document.createElement('p');
                p.style.fontSize = '0.9em';
                p.textContent = `  -> ${tx.sender} kirim ${tx.amount} ke ${tx.receiver}`;
                walletDiv.appendChild(p);
            });
        }
    }
}

// Logika Tambah Transaksi
if (addTransactionButton) {
    addTransactionButton.addEventListener('click', () => {
        const sender = senderSelect.value;
        const receiver = receiverSelect.value;
        const amount = parseInt(amountInput.value);

        if (sender === receiver) {
            alert('Pengirim dan Penerima tidak boleh sama.');
            return;
        }
        if (amount <= 0 || isNaN(amount)) {
            alert('Jumlah harus positif.');
            return;
        }
        if (userWallets[sender] < amount) {
            alert(`${sender} tidak memiliki saldo yang cukup (${userWallets[sender]}).`);
            return;
        }

        // Tambahkan ke transaksi pending (tidak langsung memotong saldo)
        pendingTransactions.push({ sender, receiver, amount });
        alert(`Transaksi ditambahkan ke pool: ${sender} -> ${receiver} (${amount})`);
        updateWalletDisplay();
    });
}

// Logika Mine Semua Transaksi
if (mineAllButton) {
    mineAllButton.addEventListener('click', async () => {
        if (pendingTransactions.length === 0) {
            alert('Tidak ada transaksi pending untuk di-mine.');
            return;
        }

        // 1. Dapatkan data
        const latestBlock = KrisnaCoin.getLatestBlock();
        const blockNumber = latestBlock.index + 1;
        const prevHash = latestBlock.hash;
        const data = JSON.stringify(pendingTransactions);
        
        mineAllButton.disabled = true;
        mineAllButton.textContent = 'Mining...';

        // 2. Mining
        let nonce = 0;
        let hash;
        while (true) {
            const rawData = blockNumber + prevHash + data + nonce;
            hash = await calculateSHA256(rawData);
            
            if (hash.startsWith(difficulty)) {
                
                consensusBlockData = {
                    number: blockNumber,
                    prevHash: prevHash,
                    data: data,
                    nonce: nonce,
                    hash: hash
                };
                
                alert(`Mining Transaksi berhasil! Block ${blockNumber} siap ditambahkan.`);
                
                // 3. Terapkan Transaksi ke Saldo
                pendingTransactions.forEach(tx => {
                    userWallets[tx.sender] -= tx.amount;
                    userWallets[tx.receiver] += tx.amount;
                });
                pendingTransactions.length = 0; // Kosongkan transaksi pending

                // 4. Tambahkan blok ke rantai utama
                await KrisnaCoin.addBlock(consensusBlockData);
                consensusBlockData = null; 
                
                updateWalletDisplay();
                break;
            }
            
            nonce++;
            if (nonce % 1000 === 0) { await new Promise(resolve => setTimeout(resolve, 0)); }
            if (nonce > 1000000) { alert('Gagal menemukan Nonce.'); break; }
        }
        
        mineAllButton.disabled = false;
        mineAllButton.textContent = 'Mine Semua Transaksi';
    });
}

// Logika Konsensus (Memperbaiki Invalid Block)
if (consensusButton) {
    consensusButton.addEventListener('click', async () => {
        const isValid = await KrisnaCoin.isChainValid();
        
        if (isValid) {
            alert("Rantai sudah valid. Tidak perlu konsensus.");
        } else {
            // Mencari dan memperbaiki blok yang invalid:
            let fixedCount = 0;
            const blocksToFix = KrisnaCoin.chain.filter(block => !block.isValid && block.index !== 0);
            
            if (blocksToFix.length === 0) {
                alert("Rantai diperiksa, tidak ada blok yang invalid untuk diperbaiki.");
                return;
            }

            consensusButton.disabled = true;
            consensusButton.textContent = 'Consensus (Memperbaiki...)';

            for (const currentBlock of blocksToFix) {
                const previousBlock = KrisnaCoin.chain[currentBlock.index - 1];
                let nonce = 0;
                let hash;
                
                // Mining ulang blok yang invalid
                while (true) {
                    const rawData = currentBlock.index + previousBlock.hash + currentBlock.data + nonce;
                    hash = await calculateSHA256(rawData);
                    
                    if (hash.startsWith(difficulty)) {
                        currentBlock.hash = hash;
                        currentBlock.prevHash = previousBlock.hash;
                        currentBlock.nonce = nonce;
                        currentBlock.isValid = true;
                        fixedCount++;
                        break;
                    }
                    nonce++;
                    if (nonce % 1000 === 0) { await new Promise(resolve => setTimeout(resolve, 0)); }
                    if (nonce > 1000000) { break; }
                }
            }
            
            consensusButton.disabled = false;
            consensusButton.textContent = 'Consensus (Perbaiki Invalid Block)';
            renderChain();
            
            if (fixedCount > 0) {
                alert(`Konsensus tercapai. ${fixedCount} blok berhasil diperbaiki.`);
            } else {
                 alert("Konsensus: Gagal memperbaiki blok yang invalid.");
            }
        }
    });
}

// ===================================
// 6. Logic untuk Tanggal & Waktu (Waktu Bergerak)
// ===================================

function updateDateTime() {
    const dateTimeElement = document.getElementById('current-date-time');
    if (!dateTimeElement) return;

    const now = new Date();
    
    // Opsi untuk format hari, bulan, tahun
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric', 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit', 
        hour12: false, // Gunakan format 24 jam
        timeZoneName: 'short' 
    };
    
    // Format tanggal dan waktu dalam bahasa Indonesia
    const formattedDateTime = now.toLocaleDateString('id-ID', options);

    // Menghilangkan koma dan mengubah format waktu ke (HH:MM:SS WIB)
    // Contoh: "Kamis, 5 Desember 2025 13.00.00 WIB"
    // Kita akan memisahkan tanggal dan waktu
    const parts = formattedDateTime.split(' ');
    
    // Ambil Hari, Tanggal, dan Bulan/Tahun
    let datePart = parts.slice(0, -2).join(' '); // Cth: Kamis, 5 Desember 2025

    // Ambil Waktu dan TimeZone
    let timePart = parts.slice(-2).join(' '); // Cth: 13.00.00 WIB

    // Format final: Hari, Tanggal Bulan Tahun (HH:MM:SS WIB)
    dateTimeElement.textContent = `${datePart} (${timePart})`;
}

// Panggil fungsi segera saat halaman dimuat
updateDateTime();

// Panggil fungsi setiap 1 detik (1000 milidetik) agar waktu bergerak
setInterval(updateDateTime, 1000);

// Inisialisasi Konsensus saat halaman dimuat
document.addEventListener('DOMContentLoaded', () => {
    populateUserSelects();
    updateWalletDisplay();
});