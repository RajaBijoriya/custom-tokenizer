// app.js - demo wiring for /api/encode and /api/decode
// If you don't have a server, click "Mock Local" to simulate encode/decode locally.

const el = (id) => document.getElementById(id);
const inputText = el("inputText");
const encodeBtn = el("encodeBtn");
const decodeBtn = el("decodeBtn");
const idsOut = el("idsOut");
const decodedOut = el("decodedOut");
const idsInput = el("idsInput");
const mockBtn = el("mockBtn");

const API_ENCODE = "/api/encode";
const API_DECODE = "/api/decode";

async function postJson(url, body) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Server ${res.status}: ${txt}`);
  }
  return res.json();
}

encodeBtn.addEventListener("click", async () => {
  const text = inputText.value.trim();
  if (!text) return alert("Enter some text to encode");
  idsOut.textContent = "Loading...";
  decodedOut.textContent = "—";
  try {
    const data = await postJson(API_ENCODE, { text });
    // expect { ids: [1,2,3] }
    idsOut.textContent = (data.ids || []).join(",");
  } catch (err) {
    idsOut.textContent = "Error: " + err.message;
  }
});

decodeBtn.addEventListener("click", async () => {
  const raw = idsInput.value.trim();
  if (!raw) return alert("Enter comma separated ids to decode");
  decodedOut.textContent = "Loading...";
  try {
    const ids = raw
      .split(",")
      .map((x) => parseInt(x.trim(), 10))
      .filter((n) => !Number.isNaN(n));
    const data = await postJson(API_DECODE, { ids });
    decodedOut.textContent = data.text || "";
  } catch (err) {
    decodedOut.textContent = "Error: " + err.message;
  }
});

// Simple local mock so you can demo without server.
// This mock uses a trivial split-on-space tokenization and assigns increasing ids.
// Not representative of BPE but useful for UI demo.
mockBtn.addEventListener("click", () => {
  // encode
  const text = inputText.value.trim();
  if (!text) return alert("Enter text to mock-encode");
  const words = text.split(/\s+/).filter(Boolean);
  // map words to mock ids
  const ids = [];
  let counter = 100;
  for (const w of words) {
    ids.push(counter++);
  }
  idsOut.textContent = ids.join(",");
  // decode
  const decoded = words.join(" ");
  decodedOut.textContent = decoded;
  idsInput.value = ids.join(",");
});
