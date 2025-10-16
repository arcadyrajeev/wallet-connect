"use client";
import { useState } from "react";
import { Connection } from "@solana/web3.js";

interface WalletConnectProps {
  onConnect: (data: {
    provider: any;
    address: string;
    connection: Connection;
  }) => void;
  onDisconnect: () => void;
}

export default function SolanaWalletConnect({
  onConnect,
  onDisconnect,
}: WalletConnectProps) {
  const [address, setAddress] = useState<string | null>(null);
  const [provider, setProvider] = useState<any>(null);
  const [connecting, setConnecting] = useState(false);
  const [walletType, setWalletType] = useState<string | null>(null);

  // 🔹 Common connect logic
  const handleConnect = async (prov: any, name: string) => {
    try {
      setConnecting(true);
      const resp = await prov.connect();
      const addr = resp.publicKey?.toString();

      const connection = new Connection(
        "https://api.devnet.solana.com",
        "confirmed"
      );

      setProvider(prov);
      setAddress(addr);
      setWalletType(name);
      onConnect({ provider: prov, address: addr, connection });
    } catch (err: any) {
      console.error(`${name} connection failed:`, err);
      alert(err.message || `Failed to connect ${name}`);
    } finally {
      setConnecting(false);
    }
  };

  // 🦊 Connect MetaMask Solana
  const connectMetaMask = async () => {
    const eth = (window as any)?.ethereum;
    if (!eth) {
      alert("MetaMask not detected.");
      return;
    }

    try {
      // Try to request Solana Snap if not enabled
      await eth.request({
        method: "wallet_requestSnaps",
        params: { "npm:@metamask/solana-snap": {} },
      });

      const solProvider = eth.solana;
      if (!solProvider?.isMetaMaskSolana) {
        alert("MetaMask Solana Snap not detected or not approved.");
        return;
      }

      await handleConnect(solProvider, "MetaMask Solana");
    } catch (err: any) {
      console.error("MetaMask Solana connection failed:", err);
      alert(err.message || "Failed to connect MetaMask Solana");
    }
  };

  // 👻 Connect Phantom
  const connectPhantom = async () => {
    const phantom = (window as any)?.phantom?.solana;
    if (!phantom?.isPhantom) {
      alert("Phantom wallet not found. Please install Phantom.");
      return;
    }
    await handleConnect(phantom, "Phantom");
  };

  // 🔆 Connect Solflare
  const connectSolflare = async () => {
    const solflare = (window as any)?.solflare;
    if (!solflare?.isSolflare) {
      alert("Solflare wallet not found. Please install Solflare.");
      return;
    }

    try {
      await solflare.connect();
      const addr = solflare.publicKey?.toString();

      if (!addr) {
        alert("Failed to fetch Solflare wallet address.");
        return;
      }

      const connection = new Connection(
        "https://api.devnet.solana.com",
        "confirmed"
      );
      setProvider(solflare);
      setAddress(addr);
      setWalletType("Solflare");

      onConnect({ provider: solflare, address: addr, connection });
    } catch (err: any) {
      console.error("Solflare connection failed:", err);
      alert(err.message || "Failed to connect to Solflare.");
    } finally {
      setConnecting(false);
    }
  };

  // 🔒 Disconnect logic
  const disconnectWallet = async () => {
    try {
      if (provider?.isSolflare && provider.disconnect) {
        await provider.disconnect();
        provider.publicKey = null;
      }
    } catch (err) {
      console.warn("Wallet disconnect error:", err);
    } finally {
      setAddress(null);
      setProvider(null);
      setWalletType(null);
      onDisconnect();
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {!address ? (
        <>
          <div className="flex gap-3 flex-wrap justify-center">
            <button
              onClick={connectMetaMask}
              disabled={connecting}
              className="px-4 py-2 bg-orange-600 rounded-lg hover:bg-orange-700 disabled:bg-gray-600"
            >
              {connecting && walletType === "MetaMask Solana"
                ? "Connecting..."
                : "Connect MetaMask"}
            </button>

            <button
              onClick={connectPhantom}
              disabled={connecting}
              className="px-4 py-2 bg-purple-600 rounded-lg hover:bg-purple-700 disabled:bg-gray-600"
            >
              {connecting && walletType === "Phantom"
                ? "Connecting..."
                : "Connect Phantom"}
            </button>

            <button
              onClick={connectSolflare}
              disabled={connecting}
              className="px-4 py-2 bg-yellow-500 text-black rounded-lg hover:bg-yellow-400 disabled:bg-gray-600"
            >
              {connecting && walletType === "Solflare"
                ? "Connecting..."
                : "Connect Solflare"}
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center">
          <p className="text-sm text-gray-300 mb-2">
            ✅ Connected with {walletType}
          </p>
          <p className="text-xs text-gray-400 break-all">{address}</p>

          <button
            onClick={disconnectWallet}
            className="mt-4 px-4 py-2 bg-red-600 rounded-lg hover:bg-red-700"
          >
            Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
