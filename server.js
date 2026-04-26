const express = require('express');
const QRCode = require('qrcode');
const fs = require('fs');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static(__dirname));

// =============================================
// MOCK DATABASE (In-Memory Bookings)
// =============================================

// List of rooms
const rooms = [
    { id: 101, roomNumber: 'B201', building: 'Ataköy' },
    { id: 102, roomNumber: 'B202', building: 'Ataköy' },
    { id: 103, roomNumber: 'C101', building: 'Şirinevler' }
];

// Mock bookings (simulates database)
let bookings = [
    {
        id: 1,
        userId: 54320,
        userName: 'Jaweria',
        roomId: 101,
        roomNumber: 'B201',
        startTime: new Date('2026-03-22T14:00:00'),
        endTime: new Date('2026-03-22T16:00:00'),
        status: 'confirmed'
    },
    {
        id: 2,
        userId: 54321,
        userName: 'Roba',
        roomId: 102,
        roomNumber: 'B202',
        startTime: new Date('2026-03-22T10:00:00'),
        endTime: new Date('2026-03-22T12:00:00'),
        status: 'confirmed'
    },
    {
        id: 3,
        userId: 54322,
        userName: 'Mohammed',
        roomId: 103,
        roomNumber: 'C101',
        startTime: new Date('2026-03-22T09:00:00'),
        endTime: new Date('2026-03-22T11:00:00'),
        status: 'confirmed'
    }
];

// Track used QR codes (for single-use feature)
let usedQRCodes = new Set();

// =============================================
// TEST ENDPOINT
// =============================================
app.get('/test', (req, res) => {
    res.json({ message: 'QR Module is working!' });
});

// =============================================
// METHOD 1: GENERATE QR AND RETURN BASE64
// =============================================
app.post('/api/qr/generate-room', async (req, res) => {
    try {
        const { roomId, roomNumber, building } = req.body;
        
        if (!roomId || !roomNumber) {
            return res.status(400).json({
                success: false,
                error: 'Missing roomId or roomNumber'
            });
        }
        
        const qrData = JSON.stringify({
            roomId: roomId,
            roomNumber: roomNumber,
            building: building || 'Unknown',
            type: 'room-qr'
        });
        
        const qrImage = await QRCode.toDataURL(qrData, {
            width: 300,
            margin: 2
        });
        
        res.json({
            success: true,
            qrImage: qrImage,
            roomId: roomId,
            roomNumber: roomNumber,
            qrData: qrData
        });
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// =============================================
// METHOD 2: SAVE QR TO FILE
// =============================================
app.post('/api/qr/save-to-file', async (req, res) => {
    try {
        const { roomId, roomNumber, building } = req.body;
        
        if (!roomId || !roomNumber) {
            return res.status(400).json({ error: 'Missing roomId or roomNumber' });
        }
        
        const qrData = JSON.stringify({
            roomId: roomId,
            roomNumber: roomNumber,
            building: building || 'Unknown',
            type: 'room-qr'
        });
        
        // Save directly to file
        const filename = `room_${roomId}_${roomNumber}.png`;
        await QRCode.toFile(filename, qrData, {
            width: 300,
            margin: 2
        });
        
        res.json({
            success: true,
            message: `QR saved as ${filename}`,
            filePath: filename,
            roomId: roomId,
            roomNumber: roomNumber
        });
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// =============================================
// METHOD 3: GENERATE ALL ROOMS QR AT ONCE
// =============================================
app.get('/api/qr/generate-all', async (req, res) => {
    try {
        const results = [];
        
        for (const room of rooms) {
            const qrData = JSON.stringify({
                roomId: room.id,
                roomNumber: room.roomNumber,
                building: room.building,
                type: 'room-qr'
            });
            
            const filename = `room_${room.id}_${room.roomNumber}.png`;
            await QRCode.toFile(filename, qrData, { width: 300, margin: 2 });
            
            results.push({
                roomId: room.id,
                roomNumber: room.roomNumber,
                building: room.building,
                filename: filename
            });
        }
        
        res.json({
            success: true,
            message: `Generated ${results.length} QR codes`,
            files: results
        });
        
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// =============================================
// METHOD 4: VIEW QR IN BROWSER
// =============================================
app.get('/api/qr/view/:roomId', async (req, res) => {
    try {
        const roomId = parseInt(req.params.roomId);
        
        // Find the room
        const room = rooms.find(r => r.id === roomId);
        
        if (!room) {
            return res.status(404).send('Room not found');
        }
        
        const qrData = JSON.stringify({
            roomId: room.id,
            roomNumber: room.roomNumber,
            building: room.building,
            type: 'room-qr'
        });
        
        const qrImage = await QRCode.toDataURL(qrData, { width: 300, margin: 2 });
        
        // Send HTML page that shows the QR
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>QR Code for Room ${room.roomNumber}</title>
                <style>
                    body {
                        font-family: Arial, sans-serif;
                        text-align: center;
                        padding: 50px;
                        background-color: #f5f5f5;
                    }
                    .qr-container {
                        background: white;
                        padding: 30px;
                        border-radius: 20px;
                        box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                        display: inline-block;
                    }
                    img {
                        width: 300px;
                        height: 300px;
                        margin: 20px;
                    }
                    h1 {
                        color: #333;
                    }
                    .info {
                        color: #666;
                        margin-top: 20px;
                    }
                    button {
                        margin-top: 20px;
                        padding: 10px 20px;
                        font-size: 16px;
                        background-color: #4CAF50;
                        color: white;
                        border: none;
                        border-radius: 5px;
                        cursor: pointer;
                    }
                    button:hover {
                        background-color: #45a049;
                    }
                </style>
            </head>
            <body>
                <div class="qr-container">
                    <h1>Room ${room.roomNumber}</h1>
                    <h2>${room.building}</h2>
                    <img src="${qrImage}" alt="QR Code for Room ${room.roomNumber}" />
                    <div class="info">
                        <p><strong>Room ID:</strong> ${room.id}</p>
                        <p>Scan this QR code at the door to access the room</p>
                        <p><small>QR contains: Room ID, Room Number, Building</small></p>
                    </div>
                    <button onclick="window.print()">Print QR Code</button>
                    <br /><br />
                </div>
            </body>
            </html>
        `);
        
    } catch (error) {
        res.status(500).send('Error generating QR');
    }
});

// =============================================
// METHOD 5:HTML PAGE TO SEE ALL QRs
// =============================================
app.get('/qr-codes', async (req, res) => {
    try {
        // Generate all QR codes first, then show them
        const roomsList = rooms;
        const qrDataList = [];
        
        for (const room of roomsList) {
            const qrData = JSON.stringify({
                roomId: room.id,
                roomNumber: room.roomNumber,
                building: room.building,
                type: 'room-qr'
            });
            const qrImage = await QRCode.toDataURL(qrData, { width: 200, margin: 1 });
            qrDataList.push({
                ...room,
                qrImage: qrImage
            });
        }
        
        let html = `
            <!DOCTYPE html>
            <html>
            <head>
                <title>All Room QR Codes</title>
                <style>
                    body { font-family: Arial; padding: 20px; background: #f5f5f5; }
                    h1 { text-align: center; color: #333; margin-bottom: 30px; }
                    .grid { display: flex; flex-wrap: wrap; justify-content: center; gap: 25px; }
                    .card {
                        background: white;
                        border-radius: 15px;
                        padding: 20px;
                        text-align: center;
                        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
                        width: 280px;
                        transition: transform 0.2s;
                    }
                    .card:hover {
                        transform: translateY(-5px);
                    }
                    .card img { 
                        width: 200px; 
                        height: 200px; 
                        margin: 10px 0;
                        border: 1px solid #eee;
                        padding: 10px;
                        background: white;
                    }
                    .room-number { 
                        font-size: 28px; 
                        font-weight: bold; 
                        color: #2c3e50;
                        margin: 5px 0;
                    }
                    .building { 
                        color: #7f8c8d; 
                        font-size: 14px;
                        margin-bottom: 10px;
                    }
                    .room-id {
                        color: #95a5a6;
                        font-size: 12px;
                        margin: 5px 0;
                    }
                    button {
                        margin-top: 15px;
                        padding: 8px 20px;
                        background: #3498db;
                        color: white;
                        border: none;
                        border-radius: 5px;
                        cursor: pointer;
                        font-size: 14px;
                    }
                    button:hover {
                        background: #2980b9;
                    }
                    .print-btn {
                        background: #27ae60;
                    }
                    .print-btn:hover {
                        background: #229954;
                    }
                    @media print {
                        .card { break-inside: avoid; page-break-inside: avoid; }
                        button { display: none; }
                    }
                </style>
            </head>
            <body>
                <h1>📱 Room QR Codes</h1>
                <div class="grid">
        `;
        
        for (const room of qrDataList) {
            html += `
                <div class="card">
                    <div class="room-number">${room.roomNumber}</div>
                    <div class="building">${room.building}</div>
                    <img src="${room.qrImage}" alt="QR Code for Room ${room.roomNumber}" />
                    <div class="room-id">Room ID: ${room.id}</div>
                    <button class="print-btn" onclick="printCard(this)">Print This QR</button>
                </div>
            `;
        }
        
        html += `
                </div>
                <script>
                    function printCard(button) {
                        const card = button.closest('.card');
                        const printContents = card.cloneNode(true);
                        const originalContents = document.body.innerHTML;
                        
                        const printWindow = window.open('', '_blank');
                        printWindow.document.write(\`
                            <html>
                                <head>
                                    <title>Print QR Code</title>
                                    <style>
                                        body { text-align: center; padding: 50px; }
                                        img { width: 300px; height: 300px; }
                                        button { display: none; }
                                    </style>
                                </head>
                                <body>
                                    \${printContents.outerHTML}
                                </body>
                            </html>
                        \`);
                        printWindow.print();
                        printWindow.close();
                    }
                </script>
            </body>
            </html>
        `;
        
        res.send(html);
        
    } catch (error) {
        console.error('Error:', error);
        res.status(500).send('Error loading page');
    }
});
// =============================================
// VALIDATE ACCESS (When Student Scans QR)
// =============================================
app.post('/api/qr/validate', (req, res) => {
    try {
        const { qrData, userId, scanTime } = req.body;
        
        if (!qrData || !userId) {
            return res.status(400).json({
                access: 'DENIED',
                reason: 'MISSING_DATA',
                message: 'Missing QR data or user ID'
            });
        }
        
        let roomInfo;
        try {
            roomInfo = JSON.parse(qrData);
        } catch (error) {
            return res.json({
                access: 'DENIED',
                reason: 'INVALID_QR',
                message: 'QR code is invalid'
            });
        }
        
        const roomId = roomInfo.roomId;
        const currentTime = scanTime ? new Date(scanTime) : new Date();
        
        const activeBooking = bookings.find(booking => 
            booking.userId === userId &&
            booking.roomId === roomId &&
            booking.status === 'confirmed' &&
            currentTime >= booking.startTime &&
            currentTime <= booking.endTime
        );
        
        if (!activeBooking) {
            return res.json({
                access: 'DENIED',
                reason: 'NO_ACTIVE_BOOKING',
                message: `You don't have an active booking for Room ${roomInfo.roomNumber}`,
                roomId: roomId,
                roomNumber: roomInfo.roomNumber
            });
        }
        
        let timeRemaining = '';
        const minutesLeft = Math.ceil((activeBooking.endTime - currentTime) / 60000);
        if (minutesLeft > 0) {
            timeRemaining = `${minutesLeft} minutes remaining`;
        }
        
        res.json({
            access: 'GRANTED',
            message: `Welcome to Room ${activeBooking.roomNumber}`,
            userName: activeBooking.userName,
            roomNumber: activeBooking.roomNumber,
            bookingId: activeBooking.id,
            timeRemaining: timeRemaining,
            scannedAt: currentTime.toISOString(),
            bookingStart: activeBooking.startTime.toISOString(),
            bookingEnd: activeBooking.endTime.toISOString()
        });
        
    } catch (error) {
        console.error('Validation Error:', error);
        res.status(500).json({
            access: 'DENIED',
            reason: 'SERVER_ERROR',
            message: 'Unable to validate at this time'
        });
    }
});

// =============================================
// VIEW ALL BOOKINGS (For Testing)
// =============================================
app.get('/api/bookings/all', (req, res) => {
    res.json({
        totalBookings: bookings.length,
        bookings: bookings.map(b => ({
            id: b.id,
            userId: b.userId,
            userName: b.userName,
            roomId: b.roomId,
            roomNumber: b.roomNumber,
            startTime: b.startTime,
            endTime: b.endTime,
            status: b.status
        }))
    });
});

// =============================================
// ADD NEW BOOKING (For Testing)
// =============================================
app.post('/api/bookings/add', (req, res) => {
    try {
        const { userId, userName, roomId, roomNumber, startTime, endTime } = req.body;
        
        const newBooking = {
            id: bookings.length + 1,
            userId: userId,
            userName: userName || `User ${userId}`,
            roomId: roomId,
            roomNumber: roomNumber,
            startTime: new Date(startTime),
            endTime: new Date(endTime),
            status: 'confirmed'
        };
        
        bookings.push(newBooking);
        
        res.json({
            success: true,
            booking: newBooking,
            message: 'Booking added successfully'
        });
        
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// =============================================
// START THE SERVER
// =============================================
app.listen(PORT, () => {
    console.log(`\n========================================`);
    console.log(`QR MODULE Running on port ${PORT}`);
    console.log(`========================================`);
    console.log(`\nENDPOINTS:`);
    console.log(`  Test: GET http://localhost:${PORT}/test`);
    console.log(`  Generate QR: POST http://localhost:${PORT}/api/qr/generate-room`);
    console.log(`  Save QR to File: POST http://localhost:${PORT}/api/qr/save-to-file`);
    console.log(`  Generate All: GET http://localhost:${PORT}/api/qr/generate-all`);
    console.log(`  View QR in Browser: GET http://localhost:${PORT}/api/qr/view/101`);
    console.log(`  See All QRs: GET http://localhost:${PORT}/qr-codes`);
    console.log(`  Validate Access: POST http://localhost:${PORT}/api/qr/validate`);
    console.log(`  View Bookings: GET http://localhost:${PORT}/api/bookings/all`);
    console.log(`  Add Booking: POST http://localhost:${PORT}/api/bookings/add`);
    console.log(`\nMock Data:`);
    console.log(`  Rooms: ${rooms.length} rooms`);
    console.log(`  Bookings: ${bookings.length} active bookings`);
    console.log(`========================================`);
    console.log(`\nGET QR CODES:`);
    console.log(`  1. Open browser: http://localhost:${PORT}/qr-codes`);
    console.log(`  2. Or: http://localhost:${PORT}/api/qr/view/101`);
    console.log(`  3. Save all: curl http://localhost:${PORT}/api/qr/generate-all`);
    console.log(`========================================\n`);
});