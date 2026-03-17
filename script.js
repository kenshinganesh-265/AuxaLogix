lucide.createIcons();

let map;
let markers = {}; 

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

    // Create initial truck markers
    await addTruck("Alpha-1", { lat: 33.775, lng: -118.190 });
    await addTruck("Beta-2", { lat: 33.765, lng: -118.200 });

    // Sync with your Node.js server every 2 seconds
    setInterval(updateFleetData, 2000);
}

// 2. Add Truck Markers to Google Maps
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

// 3. AI REROUTE COMMAND (Triggers Shortest Path Logic)
async function applyAIReroute(truckId) {
    const btn = document.getElementById('reroute-btn');
    const alertBox = document.getElementById('route-alert-box');
    
    // UI Loading State
    btn.innerHTML = `<i data-lucide="zap" class="animate-pulse w-4 h-4"></i> Analyzing Shortest Path...`;
    lucide.createIcons();

    try {
        const response = await fetch('http://localhost:3000/api/agent/command', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                prompt: `Identify the closest hub and reroute ${truckId} for the shortest possible distance.` 
            })
        });
        
        const data = await response.json();

        // Hide alert and show success state
        if (alertBox) {
            alertBox.classList.add('opacity-0', 'scale-95');
            setTimeout(() => {
                alertBox.style.display = 'none';
                const emptyState = document.getElementById('empty-state');
                if (emptyState) emptyState.classList.remove('hidden');
            }, 500);
        }

        // Visual confirmation on Map
        if(markers[truckId]) {
            markers[truckId].content.classList.add('reroute-glow');
            map.panTo(markers[truckId].position);
            map.setZoom(16);
        }

        console.log("AI Route Optimization:", data.reply);
    } catch (err) {
        btn.innerText = "Error: Server Offline";
        btn.classList.replace('bg-blue-600', 'bg-red-600');
    }
}

// 4. Update Marker Positions from Server
async function updateFleetData() {
    try {
        const response = await fetch('http://localhost:3000/api/fleet');
        const fleet = await response.json();
        
        fleet.forEach(truck => {
            if (markers[truck.id]) {
                // Smoothly update marker position
                markers[truck.id].position = { lat: truck.lat, lng: truck.lng };
                
                // Update Dashboard Stats
                const assetStat = document.getElementById('asset-stat');
                if (assetStat && truck.id === "Alpha-1") {
                    assetStat.innerText = Math.round(truck.load) + "%";
                    const bar = document.getElementById('asset-bar');
                    if(bar) bar.style.width = truck.load + "%";
                }
            }
        });
    } catch (e) {
        // Fail silently to keep UI clean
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

            // 1. Add User Message
            chatHistory.innerHTML += `
                <div class="flex justify-end mb-2">
                    <p class="bg-blue-600 p-2 rounded-lg text-[10px] text-white max-w-[80%]">${userText}</p>
                </div>`;
            
            // 2. Add "Thinking" State
            const botId = 'bot-' + Date.now();
            chatHistory.innerHTML += `
                <div id="${botId}" class="mb-2">
                    <p class="bg-slate-800 p-2 rounded-lg text-[10px] animate-pulse text-slate-400">AI is analyzing...</p>
                </div>`;
            chatHistory.scrollTop = chatHistory.scrollHeight;

            try {
                // 3. Fetch from your Node.js Server
                const response = await fetch('http://localhost:3000/api/agent/command', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ prompt: userText })
                });
                
                const data = await response.json();
                
                // 4. Replace loading with AI Reply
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