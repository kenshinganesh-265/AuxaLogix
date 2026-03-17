const express = require('express');
const cors = require('cors');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = 3000;

app.use(cors({
    origin: ['http://127.0.0.1:5500', 'http://localhost:5500'],
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
}));

app.use(express.json());

const genAI = new GoogleGenerativeAI("AIzaSyAsiOhAE7Y4QXyM-RLeXU1kzfQxF1OltEM");

const hubs = {
    "Terminal-Alpha": { lat: 33.7850, lng: -118.2100 },
    "Terminal-Beta": { lat: 33.7600, lng: -118.1850 },
    "North-Storage": { lat: 33.7900, lng: -118.2200 }
};

let fleetState = {
    vehicles: [
        { id: "Alpha-1", status: "En Route", lat: 33.7701, lng: -118.1937, fuel: 74, load: 96, targetLat: null, targetLng: null },
        { id: "Beta-2", status: "Loading", lat: 33.7850, lng: -118.2100, fuel: 98, load: 12, targetLat: null, targetLng: null }
    ]
};

app.get('/', (req, res) => res.send("🚀 AuraLogix Neural Center is Online."));
app.get('/api/fleet', (req, res) => res.json(fleetState.vehicles));

app.post('/api/agent/command', async (req, res) => {
    const { prompt } = req.body;
    console.log(`📩 Message Received: "${prompt}"`);

    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        
        // Context now includes the real-time bottleneck info for the chatbot
        const context = `You are AuraLogix AI, a professional logistics officer. 
        SYSTEM ALERT: Port Sector 4 is currently experiencing a major bottleneck. Truck Alpha-1 is affected.
        Hubs: ${JSON.stringify(hubs)}. 
        Fleet: ${JSON.stringify(fleetState.vehicles)}.
        
        Rules:
        1. If a reroute is needed, include "ACTION: [ID] [STATUS] [LAT] [LNG]" in your reply.
        2. Always provide a clear, helpful text explanation for the user.
        3. Be concise but professional.`;

        const result = await model.generateContent(`${context}\n\nUser: ${prompt}`);
        const responseText = result.response.text();
        console.log(`🤖 AI Response: ${responseText}`);

        // Handle the routing logic if Gemini decides to act
        if (responseText.includes("ACTION:")) {
            const parts = responseText.match(/ACTION:\s+(\S+)\s+(\S+)\s+(-?\d+\.\d+)\s+(-?\d+\.\d+)/);
            if (parts) {
                const [_, truckId, newStatus, newLat, newLng] = parts;
                const vehicle = fleetState.vehicles.find(v => v.id === truckId);
                if (vehicle) {
                    vehicle.status = newStatus;
                    vehicle.targetLat = parseFloat(newLat);
                    vehicle.targetLng = parseFloat(newLng);
                    console.log(`✅ AI COMMAND EXECUTED: ${truckId} redirected.`);
                }
            }
        }

        // Send the full text back so the chat bubble shows the message
        res.json({ reply: responseText });
    } catch (error) {
        console.error("❌ Gemini Error:", error.message);
        res.status(500).json({ reply: "Connection to Neural Center timed out." });
    }
});

// Smooth Gliding Movement Engine
setInterval(() => {
    fleetState.vehicles.forEach(v => {
        if (v.targetLat && v.targetLng) {
            v.lat += (v.targetLat - v.lat) * 0.1;
            v.lng += (v.targetLng - v.lng) * 0.1;
            
            if (Math.abs(v.lat - v.targetLat) < 0.0001) {
                v.status = "Optimized";
                v.targetLat = null; 
                v.targetLng = null;
            }
        }
    });
}, 1000);

app.listen(PORT, () => console.log(`🚀 Neural Center Active at http://localhost:${PORT}`));