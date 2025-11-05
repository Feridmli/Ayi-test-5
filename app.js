let provider;
let signer;
let userAddress;
let contract;

const CONTRACT_ADDRESS = "SENIN_KONTRAKT_ADRESIN"; // buraya smart contract adresi
const ABI = [
  "function mint(uint256 quantity) external payable",
  "function maxPerWallet() view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
  "function totalSupply() view returns (uint256)",
  "function MAX_SUPPLY() view returns (uint256)",
  "function mintPrice() view returns (uint256)"
];

const connectBtn = document.getElementById("connectBtn");
const mintBtn = document.getElementById("mintBtn");
const statusEl = document.getElementById("status");
const totalSupplyEl = document.getElementById("totalSupply");

// Web3Modal + WalletConnect setup
const providerOptions = {
  walletconnect: {
    package: WalletConnectProvider,
    options: {
      infuraId: "9bc33f89bb734386a357cccc561fae13" // Sənin Infura Key
    }
  }
};

const web3Modal = new Web3Modal.default({
  cacheProvider: true,
  providerOptions
});

// Wallet connect funksiyası
async function connectWallet() {
  try {
    const instance = await web3Modal.connect();
    provider = new ethers.providers.Web3Provider(instance);
    signer = provider.getSigner();
    userAddress = await signer.getAddress();

    // Connect düyməsini gizlət, cüzdan ünvanını göstər
    connectBtn.style.display = "none";
    statusEl.textContent = `Connected: ${userAddress.substring(0,6)}...${userAddress.slice(-4)}`;

    contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
    await updateTotalSupply();
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Connection failed";
  }
}

// Mint funksiyası
async function mintNFT() {
  if (!signer) {
    alert("Connect your wallet first!");
    return;
  }

  try {
    const [maxPerWallet, userBalance, totalSupply, maxSupply, mintPrice] = await Promise.all([
      contract.maxPerWallet(),
      contract.balanceOf(userAddress),
      contract.totalSupply(),
      contract.MAX_SUPPLY(),
      contract.mintPrice()
    ]);

    const availableToMint = Math.min(maxPerWallet - userBalance, maxSupply - totalSupply);
    if (availableToMint <= 0) {
      statusEl.textContent = "You cannot mint more NFTs";
      return;
    }

    statusEl.textContent = `Minting ${availableToMint} NFT(s)...`;
    mintBtn.disabled = true;

    const tx = await contract.mint(availableToMint, { value: mintPrice.mul(availableToMint) });
    await tx.wait();

    statusEl.textContent = `Successfully minted ${availableToMint} NFT(s)!`;
    mintBtn.disabled = false;
    await updateTotalSupply();
  } catch (err) {
    console.error(err);
    statusEl.textContent = "Mint failed. See console.";
    mintBtn.disabled = false;
  }
}

// Total supply göstəricisi
async function updateTotalSupply() {
  if (!contract) return;
  try {
    const [totalSupply, maxSupply] = await Promise.all([
      contract.totalSupply(),
      contract.MAX_SUPPLY()
    ]);
    totalSupplyEl.textContent = `${totalSupply} / ${maxSupply} minted`;
  } catch (err) {
    console.error(err);
    totalSupplyEl.textContent = "Supply info not available";
  }
}

// Event listener-lər
connectBtn.addEventListener("click", connectWallet);
mintBtn.addEventListener("click", mintNFT);

// Auto connect (cached provider)
window.addEventListener("load", async () => {
  if (web3Modal.cachedProvider) {
    await connectWallet();
  }
});