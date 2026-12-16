const AI_DATA = {
  pets: [
    { id: "86e1089a3", name: "Nibble", type: "Cat", age: 3, urgency: 20.3, ask: 3, desc: "Energetic 3-month-old rescued kitten needing vaccination and daily nutrition." },
    { id: "5842f1ff5", name: "Miko", type: "Dog", age: 4, urgency: 37.1, ask: 4, desc: "Alert, obedient young dog waiting for a forever home; high priority for shelter support." },
    { id: "3422e4906", name: "Brisco", type: "Dog", age: 1, urgency: 4.0, ask: 2, desc: "Rescued roadside puppy needing starter puppy food and deworming care." },
    { id: "9a2b4c11d", name: "Bella", type: "Cat", age: 24, urgency: 48.6, ask: 6, desc: "Senior gentle cat; older pets stay longer in shelters and rely on community sponsors." },
    { id: "7f1e8d33a", name: "Rocky", type: "Dog", age: 36, urgency: 54.2, ask: 7, desc: "Adult loyal mixed-breed recovering from minor injury; urgent medical fund needed." },
    { id: "4c9d2e71b", name: "Luna", type: "Cat", age: 8, urgency: 31.8, ask: 4, desc: "Shy indoor cat needing quiet foster care and routine vet checkups." }
  ],
  photoWeights: { intercept: 38.03, face: 2.43, acc: 1.58, group: 1.34, near: 0.56, action: 0.41, blur: -3.09, info: -0.56 }
};

let totalRaised = 1420;
let blockedBots = 14;
let currentCaptchaResult = 0;
let selectedPetForSpin = null;
let isSpinning = false;

const segments = [
  { label: "MEAL +$2", color: "#ff6b35", amount: 2 },
  { label: "VET +$5", color: "#2ec4b6", amount: 5 },
  { label: "2X MATCH", color: "#f59e0b", amount: 4 },
  { label: "TREAT +$3", color: "#3a86ff", amount: 3 },
  { label: "CARE +$6", color: "#8338ec", amount: 6 },
  { label: "BOOST +$2", color: "#06d6a0", amount: 2 }
];
let currentAngle = 0;

function drawWheel() {
  const canvas = document.getElementById("careWheel");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const r = 150;
  const arc = (2 * Math.PI) / segments.length;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  segments.forEach((seg, i) => {
    const start = currentAngle + i * arc;
    const end = start + arc;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, end);
    ctx.fillStyle = seg.color;
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + arc / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 15px Segoe UI, sans-serif";
    ctx.fillText(seg.label, r - 18, 5);
    ctx.restore();
  });

  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
  ctx.fillStyle = "#1d2d44";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.stroke();
}

function spinWheel() {
  if (isSpinning) return;
  isSpinning = true;
  const spins = 5 + Math.random() * 4;
  const targetAngle = currentAngle + spins * 2 * Math.PI;
  const duration = 2200;
  const startTime = performance.now();
  const initialAngle = currentAngle;

  function animate(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easeOut = 1 - Math.pow(1 - progress, 3);
    currentAngle = initialAngle + (targetAngle - initialAngle) * easeOut;
    drawWheel();

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      isSpinning = false;
      const normalized = (1.5 * Math.PI - (currentAngle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const index = Math.floor(normalized / ((2 * Math.PI) / segments.length));
      const won = segments[index];

      const urgentPets = AI_DATA.pets.filter(p => p.urgency > 30);
      selectedPetForSpin = urgentPets[Math.floor(Math.random() * urgentPets.length)];
      selectedPetForSpin.spinAmount = won.amount;

      document.getElementById("spinResult").innerHTML =
        `<h3>🎉 Matched: ${won.label} for ${selectedPetForSpin.name} (${selectedPetForSpin.type})!</h3>` +
        `<p><strong>AI Urgency Score:</strong> ${selectedPetForSpin.urgency}% (High Priority)<br>${selectedPetForSpin.desc}</p>`;
      document.getElementById("spinDonateBtn").style.display = "inline-block";
    }
  }
  requestAnimationFrame(animate);
}

function openCheckoutFromSpin() {
  if (!selectedPetForSpin) return;
  openCheckout(`Care Gift for ${selectedPetForSpin.name}`, selectedPetForSpin.spinAmount, false);
}

function renderPets() {
  const filter = document.getElementById("urgencyFilter").value;
  const grid = document.getElementById("petGrid");
  const list = filter === "high" ? AI_DATA.pets.filter(p => p.urgency > 30) : AI_DATA.pets;

  grid.innerHTML = list.map(pet => {
    const urgClass = pet.urgency > 35 ? "high-urg" : (pet.urgency > 15 ? "med-urg" : "low-urg");
    return `
      <div class="pet-card">
        <div>
          <span class="urgency-tag ${urgClass}">AI Urgency: ${pet.urgency}%</span>
          <h3>${pet.name} (${pet.type}, ${pet.age} mos)</h3>
          <p style="font-size:0.92rem; color:#444;">${pet.desc}</p>
        </div>
        <div>
          <p style="font-weight:bold; color:var(--dark);">AI Smart Ask: $${pet.ask} (Covers ${Math.max(1, Math.floor(pet.ask / 2))} days food)</p>
          <button class="btn" style="width:100%;" onclick="openCheckout('Support ${pet.name}', ${pet.ask}, false)">Donate $${pet.ask}</button>
        </div>
      </div>
    `;
  }).join("");
}

function calcPawpularity() {
  const w = AI_DATA.photoWeights;
  let score = w.intercept;
  if (document.getElementById("f_face").checked) score += w.face;
  if (document.getElementById("f_acc").checked) score += w.acc;
  if (document.getElementById("f_group").checked) score += w.group;
  if (document.getElementById("f_near").checked) score += w.near;
  if (document.getElementById("f_action").checked) score += w.action;
  if (document.getElementById("f_blur").checked) score += w.blur;
  if (document.getElementById("f_info").checked) score += w.info;

  const finalScore = Math.round(Math.max(1, Math.min(100, score)));
  document.getElementById("pawScore").innerText = finalScore;

  let advice = "✅ Great photo composition! Ready to attract donors.";
  if (document.getElementById("f_blur").checked) advice = "⚠️ Tip: Retake in brighter light to remove blur (+3.1 pts boost).";
  else if (!document.getElementById("f_face").checked) advice = "💡 Tip: Center the pet's face clearly (+2.4 pts boost).";
  else if (!document.getElementById("f_acc").checked) advice = "🎀 Tip: Adding a colorful collar/bandana boosts engagement (+1.6 pts).";
  document.getElementById("pawAdvice").innerText = advice;
}

function openCheckout(title, amount, isPremium) {
  document.getElementById("modalTitle").innerText = title;
  document.getElementById("modalDesc").innerText = isPremium
    ? "Unlock detailed AI photo recommendations while 100% of your $2 gift goes to PetFinder.my shelter care."
    : "Test our zero-fee sandbox donation flow. No real money is charged.";
  document.getElementById("donateAmount").value = amount;
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 7) + 1;
  currentCaptchaResult = a + b;
  document.getElementById("captchaQ").innerText = `${a} + ${b}`;
  document.getElementById("captchaAns").value = "";
  document.getElementById("checkoutModal").style.display = "flex";
}

function closeModal() {
  document.getElementById("checkoutModal").style.display = "none";
}

function processSandboxPayment() {
  const userAns = parseInt(document.getElementById("captchaAns").value, 10);
  const amt = parseFloat(document.getElementById("donateAmount").value) || 0;
  if (userAns !== currentCaptchaResult) {
    blockedBots++;
    document.getElementById("blockedBots").innerText = blockedBots;
    alert("🛡️ Anti-Bot Check Failed! Please solve the simple math question correctly.");
    return;
  }
  if (amt <= 0) {
    alert("Please enter a valid donation amount.");
    return;
  }
  totalRaised += amt;
  document.getElementById("totalRaised").innerText = `$${totalRaised.toLocaleString()}`;
  document.getElementById("mealsFunded").innerText = Math.floor(totalRaised / 2).toLocaleString();
  closeModal();
  alert(`🎉 Thank you! Your simulated $${amt} gift was processed with $0.00 AI overhead!`);
}

function switchTab(tabId, btn) {
  document.querySelectorAll(".section").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  document.getElementById(tabId).classList.add("active");
  btn.classList.add("active");
}

window.addEventListener("DOMContentLoaded", () => {
  drawWheel();
  renderPets();
  calcPawpularity();
});
