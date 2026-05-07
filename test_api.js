/**
 * KisanMandi — API Test Script
 * Run: node test_api.js  (with server.js running on port 3000)
 */

const BASE = "http://localhost:3000";
let passed = 0, failed = 0, token = "";

async function req(method, path, body) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  if (token) opts.headers["Authorization"] = "Bearer " + token;
  const res = await fetch(BASE + path, opts);
  const data = await res.json();
  return { status: res.status, data };
}

function test(name, ok) {
  if (ok) { passed++; console.log(`  ✅ ${name}`); }
  else    { failed++; console.log(`  ❌ ${name}`); }
}

async function run() {
  console.log("=" .repeat(50));
  console.log("  KisanMandi API Test Suite");
  console.log("=".repeat(50));

  // 1. Health
  console.log("\n📡 Health Check");
  try {
    const r = await req("GET", "/api/health");
    test("Status is ok", r.data.status === "ok");
    test("Has db_records", r.data.db_records > 0);
  } catch(e) { test("Server reachable", false); console.log("    → Is server.js running?"); return; }

  // 2. Register
  console.log("\n🔐 Auth — Register");
  const email = `test_${Date.now()}@test.com`;
  const r2 = await req("POST", "/api/auth/register", { name: "Test User", email, password: "test123" });
  test("Register returns token", !!r2.data.token);
  token = r2.data.token || "";

  // 3. Login
  console.log("\n🔐 Auth — Login");
  const r3 = await req("POST", "/api/auth/login", { email, password: "test123" });
  test("Login returns token", !!r3.data.token);

  // 4. Prices
  console.log("\n📊 Prices");
  const r4 = await req("GET", "/api/prices");
  test("Returns prices array", Array.isArray(r4.data.data));
  test("Has records", r4.data.count > 0);

  // 5. Prices with filter
  const r5 = await req("GET", "/api/prices?commodity=Tomato&state=Maharashtra");
  test("Filtered by commodity+state", r5.data.count >= 0);

  // 6. Best mandi
  console.log("\n🏆 Best Mandi");
  const r6 = await req("GET", "/api/best?commodity=Tomato&state=Maharashtra&district=Pune");
  test("Returns mandis", Array.isArray(r6.data.mandis));

  // 7. Profit
  console.log("\n🧮 Profit Calculator");
  const r7 = await req("POST", "/api/profit", {
    commodity: "Tomato", quantity_kg: 500, state: "Maharashtra", district: "Pune", cost_per_kg: 8
  });
  test("Returns profit", r7.data.estimated_profit > 0);
  test("Has best_mandi", !!r7.data.best_mandi);

  // 8. Commodities
  console.log("\n📦 Commodities");
  const r8 = await req("GET", "/api/commodities");
  test("Returns commodities", r8.data.total > 0);

  // 9. States
  console.log("\n🗺️  States");
  const r9 = await req("GET", "/api/states");
  test("Returns states", r9.data.states.length > 0);

  // 10. History
  console.log("\n📈 History");
  const r10 = await req("GET", "/api/history?commodity=Tomato&mandi=Pune+APMC");
  test("Returns history array", Array.isArray(r10.data.history));

  // Summary
  console.log("\n" + "=".repeat(50));
  console.log(`  Results: ${passed} passed, ${failed} failed`);
  console.log("=".repeat(50));
  console.log(failed === 0 ? "\n✅ All tests passed!" : "\n❌ Some tests failed.");
  process.exit(failed > 0 ? 1 : 0);
}

run().catch(e => { console.error("Fatal:", e.message); process.exit(1); });
