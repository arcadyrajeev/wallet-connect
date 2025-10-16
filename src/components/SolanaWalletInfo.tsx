"use client";
import { useEffect, useState } from "react";
import { Connection, PublicKey } from "@solana/web3.js";
import { Copy } from "lucide-react";

interface WalletInfoProps {
  address: string | null;
  connection: Connection | null;
  walletType?: string | null;
}

export default function SolanaWalletInfo({
  address,
  connection,
  walletType,
}: WalletInfoProps) {
  const [balance, setBalance] = useState<number | null>(null);
  const [network, setNetwork] = useState("Devnet");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  // 🪙 Fetch wallet balance
  const fetchBalance = async () => {
    if (address && connection) {
      try {
        setLoading(true);
        const lamports = await connection.getBalance(new PublicKey(address));
        setBalance(lamports / 1_000_000_000);
      } catch (err) {
        console.error("Error fetching balance:", err);
      } finally {
        setLoading(false);
      }
    }
  };

  // Fetch balance on load + every 15 seconds
  useEffect(() => {
    fetchBalance();
    const interval = setInterval(fetchBalance, 15000);
    return () => clearInterval(interval);
  }, [address, connection]);

  // Copy wallet address to clipboard
  const copyAddress = async () => {
    if (address) {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!address)
    return (
      <div className="p-4 text-center text-gray-400 border border-gray-700 rounded-lg w-full max-w-md">
        Connect a wallet to view details.
      </div>
    );

  return (
    <div className="p-4 border border-gray-800 rounded-lg bg-gray-900 text-sm w-full max-w-md space-y-3">
      {/* Network */}
      <div className="flex justify-between items-center">
        <p className="text-gray-400">
          Network: <span className="text-white font-medium">{network}</span>
        </p>
        {walletType && (
          <span className="text-xs bg-emerald-600 px-2 py-0.5 rounded-full">
            {walletType}
          </span>
        )}
      </div>

      {/* Address */}
      <div>
        <p className="text-gray-400 mb-1">Address:</p>
        <div className="flex items-center gap-2">
          <p className="break-all text-emerald-400 text-xs flex-1">{address}</p>
          <button
            onClick={copyAddress}
            className="text-gray-400 hover:text-white transition"
            title="Copy address"
          >
            <Copy size={14} />
          </button>
          {copied && <span className="text-emerald-500 text-xs">Copied!</span>}
        </div>
      </div>

      {/* Balance */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-400 mb-1">Balance:</p>
          <p className="text-white text-lg font-bold">
            {balance !== null ? `${balance.toFixed(4)} SOL` : "Loading..."}
          </p>
        </div>

        <button
          onClick={fetchBalance}
          disabled={loading}
          className={`px-3 py-1 text-xs rounded-lg border border-gray-700 ${
            loading
              ? "bg-gray-700 text-gray-400 cursor-not-allowed"
              : "hover:bg-gray-800 text-gray-300"
          }`}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>
    </div>
  );
}
