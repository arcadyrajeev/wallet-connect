"use client";
import { useState, useEffect } from "react";
import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
} from "@solana/web3.js";

interface Receiver {
  address: string;
  amount: number;
}

interface ReceiverManagerProps {
  provider: any; // wallet provider (Phantom, Solflare, etc.)
  connection: Connection | null;
  onChange?: (data: {
    mode: "equal" | "manual";
    totalAmount: number;
    receivers: Receiver[];
  }) => void;
}

export default function ReceiverManager({
  provider,
  connection,
  onChange,
}: ReceiverManagerProps) {
  const [mode, setMode] = useState<"equal" | "manual">("equal");
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [totalInput, setTotalInput] = useState<string>(""); // <-- new raw input tracker
  const [receivers, setReceivers] = useState<
    { address: string; amount: number; amountInput: string }[]
  >([{ address: "", amount: 0, amountInput: "" }]);

  const [status, setStatus] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [txSig, setTxSig] = useState<string | null>(null);

  const isValidAddress = (addr: string) => {
    try {
      new PublicKey(addr);
      return true;
    } catch {
      return false;
    }
  };

  const removeReceiver = (index: number) =>
    setReceivers(receivers.filter((_, i) => i !== index));

  const addReceiver = () =>
    setReceivers([...receivers, { address: "", amount: 0, amountInput: "" }]);

  const updateReceiver = (
    index: number,
    key: keyof Receiver | "amountInput",
    value: string
  ) => {
    const updated = [...receivers];
    const target = updated[index];

    if (key === "amount" || key === "amountInput") {
      // Allow floats like ".", "1.", "0.5"
      target.amountInput = value;
      if (/^\d*\.?\d*$/.test(value) && value !== "" && value !== ".") {
        target.amount = parseFloat(value);
      } else if (value === "" || value === ".") {
        target.amount = 0;
      }
    } else {
      (target as any)[key] = value;
    }

    setReceivers(updated);
  };

  const getEqualAmounts = () => {
    if (receivers.length === 0) return [];
    const per = totalAmount / receivers.length;
    return receivers.map(() => Number(per.toFixed(9)));
  };

  useEffect(() => {
    const equalized =
      mode === "equal"
        ? receivers.map((r, i) => ({ ...r, amount: getEqualAmounts()[i] }))
        : receivers;
    onChange?.({ mode, totalAmount, receivers: equalized });
  }, [mode, totalAmount, receivers]);

  // 💸 Send Transaction
  const sendTransaction = async () => {
    if (!provider || !connection) return alert("Wallet not connected.");
    if (totalAmount <= 0) return alert("Enter a valid total amount.");
    const validReceivers = receivers.filter((r) => isValidAddress(r.address));
    if (validReceivers.length === 0)
      return alert("No valid receiver addresses found.");

    try {
      setSending(true);
      setStatus("⏳ Preparing transaction...");
      setTxSig(null);

      const fromPubkey = new PublicKey(provider.publicKey);
      const tx = new Transaction();

      let shareLamports: bigint[] = [];
      const totalLamports = BigInt(Math.floor(totalAmount * 1_000_000_000));

      if (mode === "equal") {
        const per = totalLamports / BigInt(validReceivers.length);
        const remainder = totalLamports % BigInt(validReceivers.length);
        shareLamports = Array(validReceivers.length).fill(per);
        for (let i = 0; i < Number(remainder); i++) shareLamports[i]++;
      } else {
        shareLamports = validReceivers.map((r) =>
          BigInt(Math.floor(r.amount * 1_000_000_000))
        );
      }

      validReceivers.forEach((r, i) => {
        tx.add(
          SystemProgram.transfer({
            fromPubkey,
            toPubkey: new PublicKey(r.address),
            lamports: Number(shareLamports[i]),
          })
        );
      });

      tx.feePayer = fromPubkey;
      tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;

      setStatus("🔏 Requesting signature...");
      let signature: string;

      if (provider.signAndSendTransaction) {
        const result = await provider.signAndSendTransaction(tx);
        signature = result.signature || result;
      } else if (provider.signTransaction) {
        const signedTx = await provider.signTransaction(tx);
        const rawTx = signedTx.serialize();
        signature = await connection.sendRawTransaction(rawTx);
      } else {
        throw new Error("Provider cannot sign transactions.");
      }

      setStatus("✅ Transaction sent, awaiting confirmation...");
      await connection.confirmTransaction(signature, "confirmed");

      setTxSig(signature);
      setStatus(" Transaction confirmed!");
    } catch (err: any) {
      console.error("Transaction error:", err);
      setStatus(`❌ ${err.message || "Transaction failed"}`);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-4 bg-gray-900 text-white rounded-lg border border-gray-800 w-full max-w-2xl">
      <h2 className="text-lg font-bold mb-4">Receiver Manager</h2>

      {/* Mode selector */}
      <div className="flex gap-4 mb-4">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            value="equal"
            checked={mode === "equal"}
            onChange={() => setMode("equal")}
          />
          <span>Equal Split</span>
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            value="manual"
            checked={mode === "manual"}
            onChange={() => setMode("manual")}
          />
          <span>Manual Amounts</span>
        </label>
      </div>

      {/* Total amount input */}
      {/* Total amount input */}
      <div className="mb-4">
        <label className="block text-sm text-gray-400 mb-1">
          Total Amount (SOL)
        </label>
        <input
          inputMode="decimal"
          pattern="[0-9]*[.,]?[0-9]*"
          value={totalInput}
          onChange={(e) => {
            const value = e.target.value;
            setTotalInput(value);

            // Only update numeric state if it's a valid float
            if (/^\d*\.?\d*$/.test(value) && value !== "" && value !== ".") {
              setTotalAmount(parseFloat(value));
            } else if (value === "" || value === ".") {
              setTotalAmount(0);
            }
          }}
          placeholder="Enter total amount (e.g. 2.5)"
          className="w-full p-2 text-white rounded bg-gray-800 border border-gray-700 appearance-none focus:ring-2 focus:ring-emerald-500"
          style={{
            MozAppearance: "textfield",
          }}
          onWheel={(e) => (e.target as HTMLInputElement).blur()} // prevent scroll input change
        />
      </div>

      {/* Receiver list */}
      <div className="space-y-3">
        {receivers.map((r, i) => (
          <div
            key={i}
            className="p-3 border border-gray-700 rounded-md flex flex-col sm:flex-row gap-2 items-start sm:items-center"
          >
            <input
              value={r.address}
              onChange={(e) => updateReceiver(i, "address", e.target.value)}
              placeholder="Receiver address"
              className="flex-1 p-2 rounded text-white bg-gray-800 border border-gray-700"
            />
            {mode === "manual" && (
              <input
                inputMode="decimal"
                pattern="[0-9]*[.,]?[0-9]*"
                value={r.amountInput}
                onChange={(e) =>
                  updateReceiver(i, "amountInput", e.target.value)
                }
                placeholder="Amount (SOL)"
                className="w-32 p-2 rounded text-white bg-gray-800 border border-gray-700"
                onWheel={(e) => (e.target as HTMLInputElement).blur()} // prevent scroll adjustment
              />
            )}
            <button
              onClick={() => removeReceiver(i)}
              className="text-red-400 hover:text-red-500 ml-2"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center mt-4">
        <button
          onClick={addReceiver}
          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 rounded text-sm"
        >
          + Add Receiver
        </button>
        <p className="text-sm text-gray-400">
          {receivers.filter((r) => isValidAddress(r.address)).length} valid
          addresses
        </p>
      </div>

      {/* Send button */}
      <button
        onClick={sendTransaction}
        disabled={sending}
        className={`w-full mt-6 py-2 rounded-lg font-semibold ${
          sending
            ? "bg-gray-600 cursor-not-allowed"
            : "bg-blue-600 hover:bg-blue-700"
        }`}
      >
        {sending ? "Sending..." : "Send Transaction"}
      </button>

      {status && <p className="mt-3 text-sm text-gray-300">{status}</p>}
      {txSig && (
        <a
          href={`https://explorer.solana.com/tx/${txSig}?cluster=devnet`}
          target="_blank"
          rel="noreferrer"
          className="block mt-2 text-emerald-400 text-sm underline"
        >
          View on Solana Explorer
        </a>
      )}
    </div>
  );
}
