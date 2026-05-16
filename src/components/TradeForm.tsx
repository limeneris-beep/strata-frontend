// Trade form — Buy/Sell tabs, Market/Limit/More, slider, % buttons, preview

import { useState, useCallback, useEffect } from "react";
import { useWallet, useConnection } from "@solana/wallet-adapter-react";
import { Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { useWalletStore, useTradeFormStore } from "@/store";
import { placeOrderIx, initUserAccountIx } from "@/lib/ix";
import { findUserAccountPda, findOrderPda } from "@/lib/pdas";
import { toAtomicPrice, toAtomicBaseSize, fmtAtomic } from "@/lib/utils";
import { Side, OrderType, TICK_SIZE, BASE_DECIMALS, QUOTE_DECIMALS } from "@/lib/constants";

const PCT_BUTTONS = [25, 50, 75];
const PCT_MAX = 100;

export function TradeForm() {
  const wallet = useWallet();
  const { connection } = useConnection();
  const ua = useWalletStore((s) => s.userAccount);
  const selectedPrice = useTradeFormStore((s) => s.selectedPrice);
  const setSelectedPrice = useTradeFormStore((s) => s.setSelectedPrice);

  const [side, setSide] = useState<Side>(Side.Buy);
  const [orderType, setOrderType] = useState<OrderType>(OrderType.Gtc);
  const [price, setPrice] = useState("");
  const [size, setSize] = useState("");
  const [sliderPct, setSliderPct] = useState(0);
  const [sliding, setSliding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [txSig, setTxSig] = useState<string | null>(null);

  // Click-to-fill from order book
  useEffect(() => {
    if (selectedPrice != null && orderType !== OrderType.Ioc) {
      setPrice(selectedPrice.toString());
      setSelectedPrice(null);
    }
  }, [selectedPrice, orderType, setSelectedPrice]);

  const placeOrder = useCallback(async () => {
    if (!wallet.publicKey || !wallet.signTransaction) return;
    setError(null);
    setTxSig(null);
    setSubmitting(true);

    try {
      const atomicPrice = toAtomicPrice(parseFloat(price));
      const atomicSize = toAtomicBaseSize(parseFloat(size));

      if (orderType !== OrderType.Ioc && atomicPrice % BigInt(TICK_SIZE) !== 0n) {
        setError(`Tick size: $${(TICK_SIZE / 1_000_000).toFixed(2)}`);
        setSubmitting(false);
        return;
      }

      const [userAccount] = findUserAccountPda(wallet.publicKey);
      let bump: number;
      let nextNonce: bigint;

      if (!ua?.exists) {
        const [_, b] = findUserAccountPda(wallet.publicKey);
        bump = b;
        const initTx = new Transaction().add(
          initUserAccountIx(wallet.publicKey, userAccount, bump)
        );
        const signed = await wallet.signTransaction(initTx);
        await sendAndConfirmTransaction(connection, signed, []);
        nextNonce = 0n;
      } else {
        bump = ua.bump;
        nextNonce = ua.nextOrderNonce;
      }

      const slot = await connection.getSlot();
      const expirySlot = BigInt(slot) + 86_400n;
      const [orderPda, orderBump] = findOrderPda(wallet.publicKey, nextNonce);

      const tx = new Transaction().add(
        placeOrderIx(wallet.publicKey, userAccount, orderPda, orderBump, side, orderType, atomicPrice, atomicSize, expirySlot)
      );
      const signed = await wallet.signTransaction(tx);
      const sig = await sendAndConfirmTransaction(connection, signed, []);
      setTxSig(sig);
    } catch (err: any) {
      setError(err.message ?? "Failed");
    } finally {
      setSubmitting(false);
    }
  }, [wallet, connection, ua, side, orderType, price, size]);

  const canSubmit = wallet.connected && size && (orderType === OrderType.Ioc || price) && !submitting;

  // Balances
  const availableBase = ua?.exists ? Number(fmtAtomic(ua.baseBalance, BASE_DECIMALS)) : 0;
  const availableQuote = ua?.exists ? Number(fmtAtomic(ua.quoteBalance, QUOTE_DECIMALS)) : 0;
  const maxByBalance = side === Side.Buy
    ? (parseFloat(price) > 0 ? availableQuote / parseFloat(price) : 0)
    : availableBase;

  // Order preview
  const priceNum = parseFloat(price) || 0;
  const sizeNum = parseFloat(size) || 0;
  const estimatedCost = priceNum * sizeNum;
  const feeEstimate = estimatedCost * 0.001;

  // Slider sync
  const handleSlider = (pct: number) => {
    setSliderPct(pct);
    const amt = (maxByBalance * pct) / 100;
    if (amt > 0) setSize(amt.toFixed(2));
  };

  return (
    <div className="trade-form">
      {/* Buy / Sell tabs */}
      <div className="trade-side-tabs">
        <button
          className={`trade-side-tab ${side === Side.Buy ? "buy-active" : ""}`}
          onClick={() => setSide(Side.Buy)}
        >
          Buy
        </button>
        <button
          className={`trade-side-tab ${side === Side.Sell ? "sell-active" : ""}`}
          onClick={() => setSide(Side.Sell)}
        >
          Sell
        </button>
      </div>

      {/* Order type row */}
      <div className="trade-type-row">
        <button
          className={`trade-type-btn ${orderType === OrderType.Ioc ? "active" : ""}`}
          onClick={() => setOrderType(OrderType.Ioc)}
        >
          Market
        </button>
        <button
          className={`trade-type-btn ${orderType === OrderType.Gtc ? "active" : ""}`}
          onClick={() => setOrderType(OrderType.Gtc)}
        >
          Limit
        </button>
        <button className="trade-type-btn more">
          More
          <svg viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 1l4 4 4-4" /></svg>
        </button>
      </div>

      {/* Price input (hidden for Market) */}
      {orderType !== OrderType.Ioc && (
        <div className="trade-input-group">
          <div className="trade-input-label">
            <span>Price</span>
            <span>USDC</span>
          </div>
          <div className="trade-input-wrapper">
            <input
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
            />
          </div>
        </div>
      )}

      {/* Size input */}
      <div className="trade-input-group">
        <div className="trade-input-label">
          <span>Size</span>
          <span>Available {side === Side.Buy ? availableQuote.toFixed(2) + " USDC" : availableBase.toFixed(2) + " SOL"}</span>
        </div>
        <div className="trade-input-wrapper">
          <input
            type="number"
            step="0.1"
            value={size}
            onChange={(e) => {
              setSize(e.target.value);
              const pct = maxByBalance > 0 ? (parseFloat(e.target.value) / maxByBalance) * 100 : 0;
              setSliderPct(Math.min(pct, 100));
            }}
            placeholder="0.00"
          />
          <div className="trade-input-suffix">{side === Side.Buy ? "SOL" : "SOL"}</div>
        </div>
      </div>

      {/* Slider */}
      <div className="trade-slider" onMouseUp={() => setSliding(false)} onTouchEnd={() => setSliding(false)}>
        <div className={`trade-slider-fill ${side === Side.Buy ? "buy" : "sell"}`} style={{ width: `${Math.min(sliderPct, 100)}%` }} />
        {sliding && (
        <div className="trade-slider-tooltip" style={{ left: `${Math.min(sliderPct, 100)}%` }}>
          {Math.round(sliderPct)}%
        </div>
        )}
        <input
          type="range"
          min="0"
          max="100"
          value={sliderPct}
          onChange={(e) => handleSlider(Number(e.target.value))}
          onMouseDown={() => setSliding(true)}
          onTouchStart={() => setSliding(true)}
        />
      </div>

      {/* % buttons */}
      <div className="trade-pct-buttons">
        {PCT_BUTTONS.map((pct) => (
          <button key={pct} className="trade-pct-btn" onClick={() => handleSlider(pct)}>
            {pct}%
          </button>
        ))}
        <button className="trade-pct-btn" onClick={() => handleSlider(PCT_MAX)}>
          Max
        </button>
      </div>

      {/* Submit */}
      <button
        className={`trade-submit-btn ${side === Side.Buy ? "buy" : "sell"}`}
        onClick={placeOrder}
        disabled={!canSubmit}
      >
        {submitting ? "Placing..." : side === Side.Buy ? "Buy SOL" : "Sell SOL"}
      </button>

      {/* Order preview */}
      {(sizeNum > 0 && (orderType === OrderType.Ioc || priceNum > 0)) && (
        <div className="trade-preview">
          <div className="trade-preview-row">
            <span className="trade-preview-label">Order Value</span>
            <span className="trade-preview-value">${estimatedCost.toFixed(2)}</span>
          </div>
          <div className="trade-preview-row">
            <span className="trade-preview-label">Fee</span>
            <span className="trade-preview-value">${feeEstimate.toFixed(4)}</span>
          </div>
          <div className="trade-preview-row">
            <span className="trade-preview-label">You receive</span>
            <span className="trade-preview-value">{side === Side.Buy ? sizeNum.toFixed(2) + " SOL" : estimatedCost.toFixed(2) + " USDC"}</span>
          </div>
        </div>
      )}

      {/* Status */}
      {error && <div className="trade-error">{error}</div>}
      {txSig && (
        <div className="trade-success">
          <span style={{ color: "var(--green)" }}>✓</span>{" "}
          <a href={`https://explorer.solana.com/tx/${txSig}?cluster=devnet`} target="_blank" rel="noreferrer">View transaction</a>
        </div>
      )}
    </div>
  );
}
