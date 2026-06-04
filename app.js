/* ===== COLOR THEMES ===== */
const CAT_COLORS = {
  all:        { h: 0.6,  s: 0.3 },
  wisdom:     { h: 0.62, s: 0.7 },
  courage:    { h: 0.0,  s: 0.7 },
  creativity: { h: 0.08, s: 0.8 },
  life:       { h: 0.38, s: 0.6 },
  success:    { h: 0.14, s: 0.7 }
};

/* ===== THREE.JS SCENE SETUP ===== */
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x000000, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.z = 5;

/* --- Star field --- */
const starGeo = new THREE.BufferGeometry();
const STARS = 4000;
const starPos = new Float32Array(STARS * 3);
for (let i = 0; i < STARS * 3; i++) starPos[i] = (Math.random() - 0.5) * 600;
starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.4, transparent: true, opacity: 0.5, sizeAttenuation: true });
scene.add(new THREE.Points(starGeo, starMat));

/* --- Particle nebula --- */
const NEBULA = 2200;
const nebGeo = new THREE.BufferGeometry();
const nebPos = new Float32Array(NEBULA * 3);
const nebColors = new Float32Array(NEBULA * 3);
for (let i = 0; i < NEBULA; i++) {
  const r = 4 + Math.random() * 12;
  const theta = Math.random() * Math.PI * 2;
  const phi = (Math.random() - 0.5) * Math.PI * 0.6;
  nebPos[i * 3]     = r * Math.cos(theta) * Math.cos(phi);
  nebPos[i * 3 + 1] = r * Math.sin(phi) * 2;
  nebPos[i * 3 + 2] = r * Math.sin(theta) * Math.cos(phi) - 10;
  nebColors[i * 3]     = 0.3 + Math.random() * 0.4;
  nebColors[i * 3 + 1] = 0.2 + Math.random() * 0.3;
  nebColors[i * 3 + 2] = 0.6 + Math.random() * 0.4;
}
nebGeo.setAttribute('position', new THREE.BufferAttribute(nebPos, 3));
nebGeo.setAttribute('color',    new THREE.BufferAttribute(nebColors, 3));
const nebMat = new THREE.PointsMaterial({ size: 0.08, vertexColors: true, transparent: true, opacity: 0.55, sizeAttenuation: true });
const nebula = new THREE.Points(nebGeo, nebMat);
scene.add(nebula);

/* --- Central morphing torus knot --- */
const knotGeo = new THREE.TorusKnotGeometry(1.2, 0.28, 180, 20, 2, 3);
const knotMat = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.06 });
const knot = new THREE.Mesh(knotGeo, knotMat);
knot.position.z = -2;
scene.add(knot);

/* --- Floating ring --- */
const ringGeo = new THREE.TorusGeometry(2.8, 0.006, 4, 200);
const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08 });
const ring = new THREE.Mesh(ringGeo, ringMat);
ring.rotation.x = Math.PI * 0.45;
ring.position.z = -1;
scene.add(ring);

/* --- Inner ring --- */
const ring2Geo = new THREE.TorusGeometry(1.6, 0.004, 4, 150);
const ring2Mat = new THREE.MeshBasicMaterial({ color: 0xaaccff, transparent: true, opacity: 0.07 });
const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
ring2.rotation.x = -Math.PI * 0.3;
ring2.rotation.y = Math.PI * 0.2;
scene.add(ring2);

/* --- Orbiting dots --- */
const orbGroup = new THREE.Group();
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const r = 2.4 + (i % 3) * 0.4;
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.018 + Math.random() * 0.02, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 + Math.random() * 0.5 })
  );
  m.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * 0.5, Math.sin(a) * r);
  m.userData = { baseAngle: a, radius: r, speed: 0.3 + Math.random() * 0.4, yOff: Math.random() * Math.PI * 2 };
  orbGroup.add(m);
}
scene.add(orbGroup);

/* --- Accent color (smooth lerp) --- */
let targetColor  = new THREE.Color().setHSL(0.6, 0.3, 0.5);
let currentColor = targetColor.clone();


/* ===== STATE ===== */
let allQuotes = [];
let filtered = [];
let currentQuote = null;
let currentCat = 'all';
let currentIdx = 0;
let animating  = false;
let mouseX = 0, mouseY = 0;


/* ===== UI ELEMENT REFS ===== */
const qtEl    = document.getElementById('quote-text');
const authEl  = document.getElementById('author-name');
const subEl   = document.getElementById('author-sub');
const catEl   = document.getElementById('cat-label');
const authWrap = document.getElementById('author-wrap');
const catPill = document.getElementById('cat-pill');
const progBar = document.getElementById('progress-bar');
const copyBtn = document.getElementById('copy-btn');
const genBtn  = document.getElementById('gen-btn');
const toast   = document.getElementById('toast');


/* ===== CATEGORY KEYWORDS ===== */
const CATEGORY_KEYWORDS = {
  wisdom: ['think', 'knowledge', 'learn', 'wise', 'mind', 'truth', 'believe', 'heart', 'soul', 'life'],
  courage: ['brave', 'courage', 'fear', 'dare', 'strong', 'fight', 'bravery', 'bold', 'daring'],
  creativity: ['create', 'imagine', 'dream', 'art', 'creative', 'idea', 'invent', 'build', 'make'],
  life: ['life', 'live', 'death', 'exist', 'world', 'people', 'human', 'time'],
  success: ['success', 'work', 'hard', 'achieve', 'win', 'goal', 'dream', 'great', 'best']
};


/* ===== HELPERS ===== */
function pad(n) {
  return String(n + 1).padStart(3, '0');
}

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

function getCategoryForQuote(quote) {
  const lowerQuote = quote.toLowerCase();
  for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lowerQuote.includes(keyword)) {
        return cat;
      }
    }
  }
  return 'all';
}

function filterQuotesByCategory(category) {
  if (category === 'all') {
    return allQuotes.map(q => ({ ...q, c: getCategoryForQuote(q.quote) }));
  }
  return allQuotes
    .map(q => ({ ...q, c: getCategoryForQuote(q.quote) }))
    .filter(q => q.c === category);
}

function setColorTheme(cat) {
  const cc = CAT_COLORS[cat] || CAT_COLORS.all;
  targetColor.setHSL(cc.h, cc.s, 0.55);
}

async function fetchAllQuotes() {
  try {
    const response = await fetch('https://dummyjson.com/quotes?limit=100');
    const data = await response.json();
    return data.quotes.map(q => ({
      quote: q.quote,
      author: q.author
    }));
  } catch (error) {
    console.error('Error fetching quotes:', error);
    return [{
      quote: "The only way to do great work is to love what you do.",
      author: "Steve Jobs"
    }];
  }
}

function displayQuote(q, idx) {
  qtEl.textContent   = q.quote;
  authEl.textContent = q.author;
  subEl.textContent  = '';
  catEl.textContent  = q.c.charAt(0).toUpperCase() + q.c.slice(1);
  progBar.style.width = `${((idx + 1) / filtered.length) * 100}%`;
  setColorTheme(q.c);
}

async function nextQuote() {
  if (animating) return;
  animating = true;
  genBtn.disabled = true;

  qtEl.classList.add('hidden');
  authWrap.classList.add('hidden');
  catPill.classList.add('hidden');
  knotMat.opacity = 0.2;

  setTimeout(() => {
    let next;
    do { next = Math.floor(Math.random() * filtered.length); }
    while (next === currentIdx && filtered.length > 1);
    currentIdx = next;
    currentQuote = filtered[currentIdx];
    displayQuote(filtered[currentIdx], currentIdx);

    qtEl.classList.remove('hidden');
    authWrap.classList.remove('hidden');
    catPill.classList.remove('hidden');

    setTimeout(() => {
      knotMat.opacity = 0.06;
      animating = false;
      genBtn.disabled = false;
    }, 400);
  }, 450);
}


/* ===== EVENT LISTENERS ===== */

// Filter pills
document.getElementById('filters').addEventListener('click', e => {
  const pill = e.target.closest('.ftab');
  if (!pill) return;
  document.querySelectorAll('.ftab').forEach(p => p.classList.remove('active'));
  pill.classList.add('active');
  currentCat = pill.dataset.cat;
  filtered = filterQuotesByCategory(currentCat);
  if (filtered.length === 0) {
    filtered = filterQuotesByCategory('all');
  }
  currentIdx = Math.floor(Math.random() * filtered.length);
  currentQuote = filtered[currentIdx];
  displayQuote(filtered[currentIdx], currentIdx);
});

// Generate button
genBtn.addEventListener('click', nextQuote);

// Copy button
copyBtn.addEventListener('click', () => {
  if (!currentQuote) return;
  navigator.clipboard.writeText(`"${currentQuote.quote}" — ${currentQuote.author}`)
    .then(() => showToast('⧉ Copied to clipboard'));
});

// Keyboard: Space or ArrowRight → next quote
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === ' ') {
    e.preventDefault();
    nextQuote();
  }
});

document.addEventListener('mousemove', e => {
  mouseX = (e.clientX / window.innerWidth  - 0.5) * 2;
  mouseY = -(e.clientY / window.innerHeight - 0.5) * 2;
});

// Touch swipe → next quote
let touchStartX = 0;
document.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
document.addEventListener('touchend',   e => {
  if (Math.abs(e.changedTouches[0].clientX - touchStartX) > 50) nextQuote();
}, { passive: true });

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});


/* ===== THREE.JS ANIMATION LOOP ===== */
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();

  // Lerp accent color into scene materials
  currentColor.lerp(targetColor, 0.012);
  knotMat.color.copy(currentColor);
  ringMat.color.copy(currentColor);
  ring2Mat.color.lerp(targetColor, 0.008);
  starMat.color.lerp(targetColor, 0.005);

  // Nebula color drift
  const nb = nebGeo.attributes.color.array;
  for (let i = 0; i < NEBULA; i++) {
    nb[i * 3]     += (currentColor.r * 0.6 - nb[i * 3])     * 0.003;
    nb[i * 3 + 1] += (currentColor.g * 0.4 - nb[i * 3 + 1]) * 0.003;
    nb[i * 3 + 2] += (currentColor.b * 0.8 - nb[i * 3 + 2]) * 0.003;
  }
  nebGeo.attributes.color.needsUpdate = true;

  // Rotate torus knot
  knot.rotation.x = t * 0.09;
  knot.rotation.y = t * 0.13;
  knot.rotation.z = t * 0.05;

  // Rings
  ring.rotation.z  = t * 0.04;
  ring2.rotation.z = -t * 0.065;
  ring2.rotation.x = Math.sin(t * 0.3) * 0.3 - Math.PI * 0.3;

  // Nebula slow spin
  nebula.rotation.y = t * 0.018;
  nebula.rotation.x = Math.sin(t * 0.12) * 0.05;

  // Star field slow drift
  scene.children[0].rotation.y = t * 0.003;

  // Orbiting dots
  orbGroup.children.forEach(m => {
    const d = m.userData;
    const a = d.baseAngle + t * d.speed;
    m.position.x = Math.cos(a) * d.radius;
    m.position.z = Math.sin(a) * d.radius - 10;
    m.position.y = Math.sin(t * 0.4 + d.yOff) * 0.8;
  });

  // Mouse parallax on camera
  camera.position.x += (mouseX * 0.8 - camera.position.x) * 0.04;
  camera.position.y += (mouseY * 0.5 - camera.position.y) * 0.04;
  camera.lookAt(0, 0, -2);

  renderer.render(scene, camera);
}


/* ===== INIT ===== */
async function init() {
  allQuotes = await fetchAllQuotes();
  filtered = filterQuotesByCategory('all');
  currentIdx = Math.floor(Math.random() * filtered.length);
  currentQuote = filtered[currentIdx];
  displayQuote(filtered[currentIdx], currentIdx);
  animate();
}

init();