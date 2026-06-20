# ProofMint — content provenance on Sui + Walrus

A small, finishable hackathon project for **Sui Overflow 2026** (Walrus track).

**What it does:** a creator uploads a file (photo, video, document, song,
dataset) to Walrus, the app fingerprints it with SHA-256 in the browser, and
registers `{hash, walrus_blob_id, title, timestamp}` on Sui. They get an owned,
transferable `Proof` object. Anyone can later drop in a file and instantly check
whether it was notarized, by whom, and when.

**Why it matters (the pitch):** in 2026 it's trivial to fake a photo or video.
ProofMint is "content credentials for everyone" — a public, censorship-resistant
record that a piece of media existed and who registered it first. The original
file itself lives on Walrus, so the proof is verifiable, not just a dangling
hash.

---

## Why this idea is a good bet

- **Walrus is the headline sponsor** this year and has a dedicated ~$70K pool,
  so a focused, polished Walrus app gets strong judge attention with fewer
  elite competitors than the crowded DeFi/AI tracks.
- **It's actually finishable solo and for free** — Sui testnet and Walrus
  testnet are both free; frontend hosting is free.
- **It demos in 30 seconds** — upload a file, see it notarized; try to register
  the same file from another wallet, watch it get rejected; verify any file.
  Judges remember demos that *work*.
- **Real use case + real Sui integration** — the two things Sui Overflow 2026
  explicitly says it rewards ("real-world use cases", "strong execution").

> Pick the **Walrus** track when you submit. You may only enter one track.

---

## What's in this folder

```
proofmint/
├── demo.html                  ← open this first (no install, no wallet)
├── move/
│   ├── Move.toml
│   └── sources/provenance.move ← the smart contract
└── frontend/                  ← the full dApp (React + Vite + Sui dApp Kit)
    ├── index.html
    ├── package.json
    └── src/{main,App}.tsx, walrus.ts, constants.ts, styles.css
```

---

## 0. See the core working in 60 seconds

Double-click **`demo.html`** (or, better, serve it: `npx serve .` then open the
URL). Pick any file → it hashes it and uploads to Walrus testnet → you get a
blob id and a link to the stored file. No wallet needed. This is proof the hard
parts work before you wire up the chain.

> If the browser blocks the request with a CORS error, serve the file from a
> local web server instead of opening it directly, or just use the full app.

---

## 1. Install the tools

You need the **Sui CLI** and the **Walrus CLI** (Walrus CLI is optional but
handy). Easiest path:

```bash
# Sui CLI — see https://docs.sui.io/guides/developer/getting-started/sui-install
# (Homebrew on mac/Linux):
brew install sui

# Node 20+ for the frontend
node -v
```

Verify: `sui --version`.

---

## 2. Create a wallet and get free testnet tokens

```bash
sui client                       # follow prompts; pick testnet fullnode
sui client new-address ed25519   # if you don't have one yet
sui client active-address

# free test SUI for gas:
sui client faucet
```

You do **not** need WAL tokens for this project, because the app uploads through
Walrus's free public **testnet publisher** (it pays storage for you). That's the
whole reason the demo is free.

---

## 3. Build the smart contract

```bash
cd move
sui move build
```

If `edition = "2024.beta"` errors, change it to `2024` in `Move.toml` and
rebuild. If the framework dependency errors, delete the `[dependencies]` block
(recent Sui CLIs bundle the framework).

---

## 4. Publish it to testnet

```bash
sui client publish --gas-budget 100000000
```

From the output, copy two things:

1. **Package ID** — under "Published Objects".
2. **Registry object ID** — under "Created Objects", the one whose type ends in
   `::provenance::Registry`. It's a *shared* object.

Paste both into `frontend/src/constants.ts`:

```ts
export const PACKAGE_ID  = "0x...";   // package id
export const REGISTRY_ID = "0x...";   // Registry shared object id
```

---

## 5. Run the full app

```bash
cd ../frontend
npm install
npm run dev
```

Open the printed localhost URL, connect a Sui wallet (e.g. the Slush / Sui
Wallet browser extension set to **testnet**), and:

- **Notarize tab:** title + file → uploads to Walrus, then your wallet signs one
  transaction that records the hash on-chain. You now own a `Proof`.
- **Verify tab:** drop any file → it tells you whether that exact file is
  registered (this is a free read, no gas, no signature).

Try notarizing the same file twice — the second attempt aborts with
`EAlreadyRegistered`. That "it actually enforces first-come ownership" moment is
your demo highlight.

---

## 6. How the on-chain part works

`provenance.move` has three moving pieces:

- A shared **`Registry`** with a `Table<hash → proof id>` so a file can only be
  claimed once, plus a running `total`.
- An owned **`Proof`** object (creator, title, hash, walrus blob id, timestamp)
  that's transferable — you could sell or gift provenance.
- A **`Notarized` event** emitted on every registration, so you can build a live
  "recently notarized" feed by querying events (a nice extra for the demo).

`notarize` is the only `entry` function. `is_registered` / `total` are read-only
and the frontend calls them via `devInspect` (free simulation).

---

## 7. Turn this from "works" into "wins"

A working base is table stakes. Spend your remaining time on 2–3 of these — each
is a real differentiator judges reward:

1. **Live feed** — query `Notarized` events and show the latest registrations
   with thumbnails pulled from Walrus. Makes the app feel alive on stage.
2. **Shareable verify links** — `/verify/<hash>` pages so a creator can post
   "here's proof I made this." This is the viral loop.
3. **Walrus Sites deploy** — host the frontend *itself* on Walrus so the whole
   app is decentralized. This scores big with the Walrus judges specifically.
4. **C2PA / EXIF angle** — read camera metadata and notarize it alongside the
   hash to strengthen the "this is an original capture" story.
5. **Transfer / licensing** — a button to transfer a `Proof` to another address,
   showing provenance can change hands.

Don't do all five. Do the demo flow flawlessly, then add the live feed +
Walrus Sites hosting. Depth beats breadth.

---

## 8. Submitting to Sui Overflow 2026

Hackathon window is **May–August 2026** and registration is open. Confirm the
exact submission deadline and demo-day dates in the official handbook and portal
before you plan your week (links below) — the public pages still show some
leftover 2025 dates, so trust the handbook/portal.

Checklist most Sui Overflow submissions need:

- [ ] **Register** on the DeepSurge portal and **join the Telegram/Discord**
      (mentors + announcements live there).
- [ ] **Public GitHub repo** with this code + a clear README (you have one).
- [ ] **A 2–4 minute demo video** — screen-record the upload → notarize →
      reject-duplicate → verify flow, narrate the problem in the first 15s.
- [ ] **Short written summary**: problem, what you built, how it uses Sui +
      Walrus, what's next. Lead with the deepfake/authenticity problem.
- [ ] **Live testnet deployment** + the package id, so judges can try it.
- [ ] **Pick the Walrus track.** One track only.
- [ ] If you're a current university student, you're also eligible for the
      **University Award** ($2,500 ×10) automatically — mention your status.

### Judging — what actually moves the needle
Past Sui Overflow judging weighs: working product, technical merit, creativity,
**real Sui integration**, and real-world usefulness. Translation:
- Make sure it runs live on testnet — a broken demo sinks great ideas.
- Show the on-chain part clearly (the duplicate-rejection is your proof of real
  integration, not a hash sitting in a database).
- Tell a tight story: one sentence on the problem, then *show*, don't tell.

---

## Useful links

- Hackathon site: https://overflow.sui.io/
- Participant handbook (authoritative dates/rules): https://go.sui.io/overflow26-participant-handbook
- Sui docs: https://docs.sui.io/
- Move intro course: https://github.com/sui-foundation/sui-move-intro-course
- Walrus docs: https://docs.wal.app/
- Sui dApp Kit: https://sdk.mystenlabs.com/dapp-kit

---

*This is a working starter, not a guaranteed winner — no one can promise that.
But it's a real, finishable foundation on exactly the track with the best
effort-to-attention ratio this year. Build the polish in section 7, nail the
demo, and you've got a serious entry.*
