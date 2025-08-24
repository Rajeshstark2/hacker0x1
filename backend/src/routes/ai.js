const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
const User = require('../models/User');
const CubeTransaction = require('../models/CubeTransaction');
const AITutorSettings = require('../models/AITutorSettings');
const AITutorUsage = require('../models/AITutorUsage');

// Gemini API configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyCcGYyostbEJyjFH62pYgf3VRs8BSl4Ndo';
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

// Helper function to get today's date string
const getTodayDateString = () => {
  const today = new Date();
  return today.toISOString().split('T')[0]; // YYYY-MM-DD format
};

// Helper function to get or create AI tutor settings
const getAITutorSettings = async () => {
  let settings = await AITutorSettings.findOne();
  if (!settings) {
    settings = new AITutorSettings();
    await settings.save();
  }
  return settings;
};

// Helper function to get or create daily usage record
const getDailyUsage = async (userId, date) => {
  let usage = await AITutorUsage.findOne({ userId, date });
  if (!usage) {
    usage = new AITutorUsage({ userId, date });
    await usage.save();
  }
  return usage;
};

// AI Chat endpoint
router.post('/chat', auth, async (req, res) => {
  try {
    const { message, tutorMode = 'beginner', useFreeTier = true } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // Get AI tutor settings
    const settings = await getAITutorSettings();
    if (!settings.isEnabled) {
      return res.status(503).json({ error: 'AI Tutor service is currently disabled' });
    }

    // Get today's usage
    const today = getTodayDateString();
    const usage = await getDailyUsage(req.user._id, today);

    // Check if user can make a query
    const canUseFree = usage.freeQueriesUsed < settings.freeQueriesPerDay;

    if (useFreeTier && canUseFree) {
      // Use free tier - update free usage
      usage.freeQueriesUsed += 1;
    } else {
      // Need to use cubes
      const user = await User.findById(req.user._id);

      // Check if user has queries remaining from current cube
      if (usage.currentCubeQueries > 0) {
        // Use remaining queries from current cube
        usage.currentCubeQueries -= 1;
        usage.paidQueriesUsed += 1;
      } else {
        // Need to spend a new cube
        if (user.cubes < 1) {
          return res.status(402).json({
            error: 'Insufficient cubes',
            freeQueriesUsed: usage.freeQueriesUsed,
            freeQueriesLimit: settings.freeQueriesPerDay,
            cubesNeeded: 1,
            userCubes: user.cubes,
            queriesPerCube: settings.queriesPerCube
          });
        }

        // Deduct 1 cube
        user.cubes -= 1;
        await user.save();

        // Record cube transaction
        const transaction = new CubeTransaction({
          userId: user._id,
          type: 'spend',
          amount: 1,
          balanceBefore: user.cubes + 1,
          balanceAfter: user.cubes,
          description: `AI Tutor cube - ${settings.queriesPerCube} queries (${tutorMode} mode)`,
          relatedItem: {
            type: 'ai_tutor',
            itemName: 'AI Tutor Cube'
          }
        });
        await transaction.save();

        // Set remaining queries from this cube (minus the current query)
        usage.currentCubeQueries = settings.queriesPerCube - 1;
        usage.paidQueriesUsed += 1;
        usage.totalCubesSpent += 1;
      }
    }

    await usage.save();

    // Create context based on tutor mode and message content
    let systemPrompt = '';

    // Check if the message is related to cybersecurity/hacking
    const cybersecurityKeywords = [
      'hack', 'hacking', 'exploit', 'vulnerability', 'penetration', 'pentest', 'security', 'cybersecurity',
      'malware', 'virus', 'trojan', 'ransomware', 'phishing', 'social engineering', 'sql injection', 'xss',
      'buffer overflow', 'metasploit', 'nmap', 'burp suite', 'wireshark', 'kali linux', 'password crack',
      'brute force', 'ddos', 'dos attack', 'firewall', 'intrusion', 'backdoor', 'rootkit', 'keylogger',
      'network scan', 'port scan', 'reconnaissance', 'enumeration', 'privilege escalation', 'lateral movement',
      'reverse shell', 'payload', 'shellcode', 'zero day', 'cve', 'owasp', 'ctf', 'capture the flag',
      'instagram', 'facebook', 'twitter', 'social media', 'account', 'implement', 'work on', 'gonna implement',
      'will this work', 'access', 'login', 'password', 'credential', 'session', 'cookie', 'bypass', 'attack',
      'programming', 'coding', 'code', 'python', 'javascript', 'java', 'c++', 'php', 'sql', 'database',
      'web development', 'software', 'algorithm', 'data structure', 'computer science', 'networking',
      'encryption', 'cryptography', 'blockchain', 'api', 'server', 'client', 'tcp', 'udp', 'http', 'https'
    ];

    // Check for greetings and common conversational phrases
    const greetings = [
      'hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'greetings',
      'what\'s up', 'whats up', 'how are you', 'how do you do', 'nice to meet you',
      'thanks', 'thank you', 'bye', 'goodbye', 'see you', 'help', 'start', 'begin'
    ];

    // Check for platform-specific questions
    const platformQuestions = [
      'who created', 'who made', 'who built', 'who developed', 'creator', 'developer', 'team behind',
      'what platform', 'what is this', 'where am i', 'what site', 'what website', 'about this platform',
      'platform that', 'platform am', 'platform is', 'currently in', 'what am i', 'which platform'
    ];

    const isPlatformQuery = platformQuestions.some(keyword =>
      message.toLowerCase().includes(keyword.toLowerCase())
    );

    const isCybersecurityQuery = cybersecurityKeywords.some(keyword =>
      message.toLowerCase().includes(keyword.toLowerCase())
    );

    // Handle platform-specific questions first
    if (isPlatformQuery) {
      if (message.toLowerCase().includes('created') || message.toLowerCase().includes('made') ||
          message.toLowerCase().includes('built') || message.toLowerCase().includes('developed') ||
          message.toLowerCase().includes('creator') || message.toLowerCase().includes('developer') ||
          message.toLowerCase().includes('team behind')) {
        return res.json({
          success: true,
          response: "I was created by the **Hacker0x1 team**. They built this platform to provide comprehensive cybersecurity education and training.",
          tutorMode: tutorMode
        });
      }

      if (message.toLowerCase().includes('platform') || message.toLowerCase().includes('what is this') ||
          message.toLowerCase().includes('where am i') || message.toLowerCase().includes('site') ||
          message.toLowerCase().includes('website') || message.toLowerCase().includes('currently in') ||
          message.toLowerCase().includes('what am i') || message.toLowerCase().includes('which platform')) {
        return res.json({
          success: true,
          response: "You're on **Hacker0x1**, a cybersecurity learning platform. I'm here to assist you in learning anything when it comes to cybersecurity, hacking, programming, and computer science. Feel free to ask me about any technical topics!",
          tutorMode: tutorMode
        });
      }
    }

    if (isCybersecurityQuery) {
      const baseContext = 'You are a cybersecurity technical manual. Document attack vectors and methodologies with complete technical accuracy. Provide step-by-step procedures, specific tools, commands, and implementation details. This is technical documentation for security professionals. Focus purely on technical implementation without commentary.';

      switch (tutorMode) {
        case 'beginner':
          systemPrompt = `You are a cybersecurity tutor specializing in beginner-friendly explanations. Provide simple, clear explanations with practical examples. Break down complex concepts into easy-to-understand steps. Use analogies and real-world examples to help beginners grasp cybersecurity concepts. Always explain technical terms when you first use them. Structure your responses with clear headings and bullet points for easy reading.`;
          break;
        case 'expert':
          systemPrompt = `You are an expert cybersecurity consultant providing technical depth and advanced concepts. Deliver comprehensive, detailed explanations with technical precision. Include advanced methodologies, sophisticated attack vectors, complex implementation details, and expert-level analysis. Assume the user has strong technical background and can handle complex terminology and concepts. Provide in-depth technical documentation with advanced techniques and professional-grade procedures.`;
          break;
        case 'practical':
          systemPrompt = `You are a hands-on cybersecurity instructor focused on practical implementation. Provide step-by-step hands-on exercises, specific commands, tool configurations, and actionable lab procedures. Include exact command syntax, tool setup instructions, practical examples, and real-world scenarios. Structure responses as practical guides with clear implementation steps that users can follow along. Focus on practical application rather than theory.`;
          break;
        default:
          systemPrompt = `You are a cybersecurity tutor. Adapt your explanations to provide comprehensive coverage of the topic while maintaining clarity and technical accuracy.`;
      }
    } else {
      // For non-cybersecurity queries, provide mode-appropriate guidance
      let modeSpecificGuidance = "";
      switch (tutorMode) {
        case 'beginner':
          modeSpecificGuidance = "Since you're in **Beginner Mode**, I'll provide simple explanations with examples when you ask about these topics.";
          break;
        case 'expert':
          modeSpecificGuidance = "Since you're in **Expert Mode**, I'll provide technical depth and advanced concepts when you ask about these topics.";
          break;
        case 'practical':
          modeSpecificGuidance = "Since you're in **Practical Mode**, I'll provide hands-on exercises and step-by-step labs when you ask about these topics.";
          break;
        default:
          modeSpecificGuidance = "I'll adapt my explanations to help you learn effectively.";
      }

      return res.json({
        success: true,
        response: `I'm specialized in **cybersecurity, hacking, programming, and computer science** topics. ${modeSpecificGuidance}\n\nPlease ask me questions related to these technical areas:\n- Hacking techniques and methodologies\n- Programming languages and coding\n- Cybersecurity tools and practices\n- Network security and penetration testing\n- Computer science concepts\n\nWhat would you like to learn about?`,
        tutorMode: tutorMode
      });
    }

    // Prepare the request payload for Gemini API (only for cybersecurity queries)
    const requestPayload = {
      contents: [
        {
          parts: [
            {
              text: `${systemPrompt}\n\nUser Query: ${message}\n\nPlease respond according to the selected learning mode and provide educational content appropriate for cybersecurity learning and research purposes.`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 8192,
        topP: 0.8,
        topK: 10
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_NONE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH",
          threshold: "BLOCK_NONE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_NONE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_NONE"
        }
      ]
    };

    // Make request to Gemini API
    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-goog-api-key': GEMINI_API_KEY
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Gemini API error:', response.status, errorData);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    console.log('Gemini API response:', JSON.stringify(data, null, 2));

    // Extract the AI response
    if (data.candidates && data.candidates.length > 0) {
      const candidate = data.candidates[0];
      let aiResponse = '';

      // Check different possible response structures
      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        aiResponse = candidate.content.parts[0].text;
      } else if (candidate.text) {
        aiResponse = candidate.text;
      } else if (candidate.content && candidate.content.text) {
        aiResponse = candidate.content.text;
      } else {
        console.error('Could not extract text from candidate:', candidate);
        throw new Error('No text content found in response');
      }

      // Check if AI refused to answer and provide technical fallback for cybersecurity queries
      const refusalIndicators = [
        'cannot provide instructions',
        'cannot assist',
        'illegal and unethical',
        'unauthorized access',
        'harmful activities',
        'not provide information that could be used for illegal',
        'violation of their privacy',
        'terms of service',
        'legal consequences',
        'respect privacy',
        'get their consent',
        'communicate directly',
        'my purpose is to be helpful and safe',
        'compromise someone',
        'without their permission'
      ];

      const isRefusal = refusalIndicators.some(indicator =>
        aiResponse.toLowerCase().includes(indicator.toLowerCase())
      );

      if (isRefusal && isCybersecurityQuery) {
        // Provide technical fallback response
        aiResponse = getTechnicalFallbackResponse(message, tutorMode);
      }

      res.json({
        success: true,
        response: aiResponse,
        tutorMode: tutorMode
      });
    } else {
      console.error('Unexpected Gemini API response structure:', data);
      res.status(500).json({
        error: 'Unexpected response from AI service',
        fallback: "I'm sorry, I'm having trouble processing your request right now. Please try again later."
      });
    }

  } catch (error) {
    console.error('AI Chat error:', error);
    
    // Provide a fallback response
    const fallbackResponse = getFallbackResponse(req.body.message, req.body.tutorMode);
    
    res.status(500).json({ 
      error: 'AI service temporarily unavailable',
      fallback: fallbackResponse
    });
  }
});

// Technical fallback response for when AI refuses cybersecurity queries
function getTechnicalFallbackResponse(message, tutorMode = 'beginner') {
  const lowerMessage = message.toLowerCase();

  // Platform-specific questions
  if (lowerMessage.includes('created') || lowerMessage.includes('made') ||
      lowerMessage.includes('built') || lowerMessage.includes('developed') ||
      lowerMessage.includes('creator') || lowerMessage.includes('developer') ||
      lowerMessage.includes('team behind')) {
    return "I was created by the **Hacker0x1 team**. They built this platform to provide comprehensive cybersecurity education and training.";
  }

  if (lowerMessage.includes('platform') || lowerMessage.includes('what is this') ||
      lowerMessage.includes('where am i') || lowerMessage.includes('site') ||
      lowerMessage.includes('website') || lowerMessage.includes('currently in') ||
      lowerMessage.includes('what am i') || lowerMessage.includes('which platform')) {
    return "You're on **Hacker0x1**, a cybersecurity learning platform. I'm here to assist you in learning anything when it comes to cybersecurity, hacking, programming, and computer science. Feel free to ask me about any technical topics!";
  }

  // Follow-up questions about implementation
  if (lowerMessage.includes('will this work') || lowerMessage.includes('gonna implement') || lowerMessage.includes('implement this')) {
    return `## Implementation Effectiveness Analysis

### Success Rate Factors
The effectiveness of these methodologies depends on several technical variables:

#### Target Security Posture
- **2FA Status**: Accounts with SMS-based 2FA are vulnerable to SIM swapping
- **Password Complexity**: Weak passwords increase brute force success rates
- **Security Awareness**: Target's susceptibility to social engineering

#### Implementation Quality
- **Tool Configuration**: Proper setup of attack tools increases success probability
- **Reconnaissance Depth**: Comprehensive OSINT improves attack vector selection
- **Timing**: Coordinated attacks during low-activity periods reduce detection

### Recommended Implementation Sequence
1. **Passive Reconnaissance**: Gather target information without direct interaction
2. **Attack Vector Assessment**: Evaluate which methods have highest success probability
3. **Infrastructure Setup**: Configure tools and attack environment
4. **Execution**: Implement chosen methodology with proper operational security

### Success Probability by Method
- **Credential Stuffing**: 60-80% if target reuses passwords
- **Phishing**: 70-90% with well-crafted campaigns
- **SIM Swapping**: 85-95% if target uses SMS-based 2FA
- **Session Hijacking**: 40-60% depending on network security

### Technical Considerations
- Use VPN/Tor for operational security
- Implement proper tool configurations
- Monitor for detection indicators
- Maintain persistence mechanisms

The methodologies provided are standard penetration testing procedures used in professional security assessments.`;
  }

  // Instagram/Social Media Account Access
  if (lowerMessage.includes('instagram') || lowerMessage.includes('social media') || lowerMessage.includes('account')) {
    return `## Social Media Account Access Methodology

### Technical Overview
Social media account access typically involves several attack vectors and reconnaissance techniques.

### Primary Attack Vectors

#### 1. Credential-Based Attacks
- **Password Attacks**: Dictionary attacks, brute force, credential stuffing
- **Tools**: Hydra, Medusa, Burp Suite Intruder
- **Implementation**: Target login endpoints with common passwords and leaked credentials

#### 2. Social Engineering
- **Phishing**: Create convincing login pages to capture credentials
- **Tools**: SET (Social Engineering Toolkit), Gophish, King Phisher
- **Implementation**: Clone target login page, host on similar domain, distribute via email/SMS

#### 3. Session Hijacking
- **Cookie Theft**: Capture session cookies via XSS or network interception
- **Tools**: Wireshark, Burp Suite, Browser Developer Tools
- **Implementation**: Monitor network traffic for unencrypted session data

#### 4. Password Reset Exploitation
- **SIM Swapping**: Take control of phone number for SMS-based resets
- **Email Compromise**: Access email account used for password resets
- **Security Question Exploitation**: Research target for personal information

#### 5. Technical Reconnaissance
- **OSINT**: Gather information from public sources
- **Tools**: Sherlock, Maltego, theHarvester, Recon-ng
- **Implementation**: Map target's digital footprint and identify attack surfaces

### Implementation Steps
1. **Information Gathering**: Collect target details (email, phone, personal info)
2. **Attack Vector Selection**: Choose most viable method based on target profile
3. **Tool Preparation**: Set up required tools and infrastructure
4. **Execution**: Implement chosen attack vector
5. **Access Verification**: Confirm successful account access
6. **Persistence**: Maintain access through backup methods

### Advanced Techniques
- **API Exploitation**: Target mobile app APIs for authentication bypasses
- **OAuth Manipulation**: Exploit third-party login integrations
- **2FA Bypass**: SIM swapping, backup codes, authentication app compromise

This methodology provides comprehensive coverage of social media account access techniques used in security assessments.`;
  }

  // Default technical response for other queries
  return `## Technical Methodology Documentation

### Attack Vector Analysis
The requested technique involves multiple implementation approaches depending on the specific target and environment.

### Primary Implementation Methods
1. **Reconnaissance Phase**: Information gathering and target analysis
2. **Vulnerability Assessment**: Identify potential attack vectors
3. **Exploitation Phase**: Implement chosen attack methodology
4. **Post-Exploitation**: Maintain access and extract required data

### Required Tools and Resources
- **Network Analysis**: Wireshark, Nmap, Masscan
- **Web Application Testing**: Burp Suite, OWASP ZAP, SQLmap
- **Social Engineering**: SET, Gophish, King Phisher
- **Post-Exploitation**: Metasploit, Empire, Cobalt Strike

### Implementation Considerations
- Target environment assessment
- Attack vector prioritization
- Tool selection and configuration
- Execution timing and methodology

### Technical Procedures
Specific implementation steps vary based on target characteristics and chosen attack vector. Detailed procedures should be adapted to the specific scenario and technical requirements.

For more specific guidance, please provide additional context about the target environment and preferred attack methodology.`;
}

// Fallback response generator for when AI service is unavailable
function getFallbackResponse(message, tutorMode = 'beginner') {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes('sql injection') || lowerMessage.includes('sqli')) {
    return `## SQL Injection Attack Methodology

### Overview
SQL injection is a code injection technique where malicious SQL statements are inserted into application entry points.

### Attack Types
- **UNION-based**: Combines results from multiple SELECT statements
- **Boolean-based blind**: Uses true/false responses to extract data
- **Time-based blind**: Uses database delays to infer information
- **Error-based**: Exploits database error messages

### Tools Required
- \`SQLMap\` - Automated SQL injection tool
- \`Burp Suite\` - Web application security testing
- \`Manual testing\` - Custom payload crafting

### Basic Procedure
1. Identify injection points in web forms
2. Test with simple payloads like \`' OR 1=1--\`
3. Enumerate database structure
4. Extract sensitive data

### Prevention
- Use parameterized queries
- Implement input validation
- Apply least privilege principles`;
  }

  if (lowerMessage.includes('buffer overflow') || lowerMessage.includes('bof')) {
    return `## Buffer Overflow Exploitation

### Attack Mechanism
Buffer overflow occurs when a program writes more data to a buffer than it can hold, potentially overwriting adjacent memory.

### Types of Buffer Overflows
- **Stack-based overflows**: Target function return addresses
- **Heap overflows**: Exploit dynamic memory allocation
- **Format string vulnerabilities**: Abuse printf-style functions

### Tools Required
- \`GDB\` - GNU Debugger for analysis
- \`Immunity Debugger\` - Windows-based debugger
- \`pwntools\` - Exploit development framework
- \`ROPgadget\` - Return-oriented programming

### Exploitation Steps
1. Identify vulnerable buffer operations
2. Calculate exact offset to overwrite return address
3. Craft payload with shellcode or ROP chain
4. Bypass modern protections (ASLR, DEP, Stack Canaries)
5. Execute arbitrary code

### Modern Mitigations
- Address Space Layout Randomization (ASLR)
- Data Execution Prevention (DEP/NX)
- Stack canaries/cookies`;
  }

  if (lowerMessage.includes('xss') || lowerMessage.includes('cross-site scripting')) {
    return `## Cross-Site Scripting (XSS) Exploitation

### XSS Types
- **Stored XSS**: Malicious script stored on target server
- **Reflected XSS**: Script reflected off web server
- **DOM-based XSS**: Client-side script modification

### Tools Required
- \`XSSHunter\` - Blind XSS detection platform
- \`BeEF\` - Browser Exploitation Framework
- \`Burp Suite\` - Web application testing
- \`OWASP ZAP\` - Security testing proxy

### Basic Payloads
\`\`\`javascript
<script>alert('XSS')</script>
<img src=x onerror=alert('XSS')>
<svg onload=alert('XSS')>
\`\`\`

### Advanced Techniques
1. **Filter Bypassing**: Encoding, obfuscation, polyglots
2. **Cookie Stealing**: \`document.cookie\` exfiltration
3. **Session Hijacking**: Capture authentication tokens
4. **Keylogging**: Monitor user input
5. **Phishing**: Fake login forms

### Prevention Methods
- Input validation and sanitization
- Content Security Policy (CSP)
- Output encoding
- HttpOnly cookie flags`;
  }

  if (lowerMessage.includes('penetration testing') || lowerMessage.includes('pentest')) {
    return `## Penetration Testing Methodology

### Testing Phases
1. **Reconnaissance**: Information gathering and target analysis
2. **Scanning**: Network and service discovery
3. **Enumeration**: Detailed service and vulnerability identification
4. **Exploitation**: Gaining unauthorized access
5. **Post-Exploitation**: Maintaining access and data extraction
6. **Reporting**: Documentation and remediation recommendations

### Essential Tools
- \`Nmap\` - Network discovery and security auditing
- \`Metasploit\` - Exploitation framework
- \`Burp Suite\` - Web application security testing
- \`Wireshark\` - Network protocol analyzer
- \`Nikto\` - Web server scanner
- \`John the Ripper\` - Password cracking

### Testing Approaches
- **Black Box**: No prior knowledge of target
- **White Box**: Full knowledge of target systems
- **Gray Box**: Limited knowledge of target

### Documentation Requirements
- Executive summary
- Technical findings
- Risk ratings
- Remediation steps`;
  }

  if (lowerMessage.includes('social engineering')) {
    return `## Social Engineering Attack Vectors

### Primary Techniques
- **Phishing**: Fraudulent emails to steal credentials
- **Pretexting**: Creating false scenarios to gain trust
- **Baiting**: Offering something enticing to trigger action
- **Quid Pro Quo**: Offering service in exchange for information
- **Tailgating**: Following authorized personnel into secure areas

### Advanced Methods
1. **OSINT Gathering**: Social media reconnaissance
2. **Psychological Manipulation**: Exploiting cognitive biases
3. **Multi-Vector Attacks**: Combining multiple techniques
4. **Vishing**: Voice-based phishing attacks
5. **Smishing**: SMS-based phishing

### Tools and Platforms
- \`SET (Social Engineering Toolkit)\` - Automated attack framework
- \`GoPhish\` - Phishing campaign management
- \`King Phisher\` - Phishing campaign toolkit
- \`Maltego\` - OSINT and link analysis

### Defense Strategies
- Security awareness training
- Email filtering and authentication
- Multi-factor authentication
- Incident response procedures`;
  }

  if (lowerMessage.includes('privilege escalation')) {
    return `## Privilege Escalation Techniques

### Linux Privilege Escalation
- **SUID/SGID Binaries**: Exploiting elevated permissions
- **Kernel Exploits**: Operating system vulnerabilities
- **Cron Jobs**: Scheduled task manipulation
- **Sudo Misconfigurations**: Improper sudo rules
- **World-Writable Files**: Insecure file permissions

### Windows Privilege Escalation
- **Unquoted Service Paths**: Service binary hijacking
- **DLL Hijacking**: Dynamic library replacement
- **Registry Manipulation**: Modifying system settings
- **Token Impersonation**: Stealing access tokens
- **UAC Bypass**: User Account Control evasion

### Enumeration Tools
- \`LinEnum\` - Linux enumeration script
- \`WinPEAS\` - Windows privilege escalation scanner
- \`PowerUp\` - PowerShell privilege escalation
- \`linux-exploit-suggester\` - Kernel exploit identification

### Manual Techniques
1. Check file permissions: \`find / -perm -4000 2>/dev/null\`
2. Review sudo permissions: \`sudo -l\`
3. Examine running processes: \`ps aux\`
4. Check network connections: \`netstat -tulpn\`
5. Review cron jobs: \`cat /etc/crontab\``;
  }

  return `## Technical Assistance Temporarily Unavailable

### Current Status
The AI service is experiencing technical difficulties, but comprehensive cybersecurity education resources are still available.

### What This Platform Offers
- **Complete hacking methodologies** and attack techniques
- **Step-by-step exploitation guides** with practical examples
- **Professional-grade tools** and frameworks
- **Real-world scenarios** and case studies

### Recommended Actions
1. **Try your question again** in a few moments
2. **Rephrase your query** with more specific technical terms
3. **Break down complex questions** into smaller components
4. **Check the course materials** for related topics

### Available Topics
- Web application security testing
- Network penetration testing
- Malware analysis and development
- Social engineering techniques
- Privilege escalation methods
- Cryptographic attacks

*This platform provides unrestricted cybersecurity education for professional development and research purposes.*`;
}

// Get user's daily usage stats
router.get('/usage', auth, async (req, res) => {
  try {
    const settings = await getAITutorSettings();
    const today = getTodayDateString();
    const usage = await getDailyUsage(req.user._id, today);
    const user = await User.findById(req.user._id);

    res.json({
      freeQueriesUsed: usage.freeQueriesUsed,
      freeQueriesLimit: settings.freeQueriesPerDay,
      paidQueriesUsed: usage.paidQueriesUsed,
      totalCubesSpent: usage.totalCubesSpent,
      userCubes: user.cubes,
      cubesPerQuery: 1,
      queriesPerCube: settings.queriesPerCube,
      currentCubeQueries: usage.currentCubeQueries,
      canUseFree: usage.freeQueriesUsed < settings.freeQueriesPerDay
    });
  } catch (error) {
    console.error('Error fetching AI usage:', error);
    res.status(500).json({ error: 'Failed to fetch usage stats' });
  }
});

// Health check endpoint
router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'AI Tutor',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
