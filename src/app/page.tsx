"use client";
import { useState } from "react";
import SolanaWalletConnect from "@/components/WalletConnect";
import SolanaWalletInfo from "@/components/SolanaWalletInfo";
import ReceiverManager from "@/components/ReceiverManager";
import { Connection } from "@solana/web3.js";

export default function Page() {
  const [walletData, setWalletData] = useState<{
    provider: any;
    address: string | null;
    connection: Connection | null;
  }>({ provider: null, address: null, connection: null });

  return (
    <div className="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold mb-2"> Split Payment App</h1>

      <SolanaWalletConnect
        onConnect={({ provider, address, connection }) =>
          setWalletData({ provider, address, connection })
        }
        onDisconnect={() =>
          setWalletData({ provider: null, address: null, connection: null })
        }
      />

      <SolanaWalletInfo
        address={walletData.address}
        connection={walletData.connection}
      />

      {walletData.provider && walletData.connection && (
        <ReceiverManager
          provider={walletData.provider}
          connection={walletData.connection}
        />
      )}
    </div>
  );
}
