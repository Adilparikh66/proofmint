import { useState } from "react";
import {
  ConnectButton,
  useCurrentAccount,
  useSignAndExecuteTransaction,
  useSuiClient,
} from "@mysten/dapp-kit";
import { Transaction } from "@mysten/sui/transactions";
import { PACKAGE_ID, REGISTRY_ID, CLOCK_ID } from "./constants";
import { uploadToWalrus, walrusUrl, sha256 } from "./walrus";

type Tab = "notarize" | "verify";

export default function App() {
  const [tab, setTab] = useState<Tab>("notarize");
  return (
    <div className="wrap">
      <header>
        <div className="brand">
          ProofMint <span className="dot" /> <small>provenance on Sui + Walrus</small>
        </div>
        <ConnectButton />
      </header>

      <nav className="tabs">
        <button className={tab === "notarize" ? "on" : ""} onClick={() => setTab("notarize")}>
          Notarize
        </button>
        <button className={tab === "verify" ? "on" : ""} onClick={() => setTab("verify")}>
          Verify
        </button>
      </nav>

      {tab === "notarize" ? <Notarize /> : <Verify />}

      <footer>
        Files are stored on Walrus testnet. The SHA-256 hash + blob id are
        registered on Sui testnet. Both are free.
      </footer>
    </div>
  );
}

function Notarize() {
  const account = useCurrentAccount();
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<{ digest: string; blobId: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    if (!account) return setStatus("Connect a wallet first.");
    if (!file) return setStatus("Choose a file.");
    if (!title.trim()) return setStatus("Give it a title.");

    try {
      setBusy(true);
      setResult(null);

      setStatus("Hashing file…");
      const buf = await file.arrayBuffer();
      const { bytes, hex } = await sha256(buf);

      setStatus("Uploading to Walrus…");
      const { blobId } = await uploadToWalrus(file);

      setStatus("Waiting for wallet signature…");
      const tx = new Transaction();
      tx.moveCall({
        target: `${PACKAGE_ID}::provenance::notarize`,
        arguments: [
          tx.object(REGISTRY_ID),
          tx.pure.string(title.trim()),
          tx.pure.vector("u8", Array.from(bytes)),
          tx.pure.string(blobId),
          tx.object(CLOCK_ID),
        ],
      });

      const res = await signAndExecute({ transaction: tx });
      setResult({ digest: res.digest, blobId });
      setStatus("Notarized ✓  hash " + hex.slice(0, 16) + "…");
    } catch (e: any) {
      setStatus("Error: " + (e?.message ?? String(e)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <h2>Register a new file</h2>
      <label>Title</label>
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="My original photo" />

      <label>File</label>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />

      <button className="primary" disabled={busy} onClick={run}>
        {busy ? "Working…" : "Notarize"}
      </button>

      {status && <p className="status">{status}</p>}

      {result && (
        <div className="ok">
          <div>
            Stored file:{" "}
            <a href={walrusUrl(result.blobId)} target="_blank" rel="noreferrer">
              open on Walrus
            </a>
          </div>
          <div className="mono">tx: {result.digest}</div>
        </div>
      )}
    </section>
  );
}

function Verify() {
  const client = useSuiClient();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [hex, setHex] = useState("");
  const [registered, setRegistered] = useState<boolean | null>(null);

  async function run() {
    if (!file) return setStatus("Choose a file to check.");
    try {
      setStatus("Hashing…");
      const buf = await file.arrayBuffer();
      const { bytes, hex } = await sha256(buf);
      setHex(hex);

      setStatus("Checking the registry…");
      const tx = new Transaction();
      tx.moveCall({
        target: `${PACKAGE_ID}::provenance::is_registered`,
        arguments: [tx.object(REGISTRY_ID), tx.pure.vector("u8", Array.from(bytes))],
      });

      // is_registered is a read-only function: simulate it, don't pay gas.
      const r = await client.devInspectTransactionBlock({
        sender: "0x0000000000000000000000000000000000000000000000000000000000000000",
        transactionBlock: tx,
      });
      const ret = r.results?.[0]?.returnValues?.[0]?.[0];
      const isReg = Array.isArray(ret) && ret[0] === 1;
      setRegistered(isReg);
      setStatus(isReg ? "Match found — this file is notarized." : "No record — this file is not notarized.");
    } catch (e: any) {
      setStatus("Error: " + (e?.message ?? String(e)));
    }
  }

  return (
    <section className="card">
      <h2>Verify a file</h2>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      <button className="primary" onClick={run}>Check</button>
      {hex && <p className="mono small">sha-256: {hex}</p>}
      {status && <p className="status">{status}</p>}
      {registered !== null && (
        <p className={registered ? "badge yes" : "badge no"}>
          {registered ? "Notarized" : "Not found"}
        </p>
      )}
    </section>
  );
}
