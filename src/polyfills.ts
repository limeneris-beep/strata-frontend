// Polyfills for Solana web3.js in browser
import { Buffer } from "buffer";

// @ts-ignore
window.Buffer = Buffer;
// @ts-ignore
window.global = window;
