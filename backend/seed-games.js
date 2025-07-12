const mongoose = require('mongoose');
const Game = require('./src/models/Game');
const UserGameProgress = require('./src/models/UserGameProgress');

// Connect to MongoDB
mongoose.connect('mongodb+srv://rajesh4757:rajesh4757@cluster0.xvf8ir1.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0', {
    useNewUrlParser: true,
    useUnifiedTopology: true
});

const sampleGames = [
    {
        title: "XSS Challenge",
        slug: "xss-challenge",
        description: "Learn Cross-Site Scripting (XSS) vulnerabilities and how to exploit them. Practice with real-world scenarios and understand the impact of XSS attacks.",
        category: "Web Security",
        difficulty: "Beginner",
        rewardCubes: 100,
        rewardXP: 50,
        timeLimit: 30,
        flag: "flag{xss_master_2024}",
                hint: "Look for input fields that reflect user input. Try injecting JavaScript code and check the browser console for clues.",
        gameUrl: "/games/xss-challenge/index.html",
        htmlFile: "xss-challenge/index.html",
        createdBy: "6868c908d63c609f73376a7b",
        isActive: true,
        tags: ["xss", "web", "javascript", "injection"]
    },
    {
        title: "Crypto Challenge",
        slug: "crypto-challenge",
        description: "Master cryptography concepts including Base64 encoding, Caesar cipher, and XOR encryption. Decrypt hidden messages to find the flag.",
        category: "Cryptography",
        difficulty: "Intermediate",
        rewardCubes: 150,
        rewardXP: 75,
        timeLimit: 45,
        flag: "flag{crypto_master_2024}",
                hint: "Start with Base64 decoding. Try different Caesar cipher shifts and use XOR with key 0x42.",
        gameUrl: "/games/crypto-challenge/index.html",
        htmlFile: "crypto-challenge/index.html",
        createdBy: "6868c908d63c609f73376a7b",
        isActive: true,
        tags: ["crypto", "encoding", "caesar", "xor", "base64"]
    },
    {
        title: "Web Security Challenge",
        slug: "web-security",
        description: "Practice SQL injection and XSS attacks on a vulnerable web application. Learn to identify and exploit common web vulnerabilities.",
        category: "Web Security",
        difficulty: "Advanced",
        rewardCubes: 200,
        rewardXP: 100,
        timeLimit: 60,
        flag: "flag{web_security_master_2024}",
                hint: "Try SQL injection with ' OR '1'='1. Use UNION queries to access other tables and inject XSS payloads to steal cookies.",
        gameUrl: "/games/web-security/index.html",
        htmlFile: "web-security/index.html",
        createdBy: "6868c908d63c609f73376a7b",
        isActive: true,
        tags: ["sql", "xss", "web", "injection", "security"]
    },
    {
        title: "Reverse Engineering",
        slug: "reverse-engineering",
        description: "Analyze assembly code and binary data to understand program behavior. Practice reverse engineering techniques and find hidden flags.",
        category: "Reverse Engineering",
        difficulty: "Advanced",
        rewardCubes: 250,
        rewardXP: 125,
        timeLimit: 90,
        flag: "flag{reverse_eng_2024}",
                hint: "Look for string comparisons in assembly. Decode Base64 strings in the binary and follow the control flow with conditional jumps.",
        gameUrl: "/games/reverse-engineering/index.html",
        htmlFile: "reverse-engineering/index.html",
        createdBy: "6868c908d63c609f73376a7b",
        isActive: true,
        tags: ["reverse", "assembly", "binary", "analysis", "debugging"]
    }
];

async function seedGames() {
    try {
        // Clear existing games
        await Game.deleteMany({});
        console.log('Cleared existing games');

        // Insert sample games
        const insertedGames = await Game.insertMany(sampleGames);
        console.log(`Inserted ${insertedGames.length} games`);

        // Clear existing user progress
        await UserGameProgress.deleteMany({});
        console.log('Cleared existing user progress');

        console.log('Games seeding completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('Error seeding games:', error);
        process.exit(1);
    }
}

seedGames(); 