
document.addEventListener('DOMContentLoaded', () => {
    // 1. Navigation and Page Switching
    const navLinks = document.querySelectorAll('nav ul li a');
    const pageSections = document.querySelectorAll('.page-section');

    const switchPage = (targetId) => {
        pageSections.forEach(section => {
            section.classList.remove('active');
        });
        document.querySelector(targetId).classList.add('active');

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('data-page') === targetId.replace('#', '')) {
                link.classList.add('active');
            }
        });
    };

    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            switchPage(targetId);
            history.pushState(null, '', targetId); // Update URL hash
        });
    });

    // Check URL hash on load to set the initial page
    const initialHash = window.location.hash || '#home';
    switchPage(initialHash);

    // 2. Campus Map Logic
    const locations = [
        "Main Library", "Student Center", "Engineering Building", "Science Hall",
        "Arts & Humanities Building", "Medical School", "Business School", "Athletic Center",
        "Dormitories - North", "Dormitories - South", "Cafeteria", "Administration Building",
        "Parking Lot A", "Parking Lot B"
    ];

    const startLocationDropdown = document.getElementById('start-location');
    const destinationDropdown = document.getElementById('destination');
    const locationLegend = document.getElementById('location-legend');

    const populateDropdowns = () => {
        locations.forEach(location => {
            // Create options for Start Location
            const startOption = document.createElement('option');
            startOption.value = location;
            startOption.textContent = location;
            startLocationDropdown.appendChild(startOption);

            // Create options for Destination
            const destOption = document.createElement('option');
            destOption.value = location;
            destOption.textContent = location;
            destinationDropdown.appendChild(destOption);
        });
    };

    const createLocationLegend = () => {
        locations.forEach(location => {
            const tag = document.createElement('span');
            tag.classList.add('location-tag');
            tag.textContent = location;
            locationLegend.appendChild(tag);
        });
    };

    populateDropdowns();
    createLocationLegend();

    // 3. Map Control Event Listeners (Placeholder functionality)
    const findPathBtn = document.querySelector('.btn-find');
    const myLocationBtn = document.querySelector('.btn-location');
    const playBtn = document.querySelector('.btn-play');
    const stopBtn = document.querySelector('.btn-stop');

    findPathBtn.addEventListener('click', () => {
        const start = startLocationDropdown.value;
        const dest = destinationDropdown.value;
        if (start && dest) {
           // alert(`Finding best path from ${start} to ${dest}... (Your custom map logic would run here)`);
        }
    });

    myLocationBtn.addEventListener('click', () => {
      //  alert("Showing your current location on the map... (Requires GeoLocation API and map integration)");
    });

    playBtn.addEventListener('click', () => {
      //  alert("Playing route animation... (Requires custom map animation API)");
    });

    stopBtn.addEventListener('click', () => {
       // alert("Stopping route animation.");
    });
});

// ===== INTERACTIVE CAMPUS PATHFINDER ENGINE =====

// ----- NODE POSITIONS -----
const positions = {
  "Library": [200,170],
  "StudentCenter": [260,210],
  "Engineering": [320,310],
  "Business": [180,240],
  "Gym": [420,150],
  "Auditorium": [330,190],
  "Arts": [130,300],
  "Dorms": [520,210]
};

// ----- CONNECTIONS -----
const neighbors = {
  "Library": ["StudentCenter","Business"],
  "Business": ["Library","Arts","Engineering"],
  "StudentCenter": ["Library","Auditorium"],
  "Auditorium": ["StudentCenter","Gym","Dorms"],
  "Engineering": ["Business"],
  "Arts": ["Business"],
  "Gym": ["Auditorium"],
  "Dorms": ["Auditorium"]
};

// ----- BUILD GRAPH -----
function buildGraph(positions, neighbors) {
  const graph = {};
  for (let n in neighbors) {
    graph[n] = {};
    for (let nb of neighbors[n]) {
      const [x1,y1] = positions[n];
      const [x2,y2] = positions[nb];
      graph[n][nb] = Math.hypot(x1-x2,y1-y2);
    }
  }
  return graph;
}
let graph = buildGraph(positions, neighbors);

// ----- A* PATHFINDING -----
function heuristic(a,b){
  const [x1,y1]=positions[a];
  const [x2,y2]=positions[b];
  return Math.hypot(x1-x2,y1-y2);
}

function aStar(start,goal,graph){
  const open=new Set([start]);
  const came={}, g={}, f={};
  for(let n in graph){ g[n]=Infinity; f[n]=Infinity; }
  g[start]=0; f[start]=heuristic(start,goal);

  while(open.size){
    let current=[...open].reduce((a,b)=>f[a]<f[b]?a:b);
    if(current===goal){
      let path=[];
      while(current){ path.unshift(current); current=came[current]; }
      return path;
    }
    open.delete(current);
    for(let nb in graph[current]){
      let temp=g[current]+graph[current][nb];
      if(temp<g[nb]){
        came[nb]=current;
        g[nb]=temp;
        f[nb]=temp+heuristic(nb,goal);
        open.add(nb);
      }
    }
  }
  return null;
}

// ----- CANVAS DRAWING -----
const canvas=document.getElementById("canvas");
const ctx=canvas.getContext("2d");

function drawBase(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = "#00796B"; // matches your site theme ✅
  for(let n in positions){
    const [x,y]=positions[n];
    ctx.beginPath();
    ctx.arc(x,y,6,0,Math.PI*2);
    ctx.fill();
  }
}

function drawPath(path){
  ctx.strokeStyle="red";
  ctx.lineWidth=5;
  ctx.beginPath();
  path.forEach((n,i)=>{
    const [x,y]=positions[n];
    i==0?ctx.moveTo(x,y):ctx.lineTo(x,y);
  });
  ctx.stroke();
}

drawBase();

// ----- CONNECT TO YOUR EXISTING DROPDOWNS -----
const startSelect = document.getElementById("start-location");
const endSelect   = document.getElementById("destination");
const findBtn     = document.querySelector(".btn-find");

findBtn.addEventListener("click",()=>{
  const start=startSelect.value;
  const end=endSelect.value;

  if(!start || !end){
    alert("Select both start and destination");
    return;
  }

  const path = aStar(start,end,graph);
  if(!path){
    alert("No route found");
    return;
  }

  drawBase();
  drawPath(path);
});

// ----- CLICK SELECTION FROM MAP -----
let clickStage = 0;

/*canvas.addEventListener("click",(e)=>{
  const rect=canvas.getBoundingClientRect();
  const x=e.clientX-rect.left;
  const y=e.clientY-rect.top;

  let closest=null, min=Infinity;
  for(let n in positions){
    const [nx,ny]=positions[n];
    const d=Math.hypot(nx-x,ny-y);
    if(d<min){ min=d; closest=n; }
  }

  if(clickStage===0){
    startSelect.value = closest;
    clickStage=1;
    alert("Start selected: "+closest);
  }else{
    endSelect.value = closest;
    clickStage=0;
    alert("End selected: "+closest);
  }
});*/
canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / scale;
  const y = (e.clientY - rect.top) / scale;

  // Create TEMP node
  const tempName = clickStage === 0 ? "TEMP_START" : "TEMP_END";

  positions[tempName] = { x, y };

  // Find nearest registered node
  const nearest = findNearestRegisteredNode(x, y, positions);

  // Connect temp node to nearest real node
  neighbors[tempName] = [nearest];
  if (!neighbors[nearest].includes(tempName)) {
    neighbors[nearest].push(tempName);
  }

  // Rebuild graph
  graph = buildGraph(positions, neighbors);

  // Apply logic
  if (clickStage === 0) {
    currentStart = tempName;
    startSelect.value = nearest; // sync dropdown visually
    clickStage = 1;
  } 
  else {
    currentEnd = tempName;
    destSelect.value = nearest;

    // FIND FULL PATH
    currentPath = findShortestPath(graph, currentStart, currentEnd);

    // REDRAW
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBase();
    drawPath(currentPath);

    clickStage = 0;
  }
});


document.addEventListener('DOMContentLoaded', () => {

  // ---------- 1) Simple page switching ----------
  const navLinks = document.querySelectorAll('nav a');
  const sections = document.querySelectorAll('.page-section');

  function switchPage(targetHash){
    sections.forEach(s => s.classList.remove('active'));
    const target = document.querySelector(targetHash);
    if(target) target.classList.add('active');

    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === targetHash));
  }

  navLinks.forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const target = a.getAttribute('href') || '#home';
      switchPage(target);
      history.replaceState(null, '', target);
    });
  });

  // Open initial page
  switchPage(window.location.hash || '#home');

  // ---------- 2) Data: nodes + neighbors ----------
  // coordinates are placed for an 800x520 design - script will scale to actual image size
  const positions = {
    "Main Library": [120, 120],
    "Student Center": [300, 110],
    "Engineering Building": [520, 110],
    "Science Hall": [660, 160],
    "Arts & Humanities Building": [140, 320],
    "Medical School": [520, 300],
    "Business School": [360, 220],
    "Athletic Center": [700, 320],
    "Dormitories - North": [100, 480],
    "Dormitories - South": [280, 480],
    "Cafeteria": [430, 420],
    "Administration Building": [220, 240],
    "Parking Lot A": [40, 260],
    "Parking Lot B": [760, 80]
  };

  const neighbors = {
    "Main Library": ["Student Center","Arts & Humanities Building","Administration Building"],
    "Student Center": ["Main Library","Engineering Building","Business School"],
    "Engineering Building": ["Student Center","Science Hall","Business School"],
    "Science Hall": ["Engineering Building","Business School","Medical School"],
    "Arts & Humanities Building": ["Main Library","Administration Building","Dormitories - North"],
    "Medical School": ["Science Hall","Business School","Cafeteria"],
    "Business School": ["Student Center","Engineering Building","Science Hall","Administration Building","Cafeteria"],
    "Athletic Center": ["Medical School","Cafeteria","Dormitories - South"],
    "Dormitories - North": ["Arts & Humanities Building","Parking Lot A"],
    "Dormitories - South": ["Dormitories - North","Cafeteria","Athletic Center"],
    "Cafeteria": ["Business School","Medical School","Dormitories - South"],
    "Administration Building": ["Main Library","Business School","Parking Lot A"],
    "Parking Lot A": ["Administration Building","Dormitories - North"],
    "Parking Lot B": ["Science Hall","Engineering Building"]
  };

  function buildGraph(pos, neigh){
    const g = {};
    for(let n in neigh){
      g[n] = {};
      for(let nb of neigh[n]){
        const [x1,y1] = pos[n];
        const [x2,y2] = pos[nb];
        g[n][nb] = Math.hypot(x1-x2, y1-y2);
      }
    }
    return g;
  }
  let graph = buildGraph(positions, neighbors);

  // ---------- 3) A* implementation ----------
  function heuristic(a,b){
    const [x1,y1] = positions[a];
    const [x2,y2] = positions[b];
    return Math.hypot(x1-x2, y1-y2);
  }

  function aStar(start, goal, graph){
    if(!graph[start] || !graph[goal]) return null;
    const open = new Set([start]);
    const came = {};
    const gScore = {}; const fScore = {};
    for(let n in graph){ gScore[n]=Infinity; fScore[n]=Infinity; }
    gScore[start]=0; fScore[start]=heuristic(start,goal);

    while(open.size){
      const current = [...open].reduce((a,b) => fScore[a] < fScore[b] ? a : b);
      if(current === goal){
        const path = [];
        let cur = current;
        while(cur){
          path.unshift(cur);
          cur = came[cur];
        }
        return path;
      }
      open.delete(current);
      for(let nb in graph[current]){
        const tentative = gScore[current] + graph[current][nb];
        if(tentative < gScore[nb]){
          came[nb] = current;
          gScore[nb] = tentative;
          fScore[nb] = tentative + heuristic(nb, goal);
          open.add(nb);
        }
      }
    }
    return null;
  }

  // ---------- 4) UI references and canvas setup ----------
  const img = document.getElementById('map-image');
  const canvas = document.getElementById('canvas');
  const ctx = canvas.getContext('2d');

  // controls
  const startSelect = document.getElementById('start-location');
  const destSelect = document.getElementById('destination');
  const findBtn = document.querySelector('.btn-find');
  const locationBtn = document.querySelector('.btn-location');
  const playBtn = document.querySelector('.btn-play');
  const stopBtn = document.querySelector('.btn-stop');
  const legend = document.getElementById('location-legend');
  const pathInfoBox = document.getElementById('pathInfo');
  const pathTextEl = document.getElementById('pathText');
  const pathDistanceEl = document.getElementById('pathDistance');

  // scaling helpers
  let scale = {wScale:1, hScale:1};
  let scaledPos = {};

  function fitCanvasToImage(){
    const rect = img.getBoundingClientRect();
    // if image has width 0 (not loaded) use fallback
    const w = rect.width || 800;
    const h = rect.height || 520;
    canvas.width = Math.round(w);
    canvas.height = Math.round(h);
    scale.wScale = canvas.width / 800;
    scale.hScale = canvas.height / 520;
    // compute scaled positions
    scaledPos = {};
    for(let k in positions){
      scaledPos[k] = [positions[k][0] * scale.wScale, positions[k][1] * scale.hScale];
    }
  }

  // call after img loaded or on resize
  function safeFit(){
    try { fitCanvasToImage(); drawBase(); if(currentPath) drawPath(currentPath); highlightStartEnd(); }
    catch(e){ console.warn('fit error', e); }
  }

  if(img.complete){
    safeFit();
  } else {
    img.addEventListener('load', safeFit);
  }
  window.addEventListener('resize', safeFit);

  // ---------- 5) drawing functions ----------
  function drawBase(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    // draw nodes
    for(let k in scaledPos){
      const [x,y] = scaledPos[k];
      ctx.beginPath();
      ctx.fillStyle = '#59b7b5'; // nodes color
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.arc(x,y,6,0,Math.PI*2);
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawPath(path){
    if(!path || path.length < 2) return;
    ctx.save();
    ctx.strokeStyle = 'red';
    ctx.lineWidth = 5;
    ctx.beginPath();
    path.forEach((name,i) => {
      const [x,y] = scaledPos[name];
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.stroke();
    ctx.restore();
  }

  let currentStart = null, currentEnd = null, currentPath = null;

  function highlightStartEnd(){
    if(currentStart && scaledPos[currentStart]){
      const [x,y] = scaledPos[currentStart];
      ctx.beginPath();
      ctx.fillStyle = 'green';
      ctx.arc(x,y,8,0,Math.PI*2);
      ctx.fill();
    }
    if(currentEnd && scaledPos[currentEnd]){
      const [x,y] = scaledPos[currentEnd];
      ctx.beginPath();
      ctx.fillStyle = 'crimson';
      ctx.arc(x,y,8,0,Math.PI*2);
      ctx.fill();
    }
  }

  // ---------- 6) populate ui lists & legend ----------
  function populateUI(){
    startSelect.innerHTML = '<option value="">-- Select start --</option>';
    destSelect.innerHTML = '<option value="">-- Select dest --</option>';
    legend.innerHTML = '';
    for(let name in positions){
      const o1 = document.createElement('option');
      o1.value = name; o1.textContent = name; startSelect.appendChild(o1);
      const o2 = document.createElement('option');
      o2.value = name; o2.textContent = name; destSelect.appendChild(o2);

      const chip = document.createElement('span');
      chip.className = 'location-chip';
      chip.textContent = name;
      legend.appendChild(chip);
    }
  }
  populateUI();
  // ---------- CLEAR BUTTON (paste this inside the main DOMContentLoaded, after populateUI() / stopBtn listener) ----------
const clearBtn = document.querySelector('.btn-clear');

function clearMapSelection(){
  // 1) Stop animation if running
  if (typeof animHandle !== 'undefined' && animHandle) {
    cancelAnimationFrame(animHandle);
    animHandle = null;
  }

  // 2) Reset dropdowns + UI variables
  if (startSelect) startSelect.value = "";
  if (destSelect) destSelect.value = "";
  currentStart = null;
  currentEnd = null;
  currentPath = null;
  clickStage = 0;

  // 3) Remove temporary "My Location" node if present (prevents leftover node)
  const tmpName = 'My Location (You)';
  if (positions && positions[tmpName]) {
    delete positions[tmpName];
    if (neighbors && neighbors[tmpName]) delete neighbors[tmpName];
    // also remove reverse links
    for (const k in neighbors) {
      const i = neighbors[k].indexOf(tmpName);
      if (i !== -1) neighbors[k].splice(i, 1);
    }
  }

  // 4) Rebuild graph in case positions/neighbors changed
  if (typeof buildGraph === 'function') {
    graph = buildGraph(positions, neighbors);
  }

  // 5) Clear any path info text shown in UI
  if (typeof pathTextEl !== 'undefined' && pathTextEl) pathTextEl.textContent = "";
  if (typeof pathDistanceEl !== 'undefined' && pathDistanceEl) pathDistanceEl.textContent = "";
  if (typeof pathInfoBox !== 'undefined' && pathInfoBox) pathInfoBox.style.display = 'none';

  // 6) Refresh dropdowns/legend so they match current positions
  if (typeof populateUI === 'function') populateUI();

  // 7) Fully clear canvas and redraw nodes only
  if (ctx && canvas) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // ensure scaledPos exists before drawBase
    if (typeof scaledPos === 'object' && Object.keys(scaledPos).length) {
      drawBase();
    } else {
      // fallback: draw nodes from positions scaled by current scale if possible
      try { fitCanvasToImage(); drawBase(); } catch(e){ /* ignore */ }
    }
  }
}

if (clearBtn) {
  clearBtn.addEventListener('click', clearMapSelection);
} else {
  console.warn('Clear button not found (.btn-clear). Add <button class="btn btn-clear">Clear</button> inside the control panel.');
}


  // ---------- 7) find path button ----------
  findBtn.addEventListener('click', ()=>{
    const s = startSelect.value, d = destSelect.value;
    if(!s || !d){ alert('Select both start and destination'); return; }
    currentStart = s; currentEnd = d;
    // rebuild graph in case positions changed
    graph = buildGraph(positions, neighbors);
    const path = aStar(s,d,graph);
    if(!path){ alert('No path found'); return; }
    currentPath = path;
    drawBase(); drawPath(path); highlightStartEnd();

    // show info
    let total = 0;
    for(let i=0;i<path.length-1;i++) total += graph[path[i]][path[i+1]];
    pathInfoBox.style.display = 'block';
    pathTextEl.textContent = path.join(' → ');
    pathDistanceEl.textContent = Math.round(total) + ' px';
  });

  // ---------- 8) canvas click selection ----------
  let clickStage = 0; // 0 = pick start, 1 = pick end
 /* canvas.addEventListener('click', (e)=>{
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    // find nearest node within threshold
    let closest = null, min = Infinity;
    for(let k in scaledPos){
      const [nx,ny] = scaledPos[k];
      const d = Math.hypot(nx-cx, ny-cy);
      if(d < min){ min = d; closest = k; }
    }
    if(min > 24) return; // not clicking a node
    if(clickStage === 0){
      currentStart = closest;
      startSelect.value = closest;
      clickStage = 1;
    } else {
      currentEnd = closest;
      destSelect.value = closest;
      clickStage = 0;
    }
    drawBase(); if(currentPath) drawPath(currentPath); highlightStartEnd();
  });*/
let tempStage = 0; // 0 = temp start, 1 = temp end

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const cx = e.clientX - rect.left;
  const cy = e.clientY - rect.top;

  // ✅ Convert click to REAL coordinate system (reverse scaling)
  const realX = cx / scale.wScale;
  const realY = cy / scale.hScale;

  const tempName = tempStage === 0 ? "TEMP_START" : "TEMP_END";

  // ✅ Remove old temp if exists
  delete positions[tempName];
  delete neighbors[tempName];

  // ✅ Create temp node at clicked location
  positions[tempName] = [realX, realY];
  neighbors[tempName] = [];

  // ✅ Find nearest REAL node
  let nearest = null;
  let min = Infinity;

  for (let n in positions) {
    if (n === "TEMP_START" || n === "TEMP_END") continue;
    const [nx, ny] = positions[n];
    const d = Math.hypot(nx - realX, ny - realY);
    if (d < min) {
      min = d;
      nearest = n;
    }
  }

  // ✅ Link temp ↔ nearest
  neighbors[tempName].push(nearest);
  neighbors[nearest].push(tempName);

  // ✅ Auto-fill dropdowns
  if (tempStage === 0) {
    currentStart = tempName;
    startSelect.innerHTML += `<option value="TEMP_START">TEMP_START</option>`;
    startSelect.value = "TEMP_START";
    tempStage = 1;
  } else {
    currentEnd = tempName;
    destSelect.innerHTML += `<option value="TEMP_END">TEMP_END</option>`;
    destSelect.value = "TEMP_END";
    tempStage = 0;
  }

  // ✅ Rebuild graph, rescale, redraw
  graph = buildGraph(positions, neighbors);
  safeFit();
  drawBase();
  highlightStartEnd();
});

  // ---------- 9) Show My Location (simulated placement) ----------
  locationBtn.addEventListener('click', ()=>{
    // We simulate a MyLocation point near center — real geolocation needs georeferencing
    const name = 'My Location (You)';
    const px = 420, py = 240;
    positions[name] = [px,py];
    neighbors[name] = [];
    // connect to nearest node
    let nearest = null, mind = Infinity;
    for(let k in positions){
      if(k === name) continue;
      const d = Math.hypot(positions[k][0]-px, positions[k][1]-py);
      if(d < mind){ mind = d; nearest = k; }
    }
    if(nearest){
      neighbors[name].push(nearest);
      if(!neighbors[nearest]) neighbors[nearest]=[];
      if(!neighbors[nearest].includes(name)) neighbors[nearest].push(name);
    }
    populateUI();
    // set start to the temp node
    currentStart = name;
    startSelect.value = name;
    // rescale positions and draw
    safeFit();
    drawBase(); highlightStartEnd();
  });

  // ---------- 10) Animation (play/stop) ----------
  let animHandle = null;
  function animateAlong(path){
    if(!path || path.length < 2) return;
    const pts = path.map(n => scaledPos[n]);
    let seg = 0, t = 0;
    const speed = 0.012 + (canvas.width/20000);
    function frame(){
      drawBase(); drawPath(path); highlightStartEnd();
      // current pos
      const [x1,y1] = pts[seg];
      const [x2,y2] = pts[seg+1];
      const cx = x1 + (x2-x1)*t;
      const cy = y1 + (y2-y1)*t;
      // traveler
      ctx.beginPath(); ctx.fillStyle = '#000'; ctx.arc(cx,cy,8,0,Math.PI*2); ctx.fill();
      t += speed;
      if(t >= 1){ t = 0; seg++; if(seg >= pts.length-1){ cancelAnimationFrame(animHandle); animHandle = null; return; } }
      animHandle = requestAnimationFrame(frame);
    }
    animHandle = requestAnimationFrame(frame);
  }

  playBtn.addEventListener('click', ()=>{
    if(!currentPath) { alert('No path to play. Find a path first.'); return; }
    if(animHandle) return; // already animating
    animateAlong(currentPath);
  });

  stopBtn.addEventListener('click', ()=>{
    if(animHandle){ cancelAnimationFrame(animHandle); animHandle = null; drawBase(); if(currentPath) drawPath(currentPath); highlightStartEnd(); }
  });

  // ---------- 11) ensure canvas fits after image load ----------
  // If image is not present, show a console message to help debugging
  if(!img.src || img.src.indexOf('campus-map.png') === -1) {
    // image not found or not set to campus-map.png - still continue but warn
    console.info('Map image not set to "campus-map.png". Place your map image in the project folder and name it campus-map.png, or edit the <img> src in index.html.');
  }

  // initial fit if image loaded, else on load
  if(img.complete) { safeFit(); } else { img.addEventListener('load', safeFit); }

});
const clearBtn = document.querySelector(".btn-clear");

/*clearBtn.addEventListener("click", () => {
  // 1) Reset dropdowns
  startSelect.value = "";
  destSelect.value = "";

  // 2) Reset all selections
  currentStart = null;
  currentEnd = null;
  currentPath = null;
  clickStage = 0;

  // 3) Stop animation if running
  if (animHandle) {
    cancelAnimationFrame(animHandle);
    animHandle = null;
  }

  // 4) FULLY clear the canvas (this removes the red path 100%)
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 5) Redraw only the base nodes (no path, no highlights)
  drawBase();
});*/
clearBtn.addEventListener("click", () => {

  // 1️⃣ Reset dropdowns
  startSelect.value = "";
  destSelect.value = "";

  // 2️⃣ Reset selected nodes & path
  currentStart = null;
  currentEnd = null;
  currentPath = null;
  clickStage = 0;

  // 3️⃣ Stop animation
  if (animHandle) {
    cancelAnimationFrame(animHandle);
    animHandle = null;
  }

  // 4️⃣ ✅ REMOVE TEMP NODES (THIS IS WHERE YOUR CODE GOES)
  delete positions["TEMP_START"];
  delete positions["TEMP_END"];
  delete neighbors["TEMP_START"];
  delete neighbors["TEMP_END"];

  for (const k in neighbors) {
    neighbors[k] = neighbors[k].filter(
      n => n !== "TEMP_START" && n !== "TEMP_END"
    );
  }

  // 5️⃣ Clear the canvas completely
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 6️⃣ Redraw only the original nodes (clean state)
  drawBase();
});

function findNearestRegisteredNode(x, y, positions) {
  let nearest = null;
  let minDist = Infinity;

  for (const name in positions) {
    const dx = positions[name].x - x;
    const dy = positions[name].y - y;
    const dist = Math.hypot(dx, dy);

    if (dist < minDist) {
      minDist = dist;
      nearest = name;
    }
  }

  return nearest;
}
clearBtn.addEventListener("click", () => {

  startSelect.value = "";
  destSelect.value = "";

  currentStart = null;
  currentEnd = null;
  currentPath = null;
  tempStage = 0;

  if (animHandle) {
    cancelAnimationFrame(animHandle);
    animHandle = null;
  }

  // ✅ REMOVE TEMP NODES
  delete positions["TEMP_START"];
  delete positions["TEMP_END"];
  delete neighbors["TEMP_START"];
  delete neighbors["TEMP_END"];

  for (const k in neighbors) {
    neighbors[k] = neighbors[k].filter(n => n !== "TEMP_START" && n !== "TEMP_END");
  }

  graph = buildGraph(positions, neighbors);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBase();
});


