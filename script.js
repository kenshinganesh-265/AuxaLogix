lucide.createIcons();

let map;
let markers = {}; 

// --- CONFIGURATION ---
// IMPORTANT: Change this to your live Render/Railway URL after deployment
const API_BASE_URL = 'https://auralogix.netlify.app/'; 

// 1. Initialize Map
async function initMap() {
    const portPos = { lat: 33.7701, lng: -118.1937 };
    const { Map } = await google.maps.importLibrary("maps");

    map = new Map(document.getElementById("map"), {
        center: portPos,
        zoom: 15,
        tilt: 45,
        heading: 30,
        mapId: "f0e75a761e386001", 
        disableDefaultUI: true,
        gestureHandling: "greedy"
    });

    await addTruck("Alpha-1", { lat: 33.775, lng: -118.190 });
    await addTruck("Beta-2", { lat: 33.765, lng: -118.200 });

    // Sync with live server every 2 seconds
    setInterval(updateFleetData, 2000);
}

// 2. Add Truck Markers
async function addTruck(name, position) {
    const { AdvancedMarkerElement } = await google.maps.importLibrary("marker");
    const markerElement = document.createElement('div');
    markerElement.className = 'truck-marker';
    markerElement.id = `marker-${name}`;
    markerElement.innerHTML = `<span class="marker-label">${name}</span>`;

    const marker = new AdvancedMarkerElement({
        map,
        position: position,
        content: markerElement,
        title: name,
    });

    markers[name] = marker;
}

// 3. AI REROUTE COMMAND
async function applyAIReroute(truckId) {
    const btn = document.getElementById('reroute-btn');
    const alertBox = document.getElementById('route-alert-box');
    
    btn.innerHTML = `<i data-lucide="zap" class="animate-pulse w-4 h-4"></i> Analyzing Shortest Path...`;
    lucide.createIcons();

    try {
        const response = await fetch(`${API_BASE_URL}/api/agent/command`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                prompt: `Identify the closest hub and reroute ${truckId} for the shortest possible distance.` 
            })
        });
        
        const data = await response.json();

        if (alertBox) {
            alertBox.classList.add('opacity-0', 'scale-95');
            setTimeout(() => {
                alertBox.style.display = 'none';
                const emptyState = document.getElementById('empty-state');
                if (emptyState) emptyState.classList.remove('hidden');
            }, 500);
        }

        if(markers[truckId]) {
            markers[truckId].content.classList.add('reroute-glow');
            map.panTo(markers[truckId].position);
            map.setZoom(16);
        }
    } catch (err) {
        btn.innerText = "Error: Server Offline";
        btn.classList.replace('bg-blue-600', 'bg-red-600');
    }
}

// 4. Update Data from Live Server
async function updateFleetData() {
    try {
        const response = await fetch(`${API_BASE_URL}/api/fleet`);
        const fleet = await response.json();
        
        fleet.forEach(truck => {
            if (markers[truck.id]) {
                markers[truck.id].position = { lat: truck.lat, lng: truck.lng };
                
                const assetStat = document.getElementById('asset-stat');
                if (assetStat && truck.id === "Alpha-1") {
                    assetStat.innerText = Math.round(truck.load) + "%";
                    const bar = document.getElementById('asset-bar');
                    if(bar) bar.style.width = truck.load + "%";
                }
            }
        });
    } catch (e) {
        console.log("Waiting for backend...");
    }
}

// 5. Chat Interface Logic
const chatInput = document.getElementById("chat-input");
const chatHistory = document.getElementById("chat-history");

if (chatInput && chatHistory) {
    chatInput.addEventListener("keypress", async (e) => {
        if (e.key === "Enter" && chatInput.value.trim() !== "") {
            const userText = chatInput.value;
            chatInput.value = "";

            chatHistory.innerHTML += `
                <div class="flex justify-end mb-2">
                    <p class="bg-blue-600 p-2 rounded-lg text-[10px] text-white max-w-[80%]">${userText}</p>
                </div>`;
            
            const botId = 'bot-' + Date.now();
            chatHistory.innerHTML += `
                <div id="${botId}" class="mb-2">
                    <p class="bg-slate-800 p-2 rounded-lg text-[10px] animate-pulse text-slate-400">AI is analyzing...</p>
                </div>`;
            chatHistory.scrollTop = chatHistory.scrollHeight;

            try {
                // FIXED: Now using the live API_BASE_URL
                const response = await fetch(`${API_BASE_URL}/api/agent/command`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ prompt: userText })
                });
                
                const data = await response.json();
                const botBubble = document.getElementById(botId);
                botBubble.innerHTML = `<p class="bg-slate-800 p-2 rounded-lg text-[10px]"><b>AI:</b> ${data.reply}</p>`;
                
            } catch (err) {
                const botBubble = document.getElementById(botId);
                botBubble.innerHTML = `<p class="bg-red-900/50 p-2 rounded-lg text-[10px] text-red-200">Neural Link Offline. Check Server.</p>`;
            }
            chatHistory.scrollTop = chatHistory.scrollHeight;
        }
    });
}